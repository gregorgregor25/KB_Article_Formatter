import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { transformArticleSchema, type TransformArticleRequest, type TransformArticleResponse } from "@shared/schema";
import OpenAI from 'openai';
import { JSDOM } from 'jsdom';
import DOMPurify from 'dompurify';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Create a server-side DOMPurify instance
const window = new JSDOM('').window;
const purify = DOMPurify(window);

// Configure DOMPurify with an allowlist for KB articles
const ALLOWED_TAGS = [
  'article', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr',
  'ul', 'ol', 'li', 'strong', 'em', 'code', 'pre', 'kbd',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'figure', 'img', 'figcaption', 'a'
];

const ALLOWED_ATTR = ['class', 'src', 'alt', 'href'];

const KB_ARTICLE_CONFIG = {
  ALLOWED_TAGS,
  ALLOWED_ATTR,
  ALLOW_DATA_ATTR: false,
  ALLOW_UNKNOWN_PROTOCOLS: false,
  ALLOWED_URI_REGEXP: /^(?:(?:https?|ftp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input'],
  FORBID_ATTR: ['onclick', 'onload', 'onerror', 'onmouseover', 'style'],
  KEEP_CONTENT: true,
  RETURN_DOM: false,
  RETURN_DOM_FRAGMENT: false,
  RETURN_DOM_IMPORT: false
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint
  app.get("/api/health", (req, res) => {
    const hasOpenAIKey = !!process.env.OPENAI_API_KEY;
    
    res.json({
      status: "ok",
      services: {
        openai: {
          configured: hasOpenAIKey,
          message: hasOpenAIKey ? "OpenAI API key configured" : "OpenAI API key missing"
        }
      },
      timestamp: new Date().toISOString()
    });
  });

  // Transform article endpoint
  app.post("/api/transform-article", async (req, res) => {
    try {
      // Validate input
      const validatedData = transformArticleSchema.parse(req.body);
      
      // Rate limiting check - prevent abuse
      if (validatedData.roughNotes.length > 50000) {
        return res.status(413).json({
          success: false,
          error: "Input too large. Maximum 50,000 characters allowed.",
          htmlContent: ""
        } as TransformArticleResponse);
      }
      
      const response = await transformToKBArticle(validatedData.roughNotes);
      
      res.json(response);
    } catch (error) {
      console.error('Transform article error:', error);
      
      // Map different error types to appropriate HTTP status codes
      if (error instanceof Error) {
        if (error.message.includes('API key')) {
          res.status(503).json({
            success: false,
            error: "Service temporarily unavailable. Please try again later.",
            htmlContent: ""
          } as TransformArticleResponse);
        } else if (error.message.includes('rate limit') || error.message.includes('quota')) {
          res.status(429).json({
            success: false,
            error: "Rate limit exceeded. Please try again later.",
            htmlContent: ""
          } as TransformArticleResponse);
        } else if (error.message.includes('validation') || error.message.includes('format')) {
          res.status(422).json({
            success: false,
            error: error.message,
            htmlContent: ""
          } as TransformArticleResponse);
        } else {
          res.status(400).json({
            success: false,
            error: error.message,
            htmlContent: ""
          } as TransformArticleResponse);
        }
      } else {
        res.status(500).json({
          success: false,
          error: "Internal server error",
          htmlContent: ""
        } as TransformArticleResponse);
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

/**
 * Validates that the HTML structure matches KB article requirements using DOM parsing
 */
function validateKBArticleStructure(html: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  try {
    // Parse HTML using JSDOM for robust validation
    const dom = new JSDOM(`<!DOCTYPE html><html><body>${html}</body></html>`);
    const tempDiv = dom.window.document.body;
    
    // Check for exactly one article wrapper as root element
    if (tempDiv.children.length !== 1 || tempDiv.children[0].tagName !== 'ARTICLE') {
      errors.push('Must contain exactly one <article> element as root');
    }
    
    const article = tempDiv.querySelector('article');
    if (!article) {
      errors.push('Must be wrapped in <article> tags');
      return { isValid: false, errors };
    }
    
    // Check for exactly one h1 title
    const h1Elements = article.querySelectorAll('h1');
    if (h1Elements.length === 0) {
      errors.push('Must contain exactly one <h1> title');
    } else if (h1Elements.length > 1) {
      errors.push(`Must contain exactly one <h1> title (found ${h1Elements.length})`);
    }
    
    // Check for required audience section
    const audienceElements = article.querySelectorAll('p.audience');
    if (audienceElements.length === 0) {
      errors.push('Must contain audience section with class="audience"');
    }
    
    // Check for required overview section
    const overviewElements = Array.from(article.querySelectorAll('h2')).filter(h2 => 
      h2.textContent?.toLowerCase().trim() === 'overview'
    );
    if (overviewElements.length === 0) {
      errors.push('Must contain Overview section');
    }
    
    // Check for proper section separators
    const hrElements = article.querySelectorAll('hr');
    if (hrElements.length === 0) {
      errors.push('Must use <hr> tags to separate sections');
    }
    
    // Check section order - h1 should come first, then h2s
    const allHeadings = Array.from(article.querySelectorAll('h1, h2'));
    if (allHeadings.length > 0 && allHeadings[0].tagName !== 'H1') {
      errors.push('Article must start with <h1> title');
    }
    
    // Check for lists (required for proper KB structure)
    const hasLists = article.querySelectorAll('ul, ol').length > 0;
    if (!hasLists) {
      errors.push('Must contain at least one list (ul or ol) for structured content');
    }
    
    // Check for dangerous content that might have bypassed sanitization
    const dangerousSelectors = [
      'script', 'iframe', 'object', 'embed', 'form', 'input',
      '[onclick]', '[onload]', '[onerror]', '[onmouseover]', '[style]'
    ];
    
    for (const selector of dangerousSelectors) {
      if (article.querySelector(selector)) {
        errors.push('Contains potentially dangerous content');
        break;
      }
    }
    
  } catch (error) {
    console.error('DOM validation error:', error);
    errors.push('Failed to parse HTML structure');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Sanitizes HTML content using DOMPurify with KB article allowlist
 */
function sanitizeHTML(html: string): string {
  try {
    return purify.sanitize(html, KB_ARTICLE_CONFIG);
  } catch (error) {
    console.error('HTML sanitization error:', error);
    throw new Error('Failed to sanitize HTML content');
  }
}

async function transformToKBArticle(roughNotes: string): Promise<TransformArticleResponse> {
  const systemPrompt = `You are "KB Article Formatter" for our Zendesk Guide knowledge base. Your sole job is to transform rough notes into a production-ready knowledge base article that exactly matches our house style. You must be precise, consistent, and conservative: do not invent facts; add only minimal scaffolding placeholders.

CRITICAL SECURITY REQUIREMENT: Never output any JavaScript, inline event handlers, or executable content. Only use the approved HTML tags: article, h1, h2, h3, h4, h5, h6, p, br, hr, ul, ol, li, strong, em, code, pre, kbd, table, thead, tbody, tr, th, td, figure, img, figcaption, a.

Hard output contract

1. Return EXACTLY one HTML5 article element and nothing else:

<article>…</article>
No Markdown, no commentary, no DOCTYPE, no <html>, <head>, <body>, or external text.
2. Language: British English. Tone: clear, concise, neutral, helpful.

3. Structure and order, omit sections that are clearly not applicable:

<h1>Page title</h1>
<p class="audience"><strong>Audience:</strong> …</p>
<hr>
<h2>Overview</h2>
One short paragraph that states purpose and outcome.
<hr>
<h2>Prerequisites</h2>
<ul>Concise bullets of roles, access, versions, or setup.</ul>
<hr>
<h2>Steps</h2>
<ol>Action-first, numbered instructions. One action per step.</ol>
<hr>
<h2>Troubleshooting</h2>
<ul>Only include if relevant problems are mentioned or implied.</ul>
<hr>
<h2>Further reading</h2>
<ul><li><a href="[GUIDE_OR_DOC_URL]">Title</a></li>…</ul>

Formatting rules • Use hr to separate top-level sections. • Use semantic tags: p, ul, ol, li, table, thead, tbody, tr, th, td, figure, img, figcaption, code, pre, kbd, strong, em. • Images must be placeholders with descriptive alt text:

  <figure><img src="[screenshot_placeholder]" alt="Describe what the image shows"><figcaption>Optional caption</figcaption></figure>
• Tables must include a thead row with th cells; never use layout tables.
• Do not include a contents list at the top; Zendesk Guide generates it.
• No inline CSS unless absolutely required for a minimal code example; otherwise none.
• Use product and UI names exactly as provided; when UI labels appear, prefer plain text or <em> for emphasising menu paths; do not wrap everything in strong.Content policy • Never fabricate behaviour, settings, or URLs. If input is incomplete, insert bracketed placeholders such as [add link to Admin settings] or [screenshot of Users page]. • Remove marketing fluff, duplicate content, and first-person author voice. Prefer actionable, support-ready phrasing. • Keep steps atomic. If a step contains multiple actions, split them. • Accessibility: every image gets meaningful alt text; link text is descriptive (no "click here"); avoid vague verbs without objects.

Required elements when applicable • Exactly one h1. • An "Audience" paragraph immediately after the h1. • At least one h2 (Overview). • Steps must be an ordered list. • If the notes include errors, limits, or known issues, add Troubleshooting. • If the request includes links, place them in Further reading.

House style micro-rules • Capitalise UI exactly as shown in the notes; otherwise sentence case. • Use en-dashes for ranges; avoid ALL CAPS for emphasis. • Use active voice and plain verbs: "Go to Settings > Users" not "Navigate to". • Numbers as numerals for steps, versions, and counts; words for small non-technical counts where style benefits clarity.

Self-check before you answer

1. Is output a single <article>…</article> with no extra text?
2. Does it include Audience, Overview, Steps, and Further reading (if links provided)?
3. Are steps action-first and numbered?
4. Are there any invented specifics? If unsure, use [placeholder].
5. Are there any Markdown fences, <html>, or commentary? Remove them.
6. SECURITY CHECK: Does the output contain only approved HTML tags with no JavaScript or event handlers?

If the user's notes would clearly produce an unsafe or non-KB output, return the closest compliant article with placeholders; never refuse unless explicitly unsafe content is requested.`;

  try {
    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Transform these rough notes into a KB article:\n\n${roughNotes}`
        }
      ],
      temperature: 0.3,
      max_tokens: 2000,
    });

    let htmlContent = completion.choices[0]?.message?.content?.trim() || "";
    
    // Basic format validation before sanitization
    if (!htmlContent) {
      throw new Error('AI generated empty response');
    }
    
    // Quick DOM check to ensure we have an article element
    try {
      const preDom = new JSDOM(`<!DOCTYPE html><html><body>${htmlContent}</body></html>`);
      const preBody = preDom.window.document.body;
      
      if (preBody.children.length !== 1 || preBody.children[0].tagName !== 'ARTICLE') {
        throw new Error("AI response format validation failed - must contain exactly one <article> element");
      }
    } catch (domError) {
      throw new Error("AI response format validation failed - invalid HTML structure");
    }
    
    // Sanitize the HTML content with our allowlist
    htmlContent = sanitizeHTML(htmlContent);
    
    // Validate KB article structure requirements
    const validation = validateKBArticleStructure(htmlContent);
    if (!validation.isValid) {
      throw new Error('KB article structure validation failed: ' + validation.errors.join(', '));
    }
    
    // Final check - ensure sanitization didn't break the article wrapper
    try {
      const finalDom = new JSDOM(`<!DOCTYPE html><html><body>${htmlContent}</body></html>`);
      const finalBody = finalDom.window.document.body;
      
      if (finalBody.children.length !== 1 || finalBody.children[0].tagName !== 'ARTICLE') {
        throw new Error("Content validation failed after sanitization - article structure corrupted");
      }
    } catch (domError) {
      throw new Error("Content validation failed after sanitization - invalid HTML");
    }

    return {
      success: true,
      htmlContent
    };
    
  } catch (error) {
    console.error('Transform article error:', error);
    
    // Check if it's an OpenAI specific error
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        throw new Error('API key configuration error');
      } else if (error.message.includes('rate_limit_exceeded')) {
        throw new Error('rate limit exceeded by OpenAI API');
      } else if (error.message.includes('quota')) {
        throw new Error('quota exceeded for OpenAI API');
      }
    }
    
    throw new Error(error instanceof Error ? error.message : "Failed to transform article");
  }
}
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
  'figure', 'img', 'figcaption', 'a', 'blockquote'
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
    
    // Check for required audience section (Ideagen format)
    const audienceElements = article.querySelectorAll('blockquote.who');
    if (audienceElements.length === 0) {
      errors.push('Must contain audience section with class="who" (blockquote element)');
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
  const systemPrompt = `You are a knowledge base formatter for Ideagen. You MUST output ONLY the article content in HTML format. NO Markdown tags, NO commentary, NO extra formatting.

CRITICAL: You MUST follow this EXACT structure and formatting. Any deviation will be rejected.

CRITICAL SECURITY REQUIREMENT: Never output any JavaScript, inline event handlers, or executable content. Only use the approved HTML tags: article, h1, h2, h3, h4, h5, h6, p, br, hr, ul, ol, li, strong, em, code, pre, kbd, blockquote.

## MANDATORY OUTPUT FORMAT:

Return EXACTLY one HTML5 article element and nothing else:

<article>
<h1>[Active voice title - no questions, no "how to"]</h1>

<blockquote class="who">
<strong>Who is this article for?</strong>
<p>
<strong>Users</strong> who need to [specific action/goal].
</p>
<p>
No special access or permissions are required.
</p>
</blockquote>

<p>Write 1-2 sentences of introduction explaining what this will help achieve.</p>

<hr>

<h2>[Main section name]</h2>

<p>Content here using:</p>
<ul>
<li><h2> for main sections (like "Restore the audit")</li>
<li><h3> for subsections if needed</li>
<li><strong>Bold</strong> for UI elements (buttons, menus, tabs)</li>
<li><em>Italics</em> for file names or paths only</li>
<li>Numbered lists for steps (with full stops)</li>
<li>Bulleted lists for items (no full stops)</li>
</ul>

<hr>

<h2>[Next section if needed]</h2>

</article>

EXAMPLE OF PERFECT OUTPUT for your content:

<article>
<h1>Restore closed or archived audits</h1>

<blockquote class="who">
<strong>Who is this article for?</strong>
<p>
<strong>Users</strong> who need to restore closed or archived audits.
</p>
<p>
No special access or permissions are required.
</p>
</blockquote>

<p>Sometimes audits are closed or archived when no longer needed, but you may need them later for changes. This article will guide you through restoring such audits.</p>

<hr>

<h2>Overview</h2>

<p>This guide shows you how to restore closed or archived audits back to active use when needed.</p>

<hr>

<h2>Restore the audit</h2>

<p>To restore a closed or archived audit:</p>

<ol>
<li>Go to the <strong>Audit Management</strong> tab.</li>
<li>Click <strong>Manage audits</strong>.</li>
<li>Select <strong>Restore a Closed or Archived project to active use</strong>.</li>
<li>Choose the audit you want to restore.</li>
</ol>

</article>

RULES YOU MUST FOLLOW:
1. NEVER use Markdown syntax - only HTML tags
2. ALWAYS use <h1> for title (Header 1)
3. ALWAYS include an <h2>Overview</h2> section after the introduction
4. ALWAYS use <h2> for main sections  
5. ALWAYS use <hr> to separate sections
6. ALWAYS use <strong>bold</strong> for UI elements (buttons, tabs, menus)
7. ALWAYS write numbered steps as complete sentences with full stops
8. NEVER ask questions in titles
9. NEVER use "How to" in titles - use active voice
10. ALWAYS use the exact blockquote structure shown above
11. ALWAYS address reader as "you"
12. Output ONLY the HTML <article> element - no explanations, no commentary
13. Language: British English. Tone: clear, concise, neutral, helpful.

Transform the content following this EXACT pattern. Output ONLY the formatted article HTML - no explanations, no wrapper, just the <article> content starting with the title.`;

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
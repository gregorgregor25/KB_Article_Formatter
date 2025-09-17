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
  const systemPrompt = `You are a knowledge base formatter for Ideagen. You MUST output ONLY the article content in MARKDOWN format. NEVER use HTML tags except for the specific blockquote shown below.

CRITICAL: Output MARKDOWN, not HTML. Use # for headings, not <h1>. Use --- for separators, not <hr>. Use **bold** for emphasis, not <strong> (except in the blockquote).

CRITICAL: You MUST follow this EXACT structure and formatting. Any deviation will be rejected.

## MANDATORY OUTPUT FORMAT:

START your response with the title using # (Header 1):

# [Active voice title - no questions, no "how to"]

Then immediately include this EXACT blockquote (copy exactly, only change the bracketed parts):

<blockquote class="who">
<strong>Who is this article for?</strong>
<p>
<strong>Users</strong> who need to [specific action/goal].
</p>
<p>
No special access or permissions are required.
</p>
</blockquote>

Then write 1-2 sentences of introduction explaining what this will help achieve.

---

## [Main section name]

Content here using:
- ## for main sections (like "Restore the audit")
- ### for subsections if needed
- **Bold** for UI elements (buttons, menus, tabs)
- *Italics* for file names or paths only
- Numbered lists for steps (with full stops)
- Bulleted lists for items (no full stops)

---

## [Next section if needed]

EXAMPLE OF PERFECT OUTPUT for your content:

# Restore closed or archived audits

<blockquote class="who">
<strong>Who is this article for?</strong>
<p>
<strong>Users</strong> who need to restore closed or archived audits.
</p>
<p>
No special access or permissions are required.
</p>
</blockquote>

Sometimes audits are closed or archived when no longer needed, but you may need them later for changes. This article will guide you through restoring such audits.

---

## Restore the audit

To restore a closed or archived audit:

1. Go to the **Audit Management** tab.
2. Click **Manage audits**.
3. Select **Restore a Closed or Archived project to active use**.
4. Choose the audit you want to restore.

RULES YOU MUST FOLLOW:
1. NEVER use HTML tags except the exact blockquote shown above
2. ALWAYS use # for title (Header 1)
3. ALWAYS use ## for main sections  
4. ALWAYS use --- to separate sections
5. ALWAYS use **bold** for UI elements (buttons, tabs, menus)
6. ALWAYS write numbered steps as complete sentences with full stops
7. NEVER ask questions in titles
8. NEVER use "How to" in titles - use active voice
9. NEVER use <h1>, <h2>, <p>, <ul>, <ol>, <li> HTML tags
10. ALWAYS address reader as "you"

Transform the content following this EXACT pattern. Output ONLY the formatted article - no explanations, no HTML wrapper, just the markdown content starting with the title.`;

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

    let markdownContent = completion.choices[0]?.message?.content?.trim() || "";
    
    // Basic format validation for markdown content
    if (!markdownContent) {
      throw new Error('AI generated empty response');
    }
    
    // Basic markdown validation - ensure it starts with # title
    if (!markdownContent.startsWith('#')) {
      throw new Error('Markdown content must start with # title');
    }
    
    // Check for required blockquote structure
    if (!markdownContent.includes('<blockquote class="who">')) {
      throw new Error('Markdown content must include audience blockquote');
    }
    
    // Additional markdown validation could go here if needed

    return {
      success: true,
      htmlContent: markdownContent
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
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { transformArticleSchema, type TransformArticleRequest, type TransformArticleResponse, type ApiKey, insertApiKeySchema } from "@shared/schema";
import OpenAI from 'openai';
import { JSDOM } from 'jsdom';
import DOMPurify from 'dompurify';
import { z } from 'zod';
import { randomBytes, scryptSync, createCipheriv, createDecipheriv } from 'crypto';
// From blueprint javascript_auth_all_persistance
import { setupAuth } from "./auth";

// Encryption key for API keys (use environment variable in production)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-dev-key-change-in-prod';

// Encrypt API key for secure storage using modern Node.js crypto
function encryptApiKey(apiKey: string): string {
  try {
    const iv = randomBytes(16);
    const key = scryptSync(ENCRYPTION_KEY, 'salt', 32);
    const cipher = createCipheriv('aes-256-cbc', key, iv);
    
    let encrypted = cipher.update(apiKey, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    return iv.toString('hex') + ':' + encrypted;
  } catch (error) {
    throw new Error('Failed to encrypt API key');
  }
}

// Decrypt API key for use
function decryptApiKey(encryptedKey: string): string {
  try {
    const parts = encryptedKey.split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted key format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    const key = scryptSync(ENCRYPTION_KEY, 'salt', 32);
    const decipher = createDecipheriv('aes-256-cbc', key, iv);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    throw new Error('Failed to decrypt API key');
  }
}

// Initialize OpenAI client with fallback to environment variable
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Function to get OpenAI client with stored API key or fallback
async function getOpenAIClient(): Promise<OpenAI> {
  try {
    // Try to get stored OpenAI API key first
    const storedKey = await storage.getActiveApiKey('openai');
    if (storedKey) {
      const decryptedKey = decryptApiKey(storedKey.encryptedKey);
      // Update last used timestamp
      await storage.updateApiKey(storedKey.id, { lastUsed: new Date() });
      return new OpenAI({ apiKey: decryptedKey });
    }
  } catch (error) {
    console.log('No stored OpenAI key found, using environment variable');
  }
  
  // Fallback to environment variable
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('No OpenAI API key configured. Please add a key in the admin panel or set OPENAI_API_KEY environment variable.');
  }
  
  return openai;
}

// Define simplified Zod schema for structured article generation
const ArticleSchema = z.object({
  audience: z.object({
    role: z.enum(['Users', 'Administrators', 'IT Administrators', 'CS Engineers']),
    need: z.string(),
    permissions: z.enum([
      'No elevated permissions are required.',
      'Elevated permissions are required.',
      'Administrator access is required.',
      'IT Administrator access is required.'
    ])
  }),
  intro: z.string().describe('Single sentence explaining what this article covers'),
  sections: z.array(z.object({
    title: z.string(),
    content: z.string().describe('Main content including any steps, bullets, or callouts')
  }))
});

type ArticleStructure = z.infer<typeof ArticleSchema>;

// Create a server-side DOMPurify instance
const window = new JSDOM('').window;
const purify = DOMPurify(window);

// Configure DOMPurify with an allowlist for KB articles (no article/h1 per new format)
const ALLOWED_TAGS = [
  'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr',
  'ul', 'ol', 'li', 'strong', 'em', 'code', 'pre', 'kbd',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'figure', 'img', 'figcaption', 'a', 'blockquote'
];

const ALLOWED_ATTR = ['class', 'src', 'alt', 'href', 'id'];

// Generate unique 26-character alphanumeric ID for sections
function generateUniqueId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'h_';
  for (let i = 0; i < 26; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Deterministic HTML renderer for exact Zendesk Guide format
function renderArticleHTML(article: ArticleStructure): string {
  let html = '';
  
  // Audience blockquote (required first element)
  html += `<blockquote class="who">
<strong>Who is this article for?</strong>
<p>
<strong>${article.audience.role}</strong> who ${article.audience.need}.
</p>
<p>
<strong>${article.audience.permissions}</strong>
</p>
</blockquote>
`;

  // Introduction paragraph
  html += `<p>${article.intro}</p>
<hr>
`;

  // Numbered sections
  article.sections.forEach((section, index) => {
    const sectionNumber = index + 1;
    const uniqueId = generateUniqueId();
    
    html += `<h2 id="${uniqueId}">${sectionNumber}. ${section.title}</h2>
`;
    
    // Section content (already formatted HTML from AI)
    html += `${section.content}
`;
    
    // Add HR after each section except the last
    if (index < article.sections.length - 1) {
      html += `<hr>
`;
    }
  });
  
  return html.trim();
}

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
  // Setup authentication (from blueprint javascript_auth_all_persistance)
  setupAuth(app);

  // Health check endpoint
  app.get("/api/health", async (req, res) => {
    // Check if OpenAI is available via stored key or environment
    let openaiConfigured = false;
    let openaiMessage = "";
    
    try {
      const storedKey = await storage.getActiveApiKey('openai');
      if (storedKey) {
        openaiConfigured = true;
        openaiMessage = "OpenAI API key configured via admin panel";
      } else if (process.env.OPENAI_API_KEY) {
        openaiConfigured = true;
        openaiMessage = "OpenAI API key configured via environment variable";
      } else {
        openaiMessage = "No OpenAI API key configured";
      }
    } catch (error) {
      if (process.env.OPENAI_API_KEY) {
        openaiConfigured = true;
        openaiMessage = "OpenAI API key configured via environment variable";
      } else {
        openaiMessage = "No OpenAI API key configured";
      }
    }
    
    res.json({
      status: "ok",
      services: {
        openai: {
          configured: openaiConfigured,
          message: openaiMessage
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

  // Middleware to check admin access
  const requireAdmin = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  };

  // API Key Management Routes (Admin only)
  
  // Get all API keys for the current admin
  app.get("/api/admin/api-keys", requireAdmin, async (req, res) => {
    try {
      const apiKeys = await storage.getApiKeys(req.user!.id);
      // Return API keys without decrypted values for security
      const safeKeys = apiKeys.map(key => ({
        ...key,
        encryptedKey: key.encryptedKey.substring(0, 8) + '...' // Show only first 8 chars
      }));
      res.json(safeKeys);
    } catch (error) {
      console.error('Get API keys error:', error);
      res.status(500).json({ error: 'Failed to retrieve API keys' });
    }
  });

  // Add new API key
  app.post("/api/admin/api-keys", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertApiKeySchema.parse(req.body);
      
      // Encrypt the API key before storing
      const encryptedKey = encryptApiKey(validatedData.apiKey);
      
      const apiKey = await storage.createApiKey({
        provider: validatedData.provider,
        keyName: validatedData.keyName,
        encryptedKey: encryptedKey,
        createdBy: req.user!.id
      });

      res.status(201).json({
        ...apiKey,
        encryptedKey: apiKey.encryptedKey.substring(0, 8) + '...' // Return masked version
      });
    } catch (error) {
      console.error('Add API key error:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid data provided' });
      } else {
        res.status(500).json({ error: 'Failed to add API key' });
      }
    }
  });

  // Delete API key
  app.delete("/api/admin/api-keys/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteApiKey(req.params.id);
      res.status(200).json({ message: 'API key deleted successfully' });
    } catch (error) {
      console.error('Delete API key error:', error);
      res.status(500).json({ error: 'Failed to delete API key' });
    }
  });

  // Get active API key for a provider (internal use)
  app.get("/api/admin/active-key/:provider", requireAdmin, async (req, res) => {
    try {
      const apiKey = await storage.getActiveApiKey(req.params.provider);
      if (!apiKey) {
        return res.status(404).json({ error: 'No active API key found for this provider' });
      }
      
      // Decrypt and return the actual key (admin access only)
      const decryptedKey = decryptApiKey(apiKey.encryptedKey);
      await storage.updateApiKey(apiKey.id, { lastUsed: new Date() });
      
      res.json({ key: decryptedKey });
    } catch (error) {
      console.error('Get active API key error:', error);
      res.status(500).json({ error: 'Failed to retrieve API key' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

/**
 * Validates that the HTML structure matches new Zendesk Guide KB requirements using DOM parsing
 */
function validateKBArticleStructure(html: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  try {
    // Parse HTML using JSDOM for robust validation
    const dom = new JSDOM(`<!DOCTYPE html><html><body>${html}</body></html>`);
    const body = dom.window.document.body;
    
    // Check that we have content
    if (body.children.length === 0) {
      errors.push('Must contain HTML content');
      return { isValid: false, errors };
    }
    
    // Check that it starts with blockquote.who
    const firstElement = body.children[0];
    if (firstElement.tagName !== 'BLOCKQUOTE' || !firstElement.classList.contains('who')) {
      errors.push('Must start with <blockquote class="who"> audience section');
    }
    
    // Check for required audience section structure
    const audienceElements = body.querySelectorAll('blockquote.who');
    if (audienceElements.length === 0) {
      errors.push('Must contain audience section with class="who"');
    } else {
      const audienceBlock = audienceElements[0];
      const whoText = audienceBlock.textContent?.includes('Who is this article for?');
      if (!whoText) {
        errors.push('Audience section must contain "Who is this article for?" text');
      }
    }
    
    // Check for numbered h2 sections with unique IDs
    const h2Elements = body.querySelectorAll('h2');
    if (h2Elements.length === 0) {
      errors.push('Must contain at least one numbered <h2> section');
    } else {
      let expectedNumber = 1;
      for (const h2 of Array.from(h2Elements)) {
        // Check for ID attribute
        if (!h2.id || !h2.id.startsWith('h_')) {
          errors.push(`H2 section "${h2.textContent}" must have unique ID starting with "h_"`);
        }
        
        // Check for numbering in content
        const text = h2.textContent?.trim() || '';
        const expectedPrefix = `${expectedNumber}.`;
        if (!text.startsWith(expectedPrefix)) {
          errors.push(`H2 section must start with "${expectedPrefix}" (found: "${text.substring(0, 10)}...")`);
        }
        expectedNumber++;
      }
    }
    
    // Check for proper section separators
    const hrElements = body.querySelectorAll('hr');
    if (hrElements.length === 0) {
      errors.push('Must use <hr> tags to separate sections');
    }
    
    // Check for at least one introduction paragraph after audience
    const paragraphs = body.querySelectorAll('p');
    if (paragraphs.length === 0) {
      errors.push('Must contain at least one paragraph for introduction');
    }
    
    // Check for lists (required for proper KB structure)
    const hasLists = body.querySelectorAll('ul, ol').length > 0;
    if (!hasLists) {
      errors.push('Must contain at least one list (ul or ol) for structured content');
    }
    
    // Check for dangerous content that might have bypassed sanitization
    const dangerousSelectors = [
      'script', 'iframe', 'object', 'embed', 'form', 'input',
      '[onclick]', '[onload]', '[onerror]', '[onmouseover]', '[style]'
    ];
    
    for (const selector of dangerousSelectors) {
      if (body.querySelector(selector)) {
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
  // Get OpenAI client with stored key or fallback
  let openaiClient: OpenAI;
  try {
    openaiClient = await getOpenAIClient();
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "OpenAI configuration error",
      htmlContent: ""
    };
  }
  const systemPrompt = `You are a knowledge base content analyzer for Ideagen. Analyze the provided content and extract structured information to create a knowledge base article.

INSTRUCTIONS:
- Determine the appropriate audience role (Users, Administrators, IT Administrators, or CS Engineers)
- Identify what specific need or goal the user has  
- Determine permission level required
- Write a single sentence introduction
- Break content into logical numbered sections with titles
- For each section, provide the complete content including:
  * Paragraphs using <p> tags
  * Numbered steps using <ol><li> tags (end with full stops)
  * Bullet points using <ul><li> tags (no full stops)
  * Callouts using <blockquote class="note"><strong>Note:</strong> text</blockquote>

FORMATTING REQUIREMENTS:
- Use <strong> tags around ALL UI elements (buttons, menus, field names, etc.)
- Use <p> tags for paragraphs
- Use <ol><li> for numbered steps, <ul><li> for bullets
- Use <blockquote class="note/tip/important"> for callouts
- British English spelling and professional tone
- End numbered steps with full stops, bullets without`;

  try {
    // Call OpenAI API with structured JSON output using stored or environment key
    const completion = await openaiClient.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Analyze this content and extract structured information: ${roughNotes}`
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "knowledge_base_article",
          strict: true,
          schema: {
            type: "object",
            properties: {
              audience: {
                type: "object",
                properties: {
                  role: {
                    type: "string",
                    enum: ["Users", "Administrators", "IT Administrators", "CS Engineers"]
                  },
                  need: {
                    type: "string"
                  },
                  permissions: {
                    type: "string",
                    enum: [
                      "No elevated permissions are required.",
                      "Elevated permissions are required.",
                      "Administrator access is required.",
                      "IT Administrator access is required."
                    ]
                  }
                },
                required: ["role", "need", "permissions"],
                additionalProperties: false
              },
              intro: {
                type: "string"
              },
              sections: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: {
                      type: "string"
                    },
                    content: {
                      type: "string",
                      description: "Main content for this section including paragraphs, numbered steps (if any), and bullet points (if any). Use <strong> tags for UI elements."
                    }
                  },
                  required: ["title", "content"],
                  additionalProperties: false
                }
              }
            },
            required: ["audience", "intro", "sections"],
            additionalProperties: false
          }
        }
      },
      temperature: 0.1,
      max_tokens: 4000,
      top_p: 0.1
    });

    const responseContent = completion.choices[0]?.message?.content?.trim() || "";
    if (!responseContent) {
      throw new Error('AI generated empty response');
    }

    // Parse and validate the JSON response
    let articleData: ArticleStructure;
    try {
      const parsedData = JSON.parse(responseContent);
      articleData = ArticleSchema.parse(parsedData);
    } catch (parseError) {
      console.error('JSON parsing/validation error:', parseError);
      throw new Error('AI response format validation failed - invalid JSON structure');
    }

    // Generate HTML deterministically from structured data
    let htmlContent = renderArticleHTML(articleData);
    
    // Basic format validation before sanitization
    if (!htmlContent) {
      throw new Error('AI generated empty response');
    }
    
    // Quick DOM check to ensure we have valid HTML structure
    try {
      const preDom = new JSDOM(`<!DOCTYPE html><html><body>${htmlContent}</body></html>`);
      const preBody = preDom.window.document.body;
      
      // Check that we have content and it starts with blockquote.who
      if (preBody.children.length === 0) {
        throw new Error("AI response format validation failed - no content generated");
      }
      
      const firstElement = preBody.children[0];
      if (firstElement.tagName !== 'BLOCKQUOTE' || !firstElement.classList.contains('who')) {
        throw new Error("AI response format validation failed - must start with <blockquote class=\"who\">");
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
    
    // Final check - ensure sanitization didn't break the structure
    try {
      const finalDom = new JSDOM(`<!DOCTYPE html><html><body>${htmlContent}</body></html>`);
      const finalBody = finalDom.window.document.body;
      
      // Check that we still have content and it starts with blockquote.who
      if (finalBody.children.length === 0) {
        throw new Error("Content validation failed after sanitization - no content remaining");
      }
      
      const firstElement = finalBody.children[0];
      if (firstElement.tagName !== 'BLOCKQUOTE' || !firstElement.classList.contains('who')) {
        throw new Error("Content validation failed after sanitization - structure corrupted");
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
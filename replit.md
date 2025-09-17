# KB Article Formatter

## Overview

A productivity tool that transforms rough notes and unstructured content into polished, production-ready knowledge base articles. The application uses AI-powered formatting to convert informal text into structured HTML articles that follow Zendesk Guide standards, featuring real-time preview capabilities and comprehensive validation.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
**Technology Stack**: React 18 with TypeScript, built using Vite for fast development and optimized builds. The application follows a component-based architecture with strict TypeScript configurations for type safety.

**UI Framework**: Implements shadcn/ui component library built on Radix UI primitives, providing accessible and customizable components. The design system follows Material Design principles with a focus on productivity workflows.

**State Management**: Uses React Query (@tanstack/react-query) for server state management and local React state for UI interactions. Local storage hooks provide persistent draft saving and auto-backup functionality.

**Styling**: Tailwind CSS with a custom design system featuring dark/light theme support. The color palette uses HSL values with CSS custom properties for theme switching, emphasizing professional blue tones and high contrast for readability.

**Layout System**: Two-column split layout with a 40/60 ratio between input and preview panels. Responsive design stacks vertically on mobile devices. Features resizable panels for user customization.

### Backend Architecture
**Runtime**: Node.js with Express server using ESM modules. TypeScript throughout the entire stack for type consistency.

**API Design**: RESTful endpoints with Zod schema validation for request/response typing. Primary endpoint `/api/transform-article` handles AI-powered content transformation.

**AI Integration**: OpenAI API integration using updated Ideagen formatting guidelines. Custom system prompt enforces strict compliance with Ideagen house style including active voice titles, "Who is this article for?" blockquote structure, British English tone, and semantic HTML formatting with blockquote.who audience sections.

**Content Security**: Server-side HTML sanitization using DOMPurify with JSDOM for safe content processing. Strict allowlists for HTML tags and attributes suitable for knowledge base articles.

### Data Storage Solutions
**Database**: PostgreSQL configured through Drizzle ORM with type-safe database operations. Schema supports user management with UUID primary keys and unique constraints.

**Session Management**: In-memory storage implementation with plans for PostgreSQL session store using connect-pg-simple for production scaling.

**Client Storage**: Local storage for draft persistence, auto-save functionality, and user preferences like theme settings. Backup system prevents data loss during long editing sessions.

### Authentication and Authorization
**Current Implementation**: Basic user schema with username/password authentication. User management endpoints support CRUD operations through the storage interface.

**Security Measures**: Password handling with proper validation, session-based authentication preparation, and secure cookie configuration for production deployment.

### Theme and Accessibility
**Theme System**: Comprehensive dark/light mode support with CSS custom properties. Theme persistence through local storage with automatic system preference detection.

**Accessibility**: Built on Radix UI primitives ensuring WCAG compliance. Keyboard navigation support, screen reader compatibility, and focus management throughout the application.

**Typography**: Inter font family for excellent readability in technical content, with JetBrains Mono for code output. Hierarchical text sizing for clear information architecture.

### Content Processing Pipeline
**Input Processing**: Large textarea with character counting and formatting hints. Real-time validation and backup systems prevent content loss.

**AI Transformation**: OpenAI API processes rough notes through custom prompts that understand knowledge base article structure requirements including audience sections, step-by-step instructions, and troubleshooting content.

**Output Validation**: Multi-stage validation checking for required article elements like article wrapper, H1 titles, audience paragraphs, overview sections, and proper HTML structure compliance.

**Preview System**: Live HTML rendering with toggle between formatted preview and raw code view. Copy-to-clipboard functionality for easy content export.

## External Dependencies

### Core Framework Dependencies
- **React 18**: Frontend framework with hooks and TypeScript support
- **Vite**: Build tool and development server with HMR
- **Express**: Node.js web framework for API endpoints
- **TypeScript**: Type safety across the entire application stack

### UI and Styling
- **Radix UI**: Comprehensive set of accessible, unstyled UI primitives
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **shadcn/ui**: Pre-built component library based on Radix UI
- **class-variance-authority**: Type-safe component variant management
- **Lucide React**: Icon library for consistent iconography

### Data Management
- **Drizzle ORM**: Type-safe database operations with PostgreSQL
- **@neondatabase/serverless**: PostgreSQL database driver optimized for serverless
- **React Query**: Server state management and caching
- **Zod**: Schema validation for API requests and responses

### AI and Content Processing
- **OpenAI API**: AI-powered content transformation service
- **DOMPurify**: HTML sanitization for security
- **JSDOM**: Server-side DOM manipulation for content processing

### Development and Build Tools
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration
- **Drizzle Kit**: Database migration and schema management tools

### Utility Libraries
- **wouter**: Lightweight client-side routing
- **date-fns**: Date manipulation and formatting
- **clsx**: Conditional CSS class name utility
- **nanoid**: Unique ID generation for sessions and components
# Google Maps Business Lead Generator

## Overview

This is a full-stack web application that scrapes business data from Google Maps, analyzes their websites to identify optimization opportunities, and exports qualified leads. The system automates lead generation by finding businesses with poor or generic websites that could benefit from web development or SEO services.

The application performs three main functions:
1. Scrapes Google Maps for businesses based on search criteria (type, location, radius)
2. Analyzes business websites to categorize quality (generic/poor, needs optimization, good quality)
3. Extracts contact information (emails, phone numbers) and exports results as CSV

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React 18+ with TypeScript
- Vite as the build tool and development server
- Wouter for lightweight client-side routing
- TanStack Query (React Query) for server state management
- shadcn/ui components with Radix UI primitives
- Tailwind CSS for styling with custom design tokens

**Component Structure:**
- Single-page application (SPA) with dashboard-centric design
- Modular component architecture separating concerns:
  - `SearchForm`: Captures user search parameters
  - `ProgressSection`: Real-time progress tracking with polling
  - `ResultsTable`: Displays scraped business results with filtering
  - `ExportSection`: Handles CSV export with configurable filters
- Shared UI components library (`@/components/ui`) using shadcn patterns
- Form handling with react-hook-form and Zod validation

**Design Decisions:**
- Uses CSS variables for theming support (light/dark mode ready)
- Path aliases (`@/`, `@shared/`) for clean imports
- Real-time updates via polling (2-5 second intervals) instead of WebSockets for simplicity

### Backend Architecture

**Technology Stack:**
- Express.js server with TypeScript
- Puppeteer for web scraping and browser automation
- Drizzle ORM configured for PostgreSQL (via Neon serverless)
- In-memory storage fallback (MemStorage class) for development

**API Design:**
- RESTful endpoints under `/api` namespace:
  - `POST /api/searches` - Create new search and trigger scraping
  - `GET /api/searches` - List all searches
  - `GET /api/searches/:id` - Get specific search details
  - `GET /api/searches/:id/businesses` - Get businesses for a search
- Background job processing without queue infrastructure (async fire-and-forget pattern)
- Structured error handling with appropriate HTTP status codes

**Scraping Architecture:**
Two-service design pattern:
1. **GoogleMapsScraper**: Headless browser automation to extract business listings from Google Maps
2. **WebsiteAnalyzer**: Analyzes business websites to determine quality category and extract contact info

**Design Rationale:**
- Background processing chosen over synchronous responses to handle long-running scraping operations
- Puppeteer selected for robust JavaScript rendering and human-like interaction
- Separation of scraping and analysis allows for independent scaling and testing

### Data Storage

**Database Schema (PostgreSQL via Drizzle ORM):**

1. **Users table** - Authentication (username/password)
2. **Searches table** - Search configurations and status tracking
   - Stores: business type, location, radius, max results, preferences
   - Tracks progress with JSONB field (businesses found, websites analyzed, contacts extracted, qualified leads)
   - Status workflow: pending → in_progress → completed/failed

3. **Businesses table** - Scraped business results
   - Core data: name, website, category, email, phone, location, rating
   - Analysis results stored as JSONB (template detection, mobile responsiveness, SEO issues, load time)
   - Cascade delete relationship with searches

**Storage Abstraction:**
- IStorage interface allows swapping between MemStorage (development) and database implementations
- UUID primary keys generated at database level for PostgreSQL compatibility

### External Dependencies

**Third-party Services:**
- **Neon Database** (@neondatabase/serverless): Serverless PostgreSQL hosting
- **Google Maps**: Data source for business scraping (accessed via Puppeteer automation)

**Key Libraries:**
- **Puppeteer**: Headless Chrome for web scraping and automation
- **Cheerio**: HTML parsing for website analysis
- **Axios**: HTTP client for website content fetching
- **Papa Parse**: CSV generation for data export
- **Drizzle ORM**: Type-safe database queries and migrations
- **Zod**: Runtime schema validation shared between client and server

**Development Tools:**
- Replit-specific plugins for vite (runtime error overlay, dev banner, cartographer)
- ESBuild for server-side bundling in production
- TSX for TypeScript execution in development

**Design Considerations:**
- Puppeteer configured with minimal flags for containerized environments (--no-sandbox, --disable-setuid-sandbox)
- Database credentials loaded from environment variables (DATABASE_URL)
- Shared schema definitions (@shared/schema) ensure type safety across client-server boundary
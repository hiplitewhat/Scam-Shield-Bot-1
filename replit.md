# Scam Sentinel - Discord Bot Dashboard

## Overview

This is a Discord bot-powered scam detection system with a web dashboard. The bot monitors Discord channels for images, uses OCR (Tesseract.js) to extract text from images, and analyzes the content using AI to detect potential scams. The web dashboard displays scan results and statistics in real-time.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state with automatic polling (5-second intervals)
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for smooth UI transitions
- **Build Tool**: Vite with hot module replacement

The frontend is a single-page dashboard that displays:
- Statistics overview (total scans, scam count, safe count)
- Filterable and searchable scan cards
- Detailed scan analysis dialogs

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **Discord Integration**: discord.js v14 for bot functionality
- **OCR**: Tesseract.js for image text extraction
- **AI Analysis**: External AI API (Cloudflare Workers AI endpoint) for scam detection

Key backend components:
- `server/bot.ts`: Discord bot with slash commands (/scan, /scans)
- `server/routes.ts`: REST API endpoints for scan data
- `server/storage.ts`: Database abstraction layer
- `server/openai.ts`: AI text analysis integration

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts`
- **Migrations**: Drizzle Kit (`db:push` command)

Main table: `scans` - stores image URLs, extracted text, analysis results, confidence scores, and Discord metadata (channel/guild IDs)

### API Structure
REST endpoints defined in `shared/routes.ts`:
- `GET /api/scans` - List all scans
- `GET /api/scans/:id` - Get single scan
- `DELETE /api/scans/:id` - Delete scan
- `DELETE /api/scans/cleanup/:daysOld` - Delete old scans

### Build Process
- Development: Vite dev server with Express backend
- Production: esbuild bundles server, Vite builds client to `dist/public`

## External Dependencies

### Discord Bot
- Requires `DISCORD_BOT_TOKEN` environment variable
- Uses slash commands for manual channel scanning
- Monitors messages for images automatically

### Database
- PostgreSQL via `DATABASE_URL` environment variable
- Connection pooling with `pg` package
- Session storage with `connect-pg-simple`

### AI Services
- External AI endpoint for scam analysis (Cloudflare Workers AI)
- Optional OpenAI integration via Replit AI Integrations for image generation and chat features
- Environment variables: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`

### Third-Party Libraries
- `tesseract.js` - Browser/Node OCR engine
- `date-fns` - Date formatting
- `zod` - Schema validation
- `drizzle-zod` - Zod schemas from Drizzle tables
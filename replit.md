# Crucible - Skill Assessment Platform

## Overview

Crucible is a full-stack skill assessment and challenge platform where users complete coding/technical challenges, submit solutions for review, and compete on a global leaderboard. The application features a dark, fire/metal/tech aesthetic ("Crucible" theme) with Replit authentication integration.

The platform allows users to browse challenges by difficulty, submit solutions, track their progress, and see their ranking. Admin functionality for reviewing submissions is exposed at `/review` for demonstration purposes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with CSS variables for theming, shadcn/ui component library (New York style)
- **Animations**: Framer Motion for page transitions and interactions
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful endpoints with Zod schema validation
- **Session Management**: Express-session with PostgreSQL store (connect-pg-simple)

### Data Layer
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema-to-validation integration
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit with `db:push` command

### Authentication
- **Provider**: Replit OpenID Connect (OIDC) integration
- **Strategy**: Passport.js with openid-client
- **Session Storage**: PostgreSQL-backed sessions
- **User Storage**: Automatic user upsert on login via `authStorage`

### Shared Code Pattern
- `shared/` directory contains schemas and API route contracts used by both frontend and backend
- `shared/routes.ts` defines typed API contracts with Zod schemas for input/output validation
- Path aliases: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Build System
- Development: Vite dev server with HMR proxied through Express
- Production: Vite builds frontend to `dist/public`, esbuild bundles server to `dist/index.cjs`
- Server dependencies are selectively bundled to reduce cold start times

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- Tables: `users`, `sessions` (auth), `challenges`, `submissions`

### Authentication Services
- **Replit OIDC**: Identity provider at `https://replit.com/oidc`
- Requires `REPL_ID` and `SESSION_SECRET` environment variables

### UI Component Libraries
- **Radix UI**: Headless component primitives for accessibility
- **shadcn/ui**: Pre-styled component collection built on Radix
- **Lucide React**: Icon library

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migration tooling
- `@tanstack/react-query`: Async state management
- `framer-motion`: Animation library
- `date-fns`: Date formatting utilities
- `zod`: Runtime type validation
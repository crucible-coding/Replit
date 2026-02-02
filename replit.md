# Crucible - Competitive Coding Challenge Platform

## Overview

Crucible is a monetizable competitive coding platform where users solve programming challenges, get AI-powered code reviews with instant 0-100 scores, and compete on a global leaderboard. Built with a dark fire/metal aesthetic.

**Business Model:**
- Free tier: 7 challenges, basic leaderboard
- Pro ($19/mo): All 20+ challenges, AI code reviews, priority grading
- Elite ($39/mo): Everything in Pro + mentoring, custom challenges

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- Added AI-powered code grading using OpenAI integration
- Integrated Stripe for subscription payments (Pro $19/mo, Elite $39/mo)
- Added premium challenges with paywall (13 premium, 7 free)
- Added pricing section on landing page
- Added "Upgrade" button in navbar for logged-in users
- Premium challenges show golden "PRO" badge and require subscription

## Key Features

1. **20+ Coding Challenges** - Easy to Hard difficulty, various categories
2. **AI Code Grading** - Instant 0-100 score with detailed feedback
3. **Global Leaderboard** - Compete and rank against other users
4. **Premium Content** - Unlock advanced challenges with subscription
5. **Stripe Payments** - Secure checkout for Pro/Elite subscriptions

## System Architecture

### Frontend (React + TypeScript)
- **Routing**: Wouter
- **State**: TanStack React Query
- **Styling**: Tailwind CSS + shadcn/ui
- **Animations**: Framer Motion

### Backend (Node.js + Express)
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit OIDC (Google, GitHub, etc.)
- **Payments**: Stripe integration
- **AI**: OpenAI via Replit AI Integrations

### Key Routes
- `/` - Landing page with pricing
- `/dashboard` - Challenge browser
- `/challenge/:id` - Challenge detail + submission
- `/leaderboard` - Global rankings
- `/pricing` - Subscription plans
- `/profile` - User stats + submission history

### Database Tables
- `users` - User profiles with Stripe customer ID
- `challenges` - Coding challenges (isPremium flag)
- `submissions` - User submissions with AI scores

### API Endpoints
- `GET /api/challenges` - List all challenges
- `GET /api/challenges/:id` - Get challenge (blocks premium for free users)
- `POST /api/submissions` - Submit solution (triggers AI grading)
- `GET /api/leaderboard` - Get rankings
- `GET /api/user/subscription` - Check user tier
- `POST /api/stripe/checkout` - Create Stripe checkout session
- `GET /api/stripe/products` - List subscription products

## Environment Variables

Required:
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key (auto-configured)
- Stripe keys (auto-configured via integration)

## Development

```bash
npm run dev          # Start development server
npm run db:push      # Push schema changes to database
```

## Future Ideas

- Fire Light Initiative (audio generation project - separate)
- More challenge categories
- Team competitions
- Code execution sandbox

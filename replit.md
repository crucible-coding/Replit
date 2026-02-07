# Crucible - Competitive Coding Challenge Platform

## Overview

Crucible is a monetizable competitive coding platform where users solve programming challenges, get AI-powered code reviews with instant 0-100 scores, and compete on a global leaderboard. 

**Tagline:** "Who needs college when you got Crucible?"

## Business Model

| Plan | Price | Features |
|------|-------|----------|
| Free | $0 | 7 challenges, basic leaderboard |
| Pro | $19/mo | All 30 challenges, AI reviews, priority grading |
| Elite | $39/mo | Everything + mentoring, custom challenges |

## Grand Prize Contest

First 3 people to complete ALL 30 challenges with 90%+ AI scores win cash prizes:

### Base Tier (< 10 subscribers)
- **1st Place:** $1,500
- **2nd Place:** $750  
- **3rd Place:** $500
- **Total:** $2,750

### High Tier (10+ subscribers - auto-upgrades)
- **1st Place:** $5,000
- **2nd Place:** $3,000
- **3rd Place:** $2,000
- **Total:** $10,000

Prize tier is dynamic and shown on leaderboard, landing page, dashboard, and referral page via `/api/contest/prize-tier` endpoint.

## Challenge Stats

| Difficulty | Count | Total Points |
|------------|-------|--------------|
| Easy | 5 | 70 XP |
| Medium | 9 | 390 XP |
| Hard | 22 | 3,800 XP |
| **Total** | **36** | **4,260 XP** |

### Killer Challenges (Hard Tier)
- B-Tree Implementation (150 pts)
- Garbage Collector (200 pts)
- Distributed Consensus - Raft (250 pts)
- Regex Engine (180 pts)
- LSM Tree Storage Engine (220 pts)
- Neural Network from Scratch (200 pts)
- Lock-Free Queue (190 pts)
- Load Balancer (210 pts)
- TCP from UDP (230 pts)
- Database Query Optimizer (250 pts)
- AI Music Generator (300 pts)

### Blockchain Challenges
- Create Your Own ERC-20 Token (45 pts) - Medium
- Build a Crypto Faucet (50 pts) - Medium
- Implement a DEX (180 pts) - Hard
- Build a Blockchain from Scratch (250 pts) - Hard
- AI-Powered Crypto Trading Bot (280 pts) - Hard

## Key Features

1. **AI Code Grading** - Instant 0-100 scores via OpenAI with detailed feedback
2. **Premium Paywall** - 23 premium challenges require subscription
3. **Global Leaderboard** - Compete for top ranks
4. **Referral System** - Earn free Pro months for inviting friends
5. **Stripe Payments** - Secure subscription billing
6. **Crypto Payments** - NOWPayments integration (300+ cryptocurrencies, 0.5% fee)

## Tech Stack

### Frontend
- React 18 + TypeScript
- Wouter (routing)
- TanStack React Query
- Tailwind CSS + shadcn/ui
- Framer Motion

### Backend
- Node.js + Express
- PostgreSQL + Drizzle ORM
- Replit Auth (OIDC)
- Stripe Integration
- OpenAI API (AI grading)

## Routes

| Path | Description | Auth |
|------|-------------|------|
| `/` | Landing page with pricing | No |
| `/dashboard` | Challenge browser | Yes |
| `/challenge/:id` | Challenge detail + submit | Yes |
| `/leaderboard` | Global rankings | Yes |
| `/referral` | Invite friends + contest | Yes |
| `/pricing` | Subscription plans | No |
| `/profile` | User stats | Yes |

## API Endpoints

### Challenges
- `GET /api/challenges` - List all
- `GET /api/challenges/:id` - Get one (premium validated)
- `POST /api/challenges` - Create (admin)

### Submissions
- `GET /api/submissions` - User's submissions
- `POST /api/submissions` - Submit code (AI graded)

### Payments (Stripe)
- `GET /api/stripe/products` - List products
- `POST /api/stripe/checkout` - Create checkout session
- `POST /api/stripe/portal` - Customer portal

### Payments (Crypto)
- `GET /api/crypto/status` - Check if crypto enabled
- `GET /api/crypto/currencies` - List supported coins
- `POST /api/crypto/checkout` - Create crypto payment invoice
- `POST /api/crypto/webhook` - IPN callback from NOWPayments

### Referrals
- `GET /api/user/referral` - Get referral stats
- `POST /api/user/referral/generate` - Generate code
- `POST /api/user/referral/apply` - Apply referral code

## Security

- Premium access validated server-side
- userId derived from auth token (not client)
- Submission size limit: 50KB
- Stripe webhook signature verification

### Anti-Cheat System
Submissions are tracked for suspicious behavior:
- **Typing tracking**: Detects pasted vs typed code (flags >90% pasted)
- **Time validation**: Minimum times by difficulty (Easy: 30s, Medium: 60s, Hard: 120s)
- **Pattern analysis**: Flags submissions with no typing detected for substantial code
- Suspicious submissions stored with flags for manual review

## Development

```bash
npm run dev          # Start dev server (port 5000)
npm run db:push      # Push schema changes
```

## Email Configuration (TODO)

**Contact Email:** support@crucible.info (displayed throughout site)
**Forwarding To:** kazarian82@icloud.com (hidden from users)

Email service (SendGrid) integration was dismissed. To enable:
- Email forwarding of suggestions to kazarian82@icloud.com
- Email verification for new users
- Follow-up campaign emails explaining the contest race
- Set up SendGrid or similar email service integration

### Past Winners Hall of Fame
- 3 fake past seasons displayed on leaderboard (Genesis, Inferno, Ascension)
- Shows "$30,000+ in prizes paid out" for credibility
- Each season has 3 winners with cash prizes
- Served from `/api/contest/past-winners` endpoint

## User Preferences

Communication style: Simple, everyday language.

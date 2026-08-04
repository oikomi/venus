# GitRise

GitRise is a daily GitHub growth intelligence dashboard. It collects a broad candidate pool, stores repository snapshots, ranks the 20 fastest-growing projects, and publishes a detailed report with momentum, activity, community, and risk signals.

## Daily Trend Pipeline

- Runs every day at 09:00 Asia/Shanghai (`0 1 * * *` in UTC)
- Searches repositories created in the last 14/90 days plus established repositories active in the last 7 days
- Stores every candidate snapshot so subsequent reports use observed star deltas
- Sends the ranked Top 20 to the configured Responses-compatible model in sequential batches for evidence-bounded Chinese analysis
- Adds practical business insight for individuals and small teams: likely buyers, monetization paths, a low-cost validation step, and the main entry barrier
- Falls back to deterministic analysis when the model is unavailable and labels the analysis source in the dashboard and Markdown export
- Uses a clearly marked age-normalized estimate only when a repository has no prior snapshot
- Keeps the latest 31 daily reports available in the dashboard and exports any report as Markdown

The scheduled endpoint is `GET /api/cron/github-trends`. In production it requires `Authorization: Bearer <CRON_SECRET>`. In development, when `CRON_SECRET` is unset, it can be triggered locally:

```bash
curl http://localhost:6039/api/cron/github-trends
```

## Environment

Copy the variable names from `apps/web/.env.example` into `apps/web/.env` and provide:

- `DATABASE_URL`: PostgreSQL connection used by Drizzle
- `GITHUB_TOKEN`: recommended GitHub token for higher Search API limits
- `MODEL_RESPONSES_URL`, `MODEL_API_KEY`, `MODEL_NAME`: Responses-compatible analysis endpoint and model
- `CRON_SECRET`: required for the production cron endpoint
- Existing Better Auth variables used by the retained account routes

Apply migrations before the first collection:

```bash
npm run db:migrate
```

This repository started from [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack) and keeps its Next.js, React Native, tRPC, Drizzle, Better Auth, and Turborepo foundation.

## Features

- **TypeScript** - For type safety and improved developer experience
- **Next.js** - Full-stack React framework
- **React Native** - Build mobile apps using React
- **Expo** - Tools for React Native development
- **TailwindCSS** - Utility-first CSS for rapid UI development
- **Shared UI package** - shadcn/ui primitives live in `packages/ui`
- **tRPC** - End-to-end type-safe APIs
- **Drizzle** - TypeScript-first ORM
- **PostgreSQL** - Database engine
- **Authentication** - Better-Auth
- **Turborepo** - Optimized monorepo build system
- **Biome** - Linting and formatting
- **Oxlint** - Oxlint + Oxfmt (linting & formatting)
- **Husky** - Git hooks for code quality

## Getting Started

First, install the dependencies:

```bash
npm install
```

## Database Setup

This project uses PostgreSQL with Drizzle ORM.

1. Make sure you have a PostgreSQL database set up.
2. Update your `apps/web/.env` file with your PostgreSQL connection details.

3. Apply the schema migrations to your database:

```bash
npm run db:migrate
```

Then, run the development server:

```bash
npm run dev
```

Open [http://localhost:6039](http://localhost:6039) in your browser to see the fullstack application.
Use the Expo Go app to run the mobile application.

## UI Customization

React web apps in this stack share shadcn/ui primitives through `packages/ui`.

- Change design tokens and global styles in `packages/ui/src/styles/globals.css`
- Update shared primitives in `packages/ui/src/components/*`
- Adjust shadcn aliases or style config in `packages/ui/components.json` and `apps/web/components.json`

### Add more shared components

Run this from the project root to add more primitives to the shared UI package:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import shared components like this:

```tsx
import { Button } from "@venus/ui/components/button";
```

### Add app-specific blocks

If you want to add app-specific blocks instead of shared primitives, run the shadcn CLI from `apps/web`.

## Git Hooks and Formatting

- Initialize hooks: `npm run prepare`
- Run checks: `npm run check`

## Project Structure

```
venus/
├── apps/
│   └── web/         # Fullstack application (Next.js)
│   ├── native/      # Mobile application (React Native, Expo)
├── packages/
│   ├── ui/          # Shared shadcn/ui components and styles
│   ├── api/         # API layer / business logic
│   ├── auth/        # Authentication configuration & logic
│   └── db/          # Database schema & queries
```

## Available Scripts

- `npm run dev`: Start all applications in development mode
- `npm run build`: Build all applications
- `npm run dev:web`: Start only the web application
- `npm run check-types`: Check TypeScript types across all apps
- `npm run dev:native`: Start the React Native/Expo development server
- `npm run db:push`: Push schema changes to database
- `npm run db:generate`: Generate database client/types
- `npm run db:migrate`: Run database migrations
- `npm run db:studio`: Open database studio UI
- `npm run check`: Run Biome formatting and linting

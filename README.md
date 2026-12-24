# New Founders

AI-powered venture capital operating system for founder discovery, screening, and evaluation.

## About

New Founders helps investors identify promising startup founders—including first-time, non-traditional founders who may not have a prior track record or business experience, but possess strong technical skills and deep domain knowledge. By combining live data from GitHub and Semantic Scholar with an AI scoring engine, the platform evaluates founders across multiple dimensions: founder quality, market opportunity, idea-market fit, and trust/verification.

## Features

- **Product Discovery**: New GitHub products ranked by stars or growth, with who builds them.
- **AI Scoring Engine**: Weighted multi-axis analysis (40% Founder, 30% Market, 20% Idea, 10% Trust).
- **Founder Workspace**: Deep-dive profiles with research, evidence, memory, and AI analysis.
- **Trust & Claims Gate**: Claim-level verification with a minimum trust threshold.
- **Persistent Memory**: Supabase-backed notes and synthesis per founder.

## Workflow

1. **Discover**: browse new products by GitHub stars and save the people behind them.
   Founders looking for investors add themselves under **My startup** and are listed first.
2. **Founder workspace**: run the AI analysis, add notes, set the pipeline stage.
3. **Memo**: write an investment memo from the analysis, your notes and your thesis (Settings).

Profiles labelled "Sample" are made up.

## Setup

- Apply the migrations in `supabase/migrations`.
- `LOVABLE_API_KEY` (server) is required for AI analysis and memos.
- `GITHUB_TOKEN` (server, optional) raises GitHub's limit from 60 to 5,000 requests an hour.
  A token with no extra permissions is enough.

## Tech Stack

- TanStack Start (React + Vite)
- Tailwind CSS v4 + shadcn/ui
- Supabase (Auth + Database + Storage)
- Lovable AI Gateway
- TypeScript

## Repository

Synced from Lovable: https://github.com/shaibahraiyan-hub/getfundedvc

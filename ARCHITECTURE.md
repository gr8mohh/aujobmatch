# Technical Architecture — AU JobMatch

## High-Level Data Flow

```text
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND  (Browser)                                        │
│  React 18 + Vite 5 + TypeScript + Tailwind + shadcn/ui      │
│  - Landing / Auth / Dashboard / Analyze / History pages     │
│  - PDF parsed client-side via pdfjs-dist                    │
└────────────────────────┬────────────────────────────────────┘
                         │  supabase-js (HTTPS)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  LOVABLE CLOUD  (managed Supabase)                          │
│  - Auth (email + password)                                  │
│  - Postgres with Row-Level Security                         │
│      tables: profiles, resumes, analyses                    │
└────────────────────────┬────────────────────────────────────┘
                         │  functions.invoke("analyze-resume")
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  EDGE FUNCTION  supabase/functions/analyze-resume (Deno)    │
│  1. Tokenize + stopword removal                             │
│  2. Cosine similarity (TF vectors)                          │
│  3. Skill keyword matching                                  │
│  4. ATS heuristic check                                     │
│  5. Calls Lovable AI Gateway (forced tool call)             │
│  6. Blends scores → writes row to `analyses`                │
└────────────────────────┬────────────────────────────────────┘
                         │  HTTPS (Bearer LOVABLE_API_KEY)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  LOVABLE AI GATEWAY                                         │
│  Model: google/gemini-2.5-flash                             │
│  Returns structured JSON via tool_call: submit_analysis     │
└─────────────────────────────────────────────────────────────┘
```

## Stack

| Layer               | Technology                                          |
| ------------------- | --------------------------------------------------- |
| UI framework        | React 18 + Vite 5 + TypeScript 5                    |
| Styling             | Tailwind CSS v3, shadcn/ui, framer-motion           |
| Icons               | lucide-react                                        |
| Routing             | react-router-dom                                    |
| Data fetching       | @tanstack/react-query                               |
| PDF parsing         | pdfjs-dist (client-side, web worker)                |
| Auth + DB + Storage | Lovable Cloud (Supabase Postgres + Auth + RLS)      |
| Server logic        | Deno Edge Functions (`supabase/functions/*`)        |
| LLM                 | Lovable AI Gateway → `google/gemini-2.5-flash`      |
| Notifications       | sonner                                              |
| Tests               | vitest                                              |

## Database Schema (public)

- **profiles** — `id (uuid, PK = auth.users.id)`, `full_name`, `created_at`
- **resumes** — `id`, `user_id`, `filename`, `content`, `word_count`, `created_at`
- **analyses** — `id`, `user_id`, `resume_id`, `job_title`, `job_description`,
  `match_score`, `cosine_score`, `ats_score`, `matched_skills[]`,
  `missing_skills[]`, `strengths[]`, `improvements[]`, `ats_issues[]`,
  `summary`, `created_at`

All tables are protected by **Row-Level Security**: users can only read/write
their own rows (`user_id = auth.uid()`).

## Key Files

```
src/
├── pages/
│   ├── Landing.tsx          # Marketing + How It Works + About modal
│   ├── Auth.tsx             # Sign in / Sign up
│   ├── Dashboard.tsx        # Stats overview
│   ├── Analyze.tsx          # Upload resume + JD, trigger analysis
│   ├── AnalysisDetail.tsx   # Results view (ScoreRing, skills, feedback)
│   └── History.tsx          # Past analyses
├── components/
│   ├── AppLayout.tsx        # Top nav with logo + theme toggle
│   ├── ThemeProvider.tsx    # Dark/light mode context
│   ├── ThemeToggle.tsx      # Sun/Moon switcher
│   ├── ScoreRing.tsx        # Animated radial score
│   └── ui/                  # shadcn primitives
├── lib/pdfParser.ts         # PDF → text (pdfjs-dist)
├── hooks/useAuth.ts         # Centralised auth listener
└── integrations/supabase/   # Auto-generated client + types

supabase/functions/analyze-resume/index.ts   # Main scoring pipeline
```

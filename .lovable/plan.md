## Plan: Documentation overhaul + downloadable source bundle

I'll produce comprehensive project documentation, add a `.env` template, refresh the README with setup + deployment instructions, and package everything into a fresh downloadable zip.

### 1. Create `METHODOLOGY.md`
A single document explaining how AU JobMatch works end-to-end:
- **Text extraction**: PDF parsing via `pdfjs-dist` in the browser (`src/lib/pdfParser.ts`); plain-text fallback.
- **Tokenization & cleanup**: lowercase, regex strip non-alphanumerics, stopword removal (curated list in the edge function).
- **Cosine similarity (NLP scoring)**: term-frequency vectors built per document, cosine formula `dot(A,B) / (|A|·|B|)` returns 0–1, scaled to a 0–100 cosine score.
- **Skill matching**: curated `SKILL_KEYWORDS` dictionary; matched vs missing skills extracted from both texts.
- **ATS check**: heuristic scoring for length, presence of Experience/Education/Skills sections, email and phone detection — each missing item deducts points.
- **LLM analysis**: Lovable AI Gateway (`google/gemini-2.5-flash`) called with a forced tool call (`submit_analysis`) returning `summary`, `strengths`, `improvements`, `overall_match_score`.
- **Final score blend**: `match = 0.40 × cosine + 0.45 × LLM + 0.15 × ATS`.
- **Persistence**: results stored in `analyses` table linked to the user and resume.

### 2. Create `ARCHITECTURE.md`
Stack + data-flow overview with an ASCII diagram:

```text
[ React + Vite + Tailwind + shadcn/ui ]   ← Frontend (src/)
            │  uploads resume + JD
            ▼
[ Supabase Auth + Postgres (RLS) ]        ← Lovable Cloud
            │  invokes
            ▼
[ Edge Function: analyze-resume (Deno) ]  ← supabase/functions/
            │  cosine + ATS locally
            │  calls
            ▼
[ Lovable AI Gateway → Gemini 2.5 Flash ] ← LLM scoring
            │  structured tool call
            ▼
[ analyses table ]  →  AnalysisDetail.tsx  (charts, ScoreRing)
```

Tooling table covers: React 18, Vite 5, TypeScript, Tailwind, shadcn/ui, framer-motion, lucide-react, react-router, @supabase/supabase-js, pdfjs-dist, Deno edge runtime, Lovable AI Gateway.

### 3. Add `.env.example`
Template with the three Vite vars (no real secrets):
```
VITE_SUPABASE_PROJECT_ID="your-project-id"
VITE_SUPABASE_PUBLISHABLE_KEY="your-anon-key"
VITE_SUPABASE_URL="https://your-project.supabase.co"
```
Plus a note that `LOVABLE_API_KEY` is set as a backend secret (not in `.env`).

### 4. Rewrite `README.md`
Sections:
- Project intro (AU JobMatch, Altınbaş University)
- Features
- Tech stack (link to `ARCHITECTURE.md`)
- Methodology (link to `METHODOLOGY.md`)
- Local setup: prerequisites (Node 18+, bun or npm), clone, copy `.env.example` → `.env`, `bun install`, `bun run dev`
- Backend setup notes: Lovable Cloud is auto-provisioned; edge function deploys automatically; required secret `LOVABLE_API_KEY`
- Build: `bun run build`
- Deployment to Vercel and Netlify (both free tiers — see step 5)
- Project structure tree
- License / academic note

### 5. Deployment instructions (inside README)
**Vercel (recommended, free Hobby plan):**
1. Push the repo to GitHub.
2. Import project at vercel.com → "New Project" → select repo.
3. Framework preset auto-detects **Vite**. Build command `bun run build` (or `npm run build`), output dir `dist`.
4. Add env vars from `.env.example` in Vercel → Settings → Environment Variables.
5. Deploy. Add an SPA rewrite via `vercel.json` so React Router deep links work:
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
   ```

**Netlify (also free):**
1. Push to GitHub → "Add new site" → Import.
2. Build command `npm run build`, publish dir `dist`.
3. Add env vars in Site settings → Environment.
4. Add `public/_redirects` with `/* /index.html 200` for SPA routing.

Both options keep the Lovable Cloud backend (database + edge functions) running on Lovable — only the frontend is rehosted.

### 6. Package the source
- Run `zip -r /mnt/documents/au-jobmatch-source-v2.zip . -x 'node_modules/*' '.git/*' '.lovable/*' 'dist/*' 'bun.lockb'`
- Emit a `<lov-artifact>` tag so you can download it.

### Files that will be created/edited
- create `METHODOLOGY.md`
- create `ARCHITECTURE.md`
- create `.env.example`
- create `vercel.json`
- create `public/_redirects`
- rewrite `README.md`
- produce `/mnt/documents/au-jobmatch-source-v2.zip`

No application code (components, edge function, schema) will be modified.

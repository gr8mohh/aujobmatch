# AU JobMatch

> Resume ↔ Job Description matcher built for **Altınbaş University** final-year
> students. Upload a resume + paste a job description and get an instant match
> score, skill-gap analysis, ATS check, and AI-generated feedback.

Final-year graduation project, 2026.

---

## ✨ Features

- 🔐 Email/password authentication (Lovable Cloud)
- 📄 Client-side PDF parsing (pdf.js) — no upload of raw files needed
- 📊 **Cosine similarity** scoring between resume and job description
- 🧠 **LLM analysis** (Google Gemini 2.5 Flash via Lovable AI Gateway)
- ✅ **ATS heuristic check** (sections, length, contact info)
- 🎯 Matched & missing skills, strengths, and actionable improvements
- 🌗 Dark / light theme toggle
- 📚 Personal history of past analyses

📖 See **[METHODOLOGY.md](./METHODOLOGY.md)** for the scoring pipeline.
🏗️ See **[ARCHITECTURE.md](./ARCHITECTURE.md)** for the tech stack & data flow.

---

## 🚀 Quick Start (Local Development)

### Prerequisites

- **Node.js 18+** (or [Bun](https://bun.sh/) — recommended, faster)
- A Lovable Cloud project (or your own Supabase project) for the backend

### 1. Clone & install

```bash
git clone <your-repo-url> au-jobmatch
cd au-jobmatch
bun install      # or: npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Then edit `.env` with the publishable keys from your Lovable Cloud / Supabase
project (Project Settings → API).

> ⚠️ The `LOVABLE_API_KEY` used by the edge function is **not** in `.env`.
> It is stored as an Edge Function secret and is auto-provisioned when you
> work inside Lovable.

### 3. Run the dev server

```bash
bun run dev      # or: npm run dev
# → http://localhost:8080
```

### 4. Build for production

```bash
bun run build    # outputs to ./dist
```

---

## ☁️ Backend (Lovable Cloud / Supabase)

The backend is fully managed by **Lovable Cloud** — no manual setup needed
when developing inside Lovable. If self-hosting on Supabase:

1. Create a Supabase project.
2. Run the SQL migrations in `supabase/migrations/` (creates `profiles`,
   `resumes`, `analyses` tables with RLS).
3. Deploy the edge function:
   ```bash
   supabase functions deploy analyze-resume
   ```
4. In the Supabase dashboard set the secret:
   - `LOVABLE_API_KEY` — get one at [lovable.dev](https://lovable.dev) AI
     Gateway, or replace the gateway call with your own OpenAI/Gemini key.

---

## 🌍 Deploying the Frontend (Free Hosting)

The frontend is a static Vite SPA — both **Vercel** and **Netlify** offer
free tiers that work out of the box. The Lovable Cloud backend keeps running
where it is; only the UI is rehosted.

### Option A — Vercel (recommended)

1. Push the project to GitHub.
2. Go to [vercel.com](https://vercel.com) → **New Project** → import the repo.
3. Vercel auto-detects **Vite**:
   - Build command: `npm run build` (or `bun run build`)
   - Output directory: `dist`
4. **Settings → Environment Variables** — add the three `VITE_*` keys from
   your `.env`.
5. Click **Deploy**. SPA routing already works thanks to the included
   `vercel.json`:
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
   ```

### Option B — Netlify

1. Push to GitHub.
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Import**.
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. **Site settings → Environment variables** — add the three `VITE_*` keys.
5. Deploy. SPA routing is handled by the included `public/_redirects` file:
   ```
   /*    /index.html   200
   ```

### Option C — Cloudflare Pages / GitHub Pages / Render

All work the same way: build with `npm run build`, publish the `dist/`
folder, set the three `VITE_*` env vars.

---

## 📁 Project Structure

```
au-jobmatch/
├── public/                  # Static assets, _redirects (Netlify SPA)
├── src/
│   ├── pages/               # Route components
│   ├── components/          # UI + layout
│   ├── hooks/               # useAuth, etc.
│   ├── lib/                 # pdfParser, utils
│   ├── integrations/        # Supabase client (auto-generated)
│   ├── index.css            # Design tokens (HSL variables)
│   └── main.tsx
├── supabase/
│   ├── functions/
│   │   └── analyze-resume/  # Deno edge function (NLP + LLM)
│   └── config.toml
├── .env.example             # Environment variable template
├── vercel.json              # SPA rewrites for Vercel
├── METHODOLOGY.md           # Scoring pipeline explained
├── ARCHITECTURE.md          # Stack + data flow diagram
└── README.md
```

---

## 📜 License

Academic / educational use. Built as a graduation project at
**Altınbaş University**.

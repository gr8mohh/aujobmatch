# Methodology — How AU JobMatch Works

AU JobMatch evaluates a student's resume against a target job description by
combining classical NLP, an ATS heuristic check, and a Large Language Model
(LLM) review. The final match score is a weighted blend of all three signals.

---

## 1. Text Extraction

**File:** `src/lib/pdfParser.ts`

- Resumes are uploaded as **PDF** or **plain text** (max 5 MB).
- PDFs are parsed **client-side** using [`pdfjs-dist`](https://mozilla.github.io/pdf.js/) v3.
  - The PDF.js worker is loaded from a CDN matching the installed version.
  - Each page's `getTextContent()` items are concatenated into a single string.
- Plain `.txt` files are read directly via `File.text()`.
- A minimum-length check (≥ 100 characters) prevents empty / image-only PDFs
  from being submitted.

The job description is pasted directly into a textarea (max 10 000 characters).

---

## 2. Tokenization & Normalization

**File:** `supabase/functions/analyze-resume/index.ts` → `tokenize()`

For both the resume and the job description we:

1. Lowercase the entire string.
2. Strip non-alphanumeric characters (keeping `+ # . -` so tokens like `c++`,
   `c#`, `node.js` survive).
3. Split on whitespace.
4. Drop tokens shorter than 2 chars and tokens in a curated **stopword list**
   (`the`, `a`, `and`, `is`, `for`, …).

The result is a clean array of content words for each document.

---

## 3. NLP Scoring — Cosine Similarity

**File:** `supabase/functions/analyze-resume/index.ts` → `cosineSimilarity()`

We build a **term-frequency (TF) vector** for each document:

```
tf(word) = number of times that word appears
```

Cosine similarity between two TF vectors `A` and `B` is:

```
            Σ (Aᵢ · Bᵢ)
cos(A,B) = ─────────────────────────
           √(Σ Aᵢ²) · √(Σ Bᵢ²)
```

The result is a value in `[0, 1]`, scaled to a 0–100 **cosine score**.

This rewards resumes whose word distribution overlaps heavily with the job
description's vocabulary.

---

## 4. Skill Matching

**File:** `supabase/functions/analyze-resume/index.ts` → `extractSkills()`

A curated dictionary (`SKILL_KEYWORDS`) of ~80 industry skills is scanned in
both texts. We compute:

- **matched_skills** — skills present in both resume and job description.
- **missing_skills** — skills present in the job description but **not** in the
  resume. These are surfaced in the UI as concrete improvement targets.

---

## 5. ATS Check (Heuristic)

**File:** `supabase/functions/analyze-resume/index.ts` → `atsCheck()`

A lightweight Applicant Tracking System simulation. Starting from 100 we
deduct points when the resume is missing common ATS-friendly elements:

| Check                                    | Penalty |
| ---------------------------------------- | :-----: |
| < ~150 words                             |   −20   |
| > ~2 pages of text                       |   −10   |
| Missing **Experience / Work History**    |   −15   |
| Missing **Education** section            |   −10   |
| Missing **Skills** section               |   −15   |
| No email address detected                |   −10   |
| No phone number detected                 |   −5    |

The function returns the final score (clamped to ≥ 0) and a list of issues
shown to the student.

---

## 6. LLM Analysis

**File:** `supabase/functions/analyze-resume/index.ts` (Lovable AI call)

The resume + job description are sent to the **Lovable AI Gateway** using
model `google/gemini-2.5-flash`. We force a **structured tool call**
(`submit_analysis`) so the model returns valid JSON with:

- `summary` — 2–3 sentence holistic fit overview
- `strengths` — 3–5 specific matches
- `improvements` — 3–5 actionable suggestions
- `overall_match_score` — holistic 0–100 score

429 (rate limit) and 402 (out of credits) responses are caught and surfaced
to the user via toast notifications.

---

## 7. Final Match Score

The three signals are blended into a single 0–100 **match score**:

```
match_score = 0.40 × cosine_score
            + 0.45 × llm_overall_score
            + 0.15 × ats_score
```

Weighting rationale:
- **LLM (45 %)** — captures semantic fit that bag-of-words misses.
- **Cosine (40 %)** — objective, deterministic vocabulary overlap.
- **ATS (15 %)** — formatting hygiene, important for real recruiter pipelines.

---

## 8. Persistence

Results are written to the `analyses` Postgres table (Lovable Cloud) with RLS
so each student only sees their own analyses. The detail page reads back:

`match_score`, `cosine_score`, `ats_score`, `matched_skills`, `missing_skills`,
`strengths`, `improvements`, `ats_issues`, `summary`.

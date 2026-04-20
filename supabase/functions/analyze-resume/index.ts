// Edge function: analyze-resume
// Performs cosine similarity between resume and job description,
// then asks Lovable AI for structured feedback.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ---------- NLP HELPERS ----------

const STOPWORDS = new Set([
  "the","a","an","and","or","but","if","then","else","when","at","by","for",
  "with","about","against","between","into","through","during","before","after",
  "above","below","to","from","up","down","in","out","on","off","over","under",
  "again","further","is","are","was","were","be","been","being","have","has",
  "had","do","does","did","of","as","i","you","he","she","it","we","they","this",
  "that","these","those","my","your","our","their","will","can","could","should",
  "would","may","might","must","also","not","no","yes","so","such","than","too",
  "very","just","only","own","same","more","most","other","any","all","each","both",
]);

// Lower-case, strip non-alphanumerics, split on whitespace, drop stopwords/short tokens.
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

// Build a term-frequency map from tokens.
function termFreq(tokens: string[]): Record<string, number> {
  const tf: Record<string, number> = {};
  for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
  return tf;
}

// Cosine similarity between two TF vectors → returns 0..1
function cosineSimilarity(
  a: Record<string, number>,
  b: Record<string, number>,
): number {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0, magA = 0, magB = 0;
  for (const k of keys) {
    const x = a[k] || 0, y = b[k] || 0;
    dot += x * y;
    magA += x * x;
    magB += y * y;
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

// Curated skill dictionary — extend as needed.
const SKILL_KEYWORDS = [
  "javascript","typescript","python","java","c++","c#","go","rust","ruby","php","swift","kotlin",
  "react","vue","angular","svelte","next.js","nuxt","node.js","express","django","flask","fastapi",
  "spring","rails","laravel","html","css","tailwind","sass","bootstrap",
  "sql","postgresql","mysql","mongodb","redis","sqlite","oracle","dynamodb",
  "aws","azure","gcp","docker","kubernetes","terraform","jenkins","github actions","ci/cd",
  "git","linux","bash","rest","graphql","grpc","microservices","api",
  "machine learning","deep learning","nlp","tensorflow","pytorch","scikit-learn","pandas","numpy",
  "data analysis","data visualization","tableau","power bi","excel",
  "agile","scrum","kanban","jira","figma","communication","leadership","teamwork",
  "problem solving","project management","testing","jest","cypress","selenium",
];

// Find which skills appear in a piece of text.
function extractSkills(text: string): string[] {
  const lower = text.toLowerCase();
  return SKILL_KEYWORDS.filter((s) => lower.includes(s));
}

// Lightweight ATS heuristic — checks for sections, length, contact info.
function atsCheck(resume: string): { score: number; issues: string[] } {
  const issues: string[] = [];
  const lower = resume.toLowerCase();
  let score = 100;

  if (resume.length < 800) {
    issues.push("Resume seems too short (under ~150 words).");
    score -= 20;
  }
  if (resume.length > 12000) {
    issues.push("Resume may be too long; aim for 1–2 pages.");
    score -= 10;
  }
  if (!/experience|work history|employment/.test(lower)) {
    issues.push("Missing 'Experience' section header.");
    score -= 15;
  }
  if (!/education/.test(lower)) {
    issues.push("Missing 'Education' section header.");
    score -= 10;
  }
  if (!/skills|technical skills/.test(lower)) {
    issues.push("Missing 'Skills' section header.");
    score -= 15;
  }
  if (!/[\w.+-]+@[\w-]+\.[\w.-]+/.test(resume)) {
    issues.push("No email address detected.");
    score -= 10;
  }
  if (!/(\+?\d[\d\s().-]{7,})/.test(resume)) {
    issues.push("No phone number detected.");
    score -= 5;
  }
  return { score: Math.max(0, score), issues };
}

// ---------- MAIN HANDLER ----------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const user = userData.user;

    const body = await req.json();
    const { resumeText, jobDescription, jobTitle, resumeId } = body;

    if (!resumeText || !jobDescription || !jobTitle || !resumeId) {
      return new Response(JSON.stringify({ error: "Missing fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ---- 1. Local NLP: cosine similarity + skill matching + ATS ----
    const resumeTokens = tokenize(resumeText);
    const jobTokens = tokenize(jobDescription);
    const cosine = cosineSimilarity(termFreq(resumeTokens), termFreq(jobTokens));
    const cosineScore = Math.round(cosine * 100);

    const resumeSkills = new Set(extractSkills(resumeText));
    const jobSkills = new Set(extractSkills(jobDescription));
    const matched = [...jobSkills].filter((s) => resumeSkills.has(s));
    const missing = [...jobSkills].filter((s) => !resumeSkills.has(s));

    const ats = atsCheck(resumeText);

    // ---- 2. Lovable AI for qualitative feedback ----
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiResp = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content:
                "You are an expert resume reviewer and ATS specialist. Given a resume and a job description, return concise, actionable analysis. Always call the function provided.",
            },
            {
              role: "user",
              content:
                `JOB TITLE: ${jobTitle}\n\nJOB DESCRIPTION:\n${jobDescription}\n\nRESUME:\n${resumeText}\n\nAnalyze fit and return structured feedback.`,
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "submit_analysis",
                description: "Return structured resume analysis",
                parameters: {
                  type: "object",
                  properties: {
                    summary: {
                      type: "string",
                      description: "2-3 sentence overall fit summary",
                    },
                    strengths: {
                      type: "array",
                      items: { type: "string" },
                      description: "3-5 specific strengths matching the job",
                    },
                    improvements: {
                      type: "array",
                      items: { type: "string" },
                      description: "3-5 specific, actionable improvements",
                    },
                    overall_match_score: {
                      type: "integer",
                      description: "Holistic match score 0-100",
                    },
                  },
                  required: [
                    "summary",
                    "strengths",
                    "improvements",
                    "overall_match_score",
                  ],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: {
            type: "function",
            function: { name: "submit_analysis" },
          },
        }),
      },
    );

    if (!aiResp.ok) {
      const txt = await aiResp.text();
      console.error("AI gateway error:", aiResp.status, txt);
      if (aiResp.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit reached. Try again shortly." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      if (aiResp.status === 402) {
        return new Response(
          JSON.stringify({
            error: "AI credits exhausted. Add credits in Settings → Workspace → Usage.",
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiJson = await aiResp.json();
    const toolCall = aiJson.choices?.[0]?.message?.tool_calls?.[0];
    let aiOut = {
      summary: "",
      strengths: [] as string[],
      improvements: [] as string[],
      overall_match_score: cosineScore,
    };
    if (toolCall?.function?.arguments) {
      try {
        aiOut = JSON.parse(toolCall.function.arguments);
      } catch (_) { /* keep defaults */ }
    }

    // ---- 3. Combine scores: weighted blend of cosine + AI + ATS ----
    const matchScore = Math.round(
      cosineScore * 0.4 + aiOut.overall_match_score * 0.45 + ats.score * 0.15,
    );

    // ---- 4. Persist analysis ----
    const { data: saved, error: saveErr } = await supabase
      .from("analyses")
      .insert({
        user_id: user.id,
        resume_id: resumeId,
        job_title: jobTitle,
        job_description: jobDescription,
        match_score: matchScore,
        cosine_score: cosineScore,
        ats_score: ats.score,
        matched_skills: matched,
        missing_skills: missing,
        strengths: aiOut.strengths,
        improvements: aiOut.improvements,
        ats_issues: ats.issues,
        summary: aiOut.summary,
      })
      .select()
      .single();

    if (saveErr) {
      console.error("DB error:", saveErr);
      return new Response(JSON.stringify({ error: "Failed to save analysis" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ analysis: saved }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Unhandled:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});

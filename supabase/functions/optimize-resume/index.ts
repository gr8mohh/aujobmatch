import type {} from "../_shared/ai-gateway/models.d.ts";
import { streamResponse, GatewayError } from "npm:@lovable.dev/ai-gateway";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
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

    const body = await req.json();
    const {
      resumeText,
      jobTitle,
      jobDescription,
      missingSkills = [],
      atsIssues = [],
      consent,
    } = body ?? {};

    if (consent !== true) {
      return new Response(
        JSON.stringify({ error: "Explicit user permission is required before optimizing." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (
      typeof resumeText !== "string" ||
      resumeText.trim().length < 50 ||
      typeof jobTitle !== "string" ||
      !jobTitle.trim() ||
      typeof jobDescription !== "string" ||
      jobDescription.trim().length < 30
    ) {
      return new Response(JSON.stringify({ error: "Invalid or incomplete input fields." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = [
      "You are an expert ATS (Applicant Tracking System) resume optimizer and career coach.",
      "Rewrite the candidate's resume so it scores highly on ATS parsers and matches the target job.",
      "STRICT ETHICS RULES:",
      "1. NEVER fabricate employers, job titles, degrees, certifications, or dates.",
      "2. Keep all factual history true to the original resume.",
      "3. Standardize section headers to clean ATS-friendly headings: SUMMARY, SKILLS, EXPERIENCE, PROJECTS, EDUCATION.",
      "4. Preserve or include placeholders for contact info (email/phone) if present in the original.",
      "5. Rewrite passive bullet points into strong action-verb, impact-focused bullets (STAR style).",
      "6. Naturally integrate relevant keywords from the job description and missing skills list ONLY where truthfully supported by the candidate's background or transferable skills.",
      "7. Output clean plain text with clear line breaks and simple '- ' bullets (no markdown tables or special unicode symbols that break ATS parsers).",
    ].join("\n");

    const userPrompt = [
      `TARGET JOB TITLE: ${jobTitle}`,
      `MISSING SKILLS TO ADDRESS (where truthful): ${Array.isArray(missingSkills) ? missingSkills.join(", ") : ""}`,
      `ATS ISSUES TO FIX: ${Array.isArray(atsIssues) ? atsIssues.join("; ") : ""}`,
      `\nJOB DESCRIPTION:\n${jobDescription}`,
      `\nORIGINAL RESUME:\n${resumeText}`,
    ].join("\n");

    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: systemPrompt,
      input: userPrompt,
      text: {
        format: {
          type: "json_schema",
          name: "optimized_resume_result",
          strict: true,
          schema: {
            type: "object",
            properties: {
              optimized_resume: {
                type: "string",
                description: "Full ATS-optimized plain-text resume ready to copy or download.",
              },
              changes_made: {
                type: "array",
                items: { type: "string" },
                description: "4-6 concise bullet points explaining what was improved.",
              },
              added_keywords: {
                type: "array",
                items: { type: "string" },
                description: "Target job keywords naturally integrated into the resume.",
              },
            },
            required: ["optimized_resume", "changes_made", "added_keywords"],
            additionalProperties: false,
          },
        },
      },
    });

    let outputText = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
        outputText += event.delta;
      }
    }

    if (!outputText.trim()) {
      return new Response(JSON.stringify({ error: "AI returned an empty response" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const result = JSON.parse(outputText);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    if (err instanceof GatewayError) {
      console.error("AI Gateway error:", err.code, err.httpStatus, err.message);
      const status = err.httpStatus ?? 500;
      const message =
        status === 429
          ? "Rate limit reached. Try again shortly."
          : status === 402
            ? "AI credits exhausted. Add credits in Settings → Workspace → Usage."
            : "AI optimization failed. Please try again.";
      return new Response(JSON.stringify({ error: message }), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.error("Unhandled optimize-resume error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
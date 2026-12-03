import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Wand2, ShieldCheck, Loader2, Copy, Download, RefreshCw, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface CvOptimizerProps {
  resumeText: string;
  resumeFilename: string;
  jobTitle: string;
  jobDescription: string;
  missingSkills: string[];
  atsIssues: string[];
}

interface OptimizationResult {
  optimized_resume: string;
  changes_made: string[];
  added_keywords: string[];
}

export function CvOptimizer({
  resumeText,
  resumeFilename,
  jobTitle,
  jobDescription,
  missingSkills,
  atsIssues,
}: CvOptimizerProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const [consented, setConsented] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [rescoring, setRescoring] = useState(false);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [mobileTab, setMobileTab] = useState<"optimized" | "original">("optimized");

  const handleOptimize = async () => {
    if (!consented) return;
    setModalOpen(false);
    setOptimizing(true);
    try {
      const { data, error } = await supabase.functions.invoke("optimize-resume", {
        body: { resumeText, jobTitle, jobDescription, missingSkills, atsIssues, consent: true },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResult(data as OptimizationResult);
      toast.success("Your ATS-optimized CV is ready!");
    } catch (err: any) {
      toast.error(err.message || "Could not optimize CV");
    } finally {
      setOptimizing(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.optimized_resume);
    toast.success("Optimized CV copied to clipboard");
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([result.optimized_resume], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const base = resumeFilename.replace(/\.[^.]+$/, "") || "resume";
    a.href = url;
    a.download = `${base}-ats-optimized.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRescore = async () => {
    if (!user || !result) return;
    setRescoring(true);
    try {
      const { data: resume, error: resumeErr } = await supabase
        .from("resumes")
        .insert({
          user_id: user.id,
          filename: `${resumeFilename.replace(/\.[^.]+$/, "") || "Resume"} (ATS Optimized)`,
          content: result.optimized_resume,
          word_count: result.optimized_resume.split(/\s+/).filter(Boolean).length,
        })
        .select()
        .single();
      if (resumeErr) throw resumeErr;

      const { data, error } = await supabase.functions.invoke("analyze-resume", {
        body: {
          resumeText: result.optimized_resume,
          jobDescription,
          jobTitle,
          resumeId: resume.id,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success("Re-scored your optimized CV!");
      navigate(`/analysis/${data.analysis.id}`);
    } catch (err: any) {
      toast.error(err.message || "Re-scoring failed");
    } finally {
      setRescoring(false);
    }
  };

  return (
    <div className="bg-card-gradient border border-border rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" /> ATS CV Optimizer
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Rewrite your CV with ATS-friendly headers, stronger action verbs, and relevant job keywords — only with your permission.
          </p>
        </div>
        <Button
          onClick={() => { setConsented(false); setModalOpen(true); }}
          disabled={optimizing || !resumeText}
          className="shrink-0 bg-gradient-to-r from-primary to-primary-glow shadow-glow"
        >
          {optimizing ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Optimizing…</>
          ) : (
            <><Wand2 className="h-4 w-4 mr-2" /> {result ? "Re-optimize CV" : "Optimize My CV"}</>
          )}
        </Button>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> Permission to Optimize Your CV
            </DialogTitle>
            <DialogDescription>
              Before AU JobMatch updates your resume for <strong>{jobTitle}</strong>, please review and confirm:
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 text-sm text-foreground/90 my-2">
            <li>• Restructures sections into clean, ATS-readable headers.</li>
            <li>• Rewrites bullet points with stronger action verbs and relevant job keywords.</li>
            <li>• <strong>No fabricated facts:</strong> keeps your real degrees, companies, and dates intact.</li>
          </ul>
          <label className="flex items-start gap-2.5 text-sm cursor-pointer pt-2 border-t border-border">
            <Checkbox checked={consented} onCheckedChange={(v) => setConsented(v === true)} className="mt-0.5" />
            <span>I give permission for AU JobMatch AI to rewrite my CV for ATS optimization.</span>
          </label>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleOptimize} disabled={!consented}>I Consent — Optimize My CV</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {result && (
        <div className="space-y-5 pt-4 border-t border-border">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">What Changed</h3>
              <ul className="space-y-1.5 text-sm text-foreground/90">
                {result.changes_made.map((c, i) => (
                  <li key={i} className="flex gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" /> {c}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Keywords Integrated</h3>
              <div className="flex flex-wrap gap-2">
                {result.added_keywords.length ? result.added_keywords.map((k) => (
                  <span key={k} className="px-2.5 py-1 rounded-md bg-primary/15 text-primary text-xs font-medium">{k}</span>
                )) : <p className="text-xs text-muted-foreground">Formatting and phrasing refined.</p>}
              </div>
            </div>
          </div>

          <div className="flex md:hidden gap-2">
            <Button size="sm" variant={mobileTab === "optimized" ? "default" : "outline"} onClick={() => setMobileTab("optimized")}>
              Optimized CV
            </Button>
            <Button size="sm" variant={mobileTab === "original" ? "default" : "outline"} onClick={() => setMobileTab("original")}>
              Original CV
            </Button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className={mobileTab === "original" ? "block" : "hidden md:block"}>
              <p className="text-xs font-medium text-muted-foreground mb-1.5">Original CV</p>
              <pre className="p-4 rounded-xl bg-muted/40 border border-border text-xs font-mono whitespace-pre-wrap max-h-96 overflow-y-auto">
                {resumeText}
              </pre>
            </div>
            <div className={mobileTab === "optimized" ? "block" : "hidden md:block"}>
              <p className="text-xs font-medium text-success mb-1.5">ATS-Optimized CV</p>
              <pre className="p-4 rounded-xl bg-success/5 border border-success/30 text-xs font-mono whitespace-pre-wrap max-h-96 overflow-y-auto">
                {result.optimized_resume}
              </pre>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="h-4 w-4 mr-1.5" /> Copy
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-1.5" /> Download .txt
            </Button>
            <Button size="sm" onClick={handleRescore} disabled={rescoring}>
              {rescoring ? (
                <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Re-scoring…</>
              ) : (
                <><RefreshCw className="h-4 w-4 mr-1.5" /> Test Optimized CV Score</>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
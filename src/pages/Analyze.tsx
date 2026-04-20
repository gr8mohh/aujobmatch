import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Upload, FileText, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { extractTextFromPdf } from "@/lib/pdfParser";

const Analyze = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [resumeText, setResumeText] = useState("");
  const [resumeFilename, setResumeFilename] = useState("");
  const [parsing, setParsing] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analyzing, setAnalyzing] = useState(false);

  const handleFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large (max 5 MB).");
      return;
    }
    setParsing(true);
    try {
      let text = "";
      if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
        text = await extractTextFromPdf(file);
      } else if (file.type.startsWith("text/") || file.name.endsWith(".txt")) {
        text = await file.text();
      } else {
        toast.error("Only PDF or .txt files supported.");
        return;
      }
      if (text.length < 100) {
        toast.error("Couldn't extract enough text from file.");
        return;
      }
      setResumeText(text);
      setResumeFilename(file.name);
      toast.success(`Parsed ${file.name} (${text.split(/\s+/).length} words).`);
    } catch (err: any) {
      toast.error("Failed to parse file: " + (err.message || "unknown"));
    } finally {
      setParsing(false);
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleAnalyze = async () => {
    if (!user) return;
    if (!resumeText.trim()) return toast.error("Upload or paste a resume first.");
    if (!jobTitle.trim()) return toast.error("Enter a job title.");
    if (jobDescription.trim().length < 50) return toast.error("Job description is too short.");

    setAnalyzing(true);
    try {
      // 1. Save resume
      const { data: resume, error: resumeErr } = await supabase
        .from("resumes")
        .insert({
          user_id: user.id,
          filename: resumeFilename || "Pasted resume",
          content: resumeText,
          word_count: resumeText.split(/\s+/).length,
        })
        .select()
        .single();
      if (resumeErr) throw resumeErr;

      // 2. Call edge function
      const { data, error } = await supabase.functions.invoke("analyze-resume", {
        body: {
          resumeText,
          jobDescription,
          jobTitle,
          resumeId: resume.id,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success("Analysis complete!");
      navigate(`/analysis/${data.analysis.id}`);
    } catch (err: any) {
      toast.error(err.message || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold">New Analysis</h1>
        <p className="text-muted-foreground mt-1">
          Upload a resume and paste a job description. We'll do the rest.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Resume input */}
        <div className="bg-card-gradient border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" /> Your Resume
            </h2>
            {resumeFilename && (
              <button
                onClick={() => { setResumeText(""); setResumeFilename(""); }}
                className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1"
              >
                <X className="h-3 w-3" /> Clear
              </button>
            )}
          </div>

          {!resumeText ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-border rounded-xl p-10 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition-colors"
            >
              {parsing ? (
                <Loader2 className="h-10 w-10 text-primary mx-auto animate-spin" />
              ) : (
                <Upload className="h-10 w-10 text-muted-foreground mx-auto" />
              )}
              <p className="mt-3 text-sm font-medium">Drop PDF or TXT, or click to browse</p>
              <p className="text-xs text-muted-foreground mt-1">Max 5 MB</p>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <FileText className="h-4 w-4 text-success" />
                <span className="font-medium truncate">{resumeFilename}</span>
                <span className="text-muted-foreground">· {resumeText.split(/\s+/).length} words</span>
              </div>
              <Textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                rows={10}
                className="text-xs font-mono"
              />
            </div>
          )}

          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
              Or paste resume text manually
            </summary>
            <Textarea
              className="mt-3"
              rows={6}
              placeholder="Paste your resume here…"
              onChange={(e) => {
                setResumeText(e.target.value);
                if (!resumeFilename) setResumeFilename("Pasted resume");
              }}
            />
          </details>
        </div>

        {/* Job description */}
        <div className="bg-card-gradient border border-border rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" /> Job Description
          </h2>
          <div className="space-y-2">
            <Label htmlFor="jobTitle">Job title</Label>
            <Input
              id="jobTitle"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
              maxLength={150}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jobDesc">Description</Label>
            <Textarea
              id="jobDesc"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={14}
              placeholder="Paste the full job description here…"
              maxLength={10000}
            />
            <p className="text-xs text-muted-foreground text-right">
              {jobDescription.length} / 10000
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          onClick={handleAnalyze}
          disabled={analyzing}
          size="lg"
          className="bg-gradient-to-r from-primary to-primary-glow shadow-glow"
        >
          {analyzing ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing…</>
          ) : (
            <><Sparkles className="h-4 w-4 mr-2" /> Analyze fit</>
          )}
        </Button>
      </div>
    </div>
  );
};

export default Analyze;

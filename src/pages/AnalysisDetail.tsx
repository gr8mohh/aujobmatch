import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/ScoreRing";
import { CvOptimizer } from "@/components/CvOptimizer";
import { ArrowLeft, CheckCircle2, AlertCircle, TrendingUp, ShieldAlert, Trash2, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface Analysis {
  id: string;
  resume_id: string;
  job_title: string;
  job_description: string;
  match_score: number;
  cosine_score: number;
  ats_score: number;
  matched_skills: string[];
  missing_skills: string[];
  strengths: string[];
  improvements: string[];
  ats_issues: string[];
  summary: string;
  created_at: string;
  resumes?: { content: string; filename: string } | null;
}

const AnalysisDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [a, setA] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data, error } = await supabase
        .from("analyses")
        .select("*, resumes(content, filename)")
        .eq("id", id)
        .single();
      if (error) toast.error("Could not load analysis");
      else setA(data as any);
      setLoading(false);
    })();
  }, [id]);

  const handleDelete = async () => {
    if (!a) return;
    if (!confirm("Delete this analysis?")) return;
    const { error } = await supabase.from("analyses").delete().eq("id", a.id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    navigate("/history");
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!a) return <p className="text-center text-muted-foreground">Not found.</p>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/history"><ArrowLeft className="h-4 w-4 mr-1" /> Back</Link>
      </Button>

      {/* Header */}
      <div className="bg-card-gradient border border-border rounded-2xl p-8 shadow-card-soft">
        <div className="flex flex-col md:flex-row md:items-center gap-8">
          <ScoreRing score={a.match_score} size={170} label="Match" />
          <div className="flex-1">
            <h1 className="font-display text-2xl md:text-3xl font-bold">{a.job_title}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {new Date(a.created_at).toLocaleString()}
            </p>
            <p className="mt-4 text-foreground/90 leading-relaxed">{a.summary}</p>
            <div className="grid grid-cols-2 gap-4 mt-5">
              <SubScore label="Keyword (cosine)" score={a.cosine_score} />
              <SubScore label="ATS readiness" score={a.ats_score} />
            </div>
          </div>
        </div>
      </div>

      {a.resumes?.content && (
        <CvOptimizer
          resumeText={a.resumes.content}
          resumeFilename={a.resumes.filename}
          jobTitle={a.job_title}
          jobDescription={a.job_description}
          missingSkills={a.missing_skills}
          atsIssues={a.ats_issues}
        />
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card title="Matched skills" icon={CheckCircle2} tone="success">
          {a.matched_skills.length ? (
            <div className="flex flex-wrap gap-2">
              {a.matched_skills.map((s) => (
                <span key={s} className="px-2.5 py-1 rounded-md bg-success/15 text-success text-xs font-medium">
                  {s}
                </span>
              ))}
            </div>
          ) : <Empty>No skill matches detected.</Empty>}
        </Card>

        <Card title="Missing skills" icon={AlertCircle} tone="warning">
          {a.missing_skills.length ? (
            <div className="flex flex-wrap gap-2">
              {a.missing_skills.map((s) => (
                <span key={s} className="px-2.5 py-1 rounded-md bg-warning/15 text-warning text-xs font-medium">
                  {s}
                </span>
              ))}
            </div>
          ) : <Empty>No critical gaps detected.</Empty>}
        </Card>

        <Card title="Strengths" icon={TrendingUp} tone="primary">
          {a.strengths.length ? (
            <ul className="space-y-2.5">
              {a.strengths.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed">
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" /> {s}
                </li>
              ))}
            </ul>
          ) : <Empty>None listed.</Empty>}
        </Card>

        <Card title="Improvements" icon={Sparkles} tone="accent">
          {a.improvements.length ? (
            <ul className="space-y-2.5">
              {a.improvements.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed">
                  <TrendingUp className="h-4 w-4 text-accent shrink-0 mt-0.5" /> {s}
                </li>
              ))}
            </ul>
          ) : <Empty>None.</Empty>}
        </Card>

        <Card title="ATS issues" icon={ShieldAlert} tone="destructive" className="md:col-span-2">
          {a.ats_issues.length ? (
            <ul className="space-y-2">
              {a.ats_issues.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" /> {s}
                </li>
              ))}
            </ul>
          ) : <Empty>No ATS issues detected. Your resume is ATS-friendly.</Empty>}
        </Card>
      </div>

      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={handleDelete} className="text-destructive hover:text-destructive">
          <Trash2 className="h-4 w-4 mr-1" /> Delete analysis
        </Button>
      </div>
    </div>
  );
};

function SubScore({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{score}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-1000"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

function Card({ title, icon: Icon, children, tone = "primary", className = "" }: any) {
  const tones: Record<string, string> = {
    success: "text-success bg-success/15",
    warning: "text-warning bg-warning/15",
    destructive: "text-destructive bg-destructive/15",
    primary: "text-primary bg-primary/15",
    accent: "text-accent bg-accent/15",
  };
  return (
    <div className={`bg-card-gradient border border-border rounded-xl p-6 ${className}`}>
      <h3 className="flex items-center gap-2 font-display font-semibold mb-4">
        <span className={`h-7 w-7 rounded-md flex items-center justify-center ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
        {title}
      </h3>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export default AnalysisDetail;

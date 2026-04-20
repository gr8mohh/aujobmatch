import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Brain, FileSearch, Sparkles, Target, ShieldCheck, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const features = [
  { icon: Target, title: "Job Match Score", desc: "Cosine similarity + AI scoring blended into one clear 0–100 number." },
  { icon: Sparkles, title: "AI Feedback", desc: "Specific strengths, missing skills, and rewrite suggestions." },
  { icon: ShieldCheck, title: "ATS Check", desc: "Detects missing sections, contact info, and format red flags." },
  { icon: FileSearch, title: "Multi-Resume Compare", desc: "Try the same job against several resumes. Pick the winner." },
];

const Landing = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="container flex items-center justify-between h-16">
        <div className="flex items-center gap-2 font-display font-bold text-xl">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow">
            <Brain className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-gradient">ResumeIQ</span>
        </div>
        <Button asChild variant="ghost">
          <Link to={user ? "/dashboard" : "/auth"}>{user ? "Open dashboard" : "Sign in"}</Link>
        </Button>
      </header>

      {/* Hero */}
      <section className="container py-20 md:py-32 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-sm text-primary mb-6 animate-fade-in-up">
          <Sparkles className="h-3.5 w-3.5" /> AI-Powered Resume Analyzer
        </div>
        <h1 className="font-display text-5xl md:text-7xl font-bold mb-6 animate-fade-in-up">
          Land the right role
          <br />
          <span className="text-gradient">with AI on your side.</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-fade-in-up">
          Upload your resume, paste a job description, and get an instant match score, missing-skill report,
          and concrete improvements — powered by NLP and large language models.
        </p>
        <div className="flex items-center justify-center gap-4 animate-fade-in-up">
          <Button asChild size="lg" className="bg-gradient-to-r from-primary to-primary-glow shadow-glow hover:shadow-elegant transition-all">
            <Link to={user ? "/analyze" : "/auth"}>
              Get started <ArrowRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="container pb-24">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f) => (
            <div key={f.title} className="bg-card-gradient border border-border/60 rounded-xl p-6 hover:border-primary/40 transition-colors shadow-card-soft">
              <div className="h-11 w-11 rounded-lg bg-primary/15 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-display font-semibold mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="container border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        Built for graduation project · ResumeIQ
      </footer>
    </div>
  );
};

export default Landing;

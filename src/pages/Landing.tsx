import { Link } from "react-router-dom";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FileSearch, Sparkles, Target, ShieldCheck, ArrowRight, Info, FileText, Calculator, Brain } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/ThemeToggle";
import auLogo from "@/assets/altinbas-logo.jpg";

const features = [
  { icon: Target, title: "Job Match Score", desc: "Cosine similarity + AI scoring blended into one clear 0–100 number." },
  { icon: Sparkles, title: "AI Feedback", desc: "Specific strengths, missing skills, and rewrite suggestions." },
  { icon: ShieldCheck, title: "ATS Check", desc: "Detects missing sections, contact info, and format red flags." },
  { icon: FileSearch, title: "Multi-Resume Compare", desc: "Try the same job against several resumes. Pick the winner." },
];

const steps = [
  {
    n: "1",
    icon: FileText,
    title: "Text Extraction",
    desc: "Resume and job description are parsed and tokenized, stopwords removed.",
  },
  {
    n: "2",
    icon: Calculator,
    title: "NLP Scoring",
    desc: "Term-frequency vectors are built and cosine similarity is computed.",
  },
  {
    n: "3",
    icon: Brain,
    title: "LLM Analysis",
    desc: "An LLM evaluates semantic fit, strengths, missing skills, and generates feedback.",
  },
];

const Landing = () => {
  const { user } = useAuth();
  const [aboutOpen, setAboutOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="container flex items-center justify-between h-16">
        <div className="flex items-center gap-3 font-display font-bold text-xl">
          <img src={auLogo} alt="Altınbaş University" className="h-10 w-auto rounded" />
          <span className="text-gradient">AU JobMatch</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setAboutOpen(true)}>
            <Info className="h-4 w-4 mr-1" /> About
          </Button>
          <ThemeToggle />
          <Button asChild variant="ghost">
            <Link to={user ? "/dashboard" : "/auth"}>{user ? "Open dashboard" : "Sign in"}</Link>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="container py-20 md:py-28 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-sm text-primary mb-6 animate-fade-in-up">
          <Sparkles className="h-3.5 w-3.5" /> Altınbaş University · Graduation Project
        </div>
        <h1 className="font-display text-5xl md:text-7xl font-bold mb-6 animate-fade-in-up">
          Does your resume
          <br />
          <span className="text-gradient">match this job?</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-fade-in-up">
          Built for Altınbaş University final-year students. Upload your resume and a job description
          to get an instant match score, missing-skill report, and specific improvement suggestions
          powered by NLP and LLM analysis.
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
      <section className="container pb-16">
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

      {/* How It Works */}
      <section
        className="container pb-24"
        aria-labelledby="how-it-works-heading"
      >
        <div className="text-center mb-12 md:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-accent/30 bg-accent/10 text-xs font-medium text-accent mb-4">
            <Sparkles className="h-3 w-3" aria-hidden="true" /> The Process
          </div>
          <h2
            id="how-it-works-heading"
            className="font-display text-3xl md:text-5xl font-bold mb-4 tracking-tight"
          >
            How It <span className="text-gradient">Works</span>
          </h2>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            From raw text to actionable feedback in three transparent steps.
          </p>
        </div>

        <ol
          className="grid gap-6 sm:gap-5 md:grid-cols-3 md:gap-6 relative"
          role="list"
        >
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <li
                key={s.n}
                className="group relative bg-card-gradient border border-border/60 rounded-2xl p-6 md:p-7 shadow-card-soft hover:border-primary/40 hover:shadow-elegant transition-all duration-300 focus-within:border-primary/50"
              >
                {/* Step number badge */}
                <div className="flex items-center justify-between mb-5">
                  <div
                    className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground flex items-center justify-center shadow-glow"
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className="font-display text-4xl md:text-5xl font-bold text-muted-foreground/20 leading-none select-none"
                    aria-hidden="true"
                  >
                    0{s.n}
                  </span>
                </div>

                <h3 className="font-display text-lg md:text-xl font-semibold mb-2 tracking-tight">
                  <span className="sr-only">Step {s.n}: </span>
                  {s.title}
                </h3>
                <p className="text-sm md:text-[15px] text-muted-foreground leading-relaxed">
                  {s.desc}
                </p>

                {/* Connector arrow (desktop only, between cards) */}
                {i < steps.length - 1 && (
                  <div
                    className="hidden md:flex absolute top-1/2 -right-4 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-background border border-border/60 items-center justify-center text-muted-foreground"
                    aria-hidden="true"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <footer className="container py-6 mt-auto border-t border-border/50 text-center text-sm text-muted-foreground">
        AU JobMatch · Built for Altınbaş University Students ·{" "}
        <button
          onClick={() => setAboutOpen(true)}
          className="underline-offset-4 hover:underline hover:text-foreground transition-colors"
        >
          About this tool
        </button>
      </footer>

      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>About AU JobMatch</DialogTitle>
            <DialogDescription className="pt-2 leading-relaxed">
              This tool was built as a graduation project to help our students assess
              resume-job fit before applying. It uses tokenization, cosine similarity,
              and LLM analysis to provide comprehensive feedback.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Landing;

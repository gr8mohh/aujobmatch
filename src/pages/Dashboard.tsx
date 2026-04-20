import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { FileSearch, FileText, History as HistoryIcon, Plus, TrendingUp } from "lucide-react";
import { ScoreRing } from "@/components/ScoreRing";

interface Stats {
  resumes: number;
  analyses: number;
  avgScore: number;
  recent: { id: string; job_title: string; match_score: number; created_at: string }[];
}

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({ resumes: 0, analyses: 0, avgScore: 0, recent: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ count: resumes }, { data: analyses }] = await Promise.all([
        supabase.from("resumes").select("id", { count: "exact", head: true }),
        supabase.from("analyses").select("id, job_title, match_score, created_at").order("created_at", { ascending: false }),
      ]);
      const list = analyses ?? [];
      const avg = list.length ? Math.round(list.reduce((s, a) => s + a.match_score, 0) / list.length) : 0;
      setStats({ resumes: resumes ?? 0, analyses: list.length, avgScore: avg, recent: list.slice(0, 5) });
      setLoading(false);
    })();
  }, [user]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back. Ready to analyze?</p>
        </div>
        <Button asChild size="lg" className="bg-gradient-to-r from-primary to-primary-glow shadow-glow">
          <Link to="/analyze"><Plus className="h-4 w-4 mr-1" /> New analysis</Link>
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={FileText} label="Resumes uploaded" value={stats.resumes} />
        <StatCard icon={FileSearch} label="Analyses run" value={stats.analyses} />
        <div className="bg-card-gradient border border-border rounded-xl p-6 flex items-center gap-5">
          <ScoreRing score={stats.avgScore} size={96} />
          <div>
            <div className="text-sm text-muted-foreground">Average match</div>
            <div className="font-display text-xl font-semibold mt-1">across all analyses</div>
          </div>
        </div>
      </div>

      <div className="bg-card-gradient border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <HistoryIcon className="h-5 w-5 text-primary" /> Recent analyses
          </h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/history">View all</Link>
          </Button>
        </div>
        {loading ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : stats.recent.length === 0 ? (
          <div className="text-center py-12">
            <TrendingUp className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-muted-foreground">No analyses yet. Run your first one!</p>
          </div>
        ) : (
          <ul className="divide-y divide-border/60">
            {stats.recent.map((a) => (
              <li key={a.id}>
                <Link
                  to={`/analysis/${a.id}`}
                  className="flex items-center justify-between py-3 hover:bg-secondary/40 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{a.job_title}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(a.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <ScoreRing score={a.match_score} size={56} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="bg-card-gradient border border-border rounded-xl p-6">
      <div className="h-10 w-10 rounded-lg bg-primary/15 flex items-center justify-center mb-3">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div className="text-3xl font-display font-bold">{value}</div>
      <div className="text-sm text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

export default Dashboard;

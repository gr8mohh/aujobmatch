import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScoreRing } from "@/components/ScoreRing";
import { History as HistoryIcon, Search, Plus, FileSearch } from "lucide-react";

interface Row {
  id: string;
  job_title: string;
  match_score: number;
  cosine_score: number;
  ats_score: number;
  created_at: string;
}

const History = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("analyses")
        .select("id, job_title, match_score, cosine_score, ats_score, created_at")
        .order("created_at", { ascending: false });
      setRows((data ?? []) as Row[]);
      setLoading(false);
    })();
  }, [user]);

  const filtered = rows.filter((r) => r.job_title.toLowerCase().includes(q.toLowerCase()));

  // Group by job_title for compare-by-job
  const grouped: Record<string, Row[]> = {};
  for (const r of filtered) {
    (grouped[r.job_title] = grouped[r.job_title] || []).push(r);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold flex items-center gap-3">
            <HistoryIcon className="h-8 w-8 text-primary" /> Analysis history
          </h1>
          <p className="text-muted-foreground mt-1">
            Every analysis you've run. Group of multiple resumes per job lets you compare.
          </p>
        </div>
        <Button asChild className="bg-gradient-to-r from-primary to-primary-glow shadow-glow">
          <Link to="/analyze"><Plus className="h-4 w-4 mr-1" /> New</Link>
        </Button>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by job title…"
          className="pl-10"
        />
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="bg-card-gradient border border-border rounded-xl p-12 text-center">
          <FileSearch className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">No analyses yet.</p>
          <Button asChild>
            <Link to="/analyze">Run your first analysis</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([title, group]) => (
            <div key={title} className="bg-card-gradient border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-semibold">{title}</h2>
                {group.length > 1 && (
                  <span className="text-xs px-2 py-0.5 rounded-md bg-accent/15 text-accent font-medium">
                    Compare · {group.length} resumes
                  </span>
                )}
              </div>
              <ul className="divide-y divide-border/60">
                {group.map((r) => (
                  <li key={r.id}>
                    <Link
                      to={`/analysis/${r.id}`}
                      className="flex items-center justify-between py-3 -mx-2 px-2 rounded-lg hover:bg-secondary/40 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleString()}
                        </div>
                        <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                          <span>Cosine: <span className="text-foreground font-medium">{r.cosine_score}</span></span>
                          <span>ATS: <span className="text-foreground font-medium">{r.ats_score}</span></span>
                        </div>
                      </div>
                      <ScoreRing score={r.match_score} size={56} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;

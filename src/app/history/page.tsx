"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AnalysisHistoryEntry, KanbanStage } from "@/lib/types";
import { ThemeToggle } from "@/components/ThemeToggle";

const STAGE_COLORS: Record<KanbanStage, string> = {
  Backlog: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30",
  Todo: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  "In Progress": "bg-blue-500/20 text-blue-300 border-blue-500/30",
  Review: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  Done: "bg-green-500/20 text-green-300 border-green-500/30",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const [entries, setEntries] = useState<AnalysisHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/history")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setEntries(data);
        else setError(data.error || "Failed to load history");
      })
      .catch(() => setError("Failed to load history"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm transition-colors">
              ← Back
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm font-medium">Analysis History</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">History</h2>
          <span className="text-sm text-muted-foreground">{entries.length} analyses</span>
        </div>

        {loading && (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {!loading && entries.length === 0 && !error && (
          <div className="text-center py-16 text-muted-foreground">
            <div className="text-4xl mb-3">📂</div>
            <p className="font-medium">No analyses yet</p>
            <p className="text-sm mt-1">Analyze a task from the dashboard to see it here.</p>
            <Link href="/" className="mt-3 inline-block text-sm underline underline-offset-4">
              Go to Dashboard →
            </Link>
          </div>
        )}

        <div className="space-y-3">
          {entries.map((entry) => {
            const isOpen = expanded === entry.id;
            const stageColor = STAGE_COLORS[entry.suggested_stage] ?? "bg-zinc-500/20 text-zinc-300 border-zinc-500/30";

            return (
              <div key={entry.id} className="rounded-lg border border-border bg-card overflow-hidden">
                {/* Row */}
                <button
                  onClick={() => setExpanded(isOpen ? null : entry.id)}
                  className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-accent/30 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-mono text-muted-foreground shrink-0">
                        {entry.youtrack_task_id}
                      </span>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${stageColor}`}>
                        {entry.suggested_stage}
                      </span>
                    </div>
                    <p className="text-sm font-medium truncate">{entry.task_title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDate(entry.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/tasks/${encodeURIComponent(entry.youtrack_task_id)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs text-primary underline underline-offset-4 hover:text-primary/80"
                    >
                      Re-analyze
                    </Link>
                    <span className="text-muted-foreground text-sm">{isOpen ? "▲" : "▼"}</span>
                  </div>
                </button>

                {/* Expanded analysis */}
                {isOpen && entry.analysis && (
                  <div className="border-t border-border px-4 py-4 space-y-4 text-sm">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Summary</p>
                      <p className="leading-relaxed">{entry.analysis.summary}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Type</p>
                        <span className="text-sm font-medium">{entry.analysis.taskType}</span>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Stage</p>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${stageColor}`}>
                          {entry.analysis.suggestedKanbanStage}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Environment</p>
                        <span className="text-sm font-medium">{entry.analysis.environmentMapping}</span>
                      </div>
                    </div>

                    {entry.analysis.whatNeedsToBeDone?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">What Needs to Be Done</p>
                        <ul className="space-y-1">
                          {entry.analysis.whatNeedsToBeDone.map((item, i) => (
                            <li key={i} className="flex gap-2 text-sm">
                              <span className="text-muted-foreground shrink-0">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

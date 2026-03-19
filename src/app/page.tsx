"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { YouTrackTask } from "@/lib/types";
import { getTaskStatus, getTaskTags } from "@/lib/youtrack/youtrackService";
import { ThemeToggle } from "@/components/ThemeToggle";

const STAGE_COLORS: Record<string, string> = {
  "In Progress": "bg-blue-500/20 text-blue-400 border-blue-500/30",
  "Review": "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  "Done": "bg-green-500/20 text-green-400 border-green-500/30",
  "Todo": "bg-purple-500/20 text-purple-400 border-purple-500/30",
  "Backlog": "bg-zinc-500/20 text-zinc-400 border-zinc-500/30",
};

function StatusBadge({ status }: { status: string }) {
  const color = STAGE_COLORS[status] ?? "bg-zinc-500/20 text-zinc-400 border-zinc-500/30";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${color}`}>
      {status}
    </span>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<YouTrackTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? "");
    });
    loadTasks();
  }, []);

  async function loadTasks() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/tasks");
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to load tasks");
      }
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  const filtered = tasks.filter((t) =>
    t.summary.toLowerCase().includes(search.toLowerCase()) ||
    t.idReadable?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold">🤖 MinionTaskCrew</span>
          </div>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/history" className="text-muted-foreground hover:text-foreground transition-colors">
              History
            </Link>
            <Link href="/settings" className="text-muted-foreground hover:text-foreground transition-colors">
              Settings
            </Link>
            <button
              onClick={handleSignOut}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign out
            </button>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Title + refresh */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Tasks</h2>
            {userEmail && <p className="text-muted-foreground text-sm">{userEmail}</p>}
          </div>
          <button
            onClick={loadTasks}
            disabled={loading}
            className="rounded-md border border-input px-3 py-1.5 text-sm hover:bg-accent transition-colors disabled:opacity-50"
          >
            {loading ? "Loading…" : "↻ Refresh"}
          </button>
        </div>

        {/* Search */}
        <input
          type="search"
          placeholder="Search tasks by title or ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />

        {/* Error */}
        {error && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
            <strong>Error:</strong> {error}
            {error.includes("Settings") && (
              <Link href="/settings" className="ml-2 underline">Configure settings →</Link>
            )}
          </div>
        )}

        {/* Task list */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <div className="text-4xl mb-3">📭</div>
            <p className="font-medium">No tasks found</p>
            <p className="text-sm mt-1">
              {tasks.length === 0
                ? "Configure your YouTrack settings to load tasks."
                : "Try a different search term."}
            </p>
            {tasks.length === 0 && (
              <Link href="/settings" className="mt-3 inline-block text-sm underline underline-offset-4">
                Go to Settings →
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((task) => {
              const status = getTaskStatus(task);
              const tags = getTaskTags(task);
              return (
                <Link
                  key={task.id}
                  href={`/tasks/${encodeURIComponent(task.idReadable || task.id)}`}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/50 hover:bg-accent/30 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-muted-foreground shrink-0">
                          {task.idReadable || task.id}
                        </span>
                        <StatusBadge status={status} />
                      </div>
                      <p className="font-medium text-sm leading-snug line-clamp-2">{task.summary}</p>
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {tags.map((tag) => (
                            <span key={tag} className="text-xs bg-muted rounded px-1.5 py-0.5 text-muted-foreground">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="text-muted-foreground text-lg shrink-0">→</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

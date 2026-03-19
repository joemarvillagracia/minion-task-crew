"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { YouTrackTask } from "@/lib/types";
import { getTaskStatus, getTaskTags } from "@/lib/youtrack/youtrackService";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getCachedUser, setCachedUser, clearCachedUser } from "@/lib/auth/authCache";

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
  const [ytUsername, setYtUsername] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState(true); // default: show only my tasks
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Try cache first — avoids a Supabase round-trip on every page load
    const cached = getCachedUser();
    if (cached) {
      setUserEmail(cached.email);
    } else {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          setCachedUser(data.user);
          setUserEmail(data.user.email ?? "");
        }
      });
    }

    loadTasks();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadTasks(withAssigneeFilter = assigneeFilter) {
    setLoading(true);
    setError("");
    try {
      const url = withAssigneeFilter ? "/api/tasks?assignee=me" : "/api/tasks";
      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to load tasks");
      }
      const data = await res.json();
      setTasks(data.tasks ?? data);
      if (data.youtrack_username) setYtUsername(data.youtrack_username);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  function getAssignee(task: YouTrackTask): string {
    const field = task.customFields?.find((f) => f.name === "Assignee");
    if (!field || !field.value) return "";
    const val = field.value;
    if (typeof val === "string") return val;
    if (typeof val === "object") return (val as { name?: string }).name ?? "";
    return "";
  }

  async function handleSignOut() {
    clearCachedUser();
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  // Assignee filtering is done server-side via "for: me" query
  // Temporarily exclude tasks with "update" in the title
  const filtered = tasks.filter((t) => {
    const summary = t.summary.toLowerCase();
    return (
      summary.includes(search.toLowerCase()) ||
      t.idReadable?.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Pagination
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset to page 1 when search changes
  useEffect(() => { setPage(1); }, [search]);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold">🤖 MinionTaskCrew</span>
          </div>

          {/* Nav — single DOM structure, suppressHydrationWarning prevents mismatch */}
          <div className="flex items-center gap-2" suppressHydrationWarning>
            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-2 text-sm">
              <Link href="/history" className="text-muted-foreground hover:text-foreground transition-colors px-2 py-1">
                History
              </Link>
              <Link href="/settings" className="text-muted-foreground hover:text-foreground transition-colors px-2 py-1">
                Settings
              </Link>
              <button
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-foreground transition-colors px-2 py-1"
              >
                Sign out
              </button>
              <ThemeToggle />
            </nav>

            {/* Mobile nav — hamburger */}
            <div className="flex md:hidden items-center gap-2" ref={menuRef}>
              <ThemeToggle />
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="rounded-md p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                aria-label="Toggle menu"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>

              {/* Dropdown — only renders client-side after interaction */}
              {mounted && menuOpen && (
                <div className="absolute top-14 right-4 z-50 w-44 rounded-lg border border-border bg-card shadow-lg py-1">
                  <Link
                    href="/history"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    History
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    Settings
                  </Link>
                  <button
                    onClick={() => { setMenuOpen(false); handleSignOut(); }}
                    className="w-full text-left px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Title + refresh */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">Tasks</h2>
            {userEmail && (
              <p className="text-muted-foreground text-sm truncate max-w-[220px] sm:max-w-none">{userEmail}</p>
            )}
          </div>
          <button
            onClick={() => loadTasks()}
            disabled={loading}
            className="rounded-md border border-input px-3 py-1.5 text-sm hover:bg-accent transition-colors disabled:opacity-50"
          >
            {loading ? "Loading…" : "↻ Refresh"}
          </button>
        </div>

        {/* Filter bar — server renders plain input; client renders full YouTrack-style bar */}
        {!mounted ? (
          <input
            type="text"
            placeholder="Filter by title or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring"
          />
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-ring">
            {assigneeFilter && (
              <>
                {/* "Assigned to me" preset pill */}
                <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 text-primary px-2 py-0.5 text-xs font-medium shrink-0">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="opacity-60">
                    <circle cx="5" cy="3.5" r="2" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M1 9c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
                  Assigned to me
                  <button
                    onClick={() => { setAssigneeFilter(false); loadTasks(false); }}
                    className="ml-0.5 rounded hover:bg-primary/20 p-0.5 transition-colors"
                    aria-label="Remove assignee filter"
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M6 2L2 6M2 2l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                    </svg>
                  </button>
                </span>

                {/* Separator */}
                <span className="text-border select-none">|</span>

                {/* "Assignee | is | me" structured pill */}
                <span className="inline-flex items-center rounded border border-border overflow-hidden text-xs shrink-0">
                  <span className="px-2 py-0.5 bg-muted text-muted-foreground font-medium">Assignee</span>
                  <span className="px-1.5 py-0.5 text-muted-foreground">is</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary font-medium max-w-[120px]">
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="shrink-0">
                      <circle cx="5" cy="3.5" r="2" stroke="currentColor" strokeWidth="1.2"/>
                      <path d="M1 9c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                    <span className="truncate">
                      {ytUsername ? ytUsername.split("@")[0] : "me"}
                    </span>
                  </span>
                  <button
                    onClick={() => { setAssigneeFilter(false); loadTasks(false); }}
                    className="px-1.5 py-0.5 hover:bg-accent transition-colors text-muted-foreground"
                    aria-label="Remove assignee filter"
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M6 2L2 6M2 2l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                    </svg>
                  </button>
                </span>
              </>
            )}

            {/* Inline search input */}
            <input
              type="text"
              placeholder={assigneeFilter ? "Search for text or add a filter…" : "Filter by title or ID…"}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-[160px] bg-transparent text-sm placeholder:text-muted-foreground outline-none"
            />
          </div>
        )}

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
          <>
            {/* Task count */}
            <p className="text-xs text-muted-foreground">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} task{filtered.length !== 1 ? "s" : ""}
            </p>

            <div className="space-y-3">
              {paginated.map((task) => {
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

            {/* Pagination controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-md border border-input px-3 py-1.5 text-sm hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  ← Prev
                </button>

                {/* Mobile: show "Page X of Y" */}
                <span className="text-sm text-muted-foreground sm:hidden">
                  {page} / {totalPages}
                </span>

                {/* Desktop: show page number buttons */}
                <div className="hidden sm:flex items-center gap-1 flex-wrap justify-center">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-8 h-8 rounded-md text-sm transition-colors ${
                        p === page
                          ? "bg-primary text-primary-foreground font-medium"
                          : "hover:bg-accent text-muted-foreground"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="rounded-md border border-input px-3 py-1.5 text-sm hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

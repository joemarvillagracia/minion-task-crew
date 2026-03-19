"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import type { YouTrackTask, TaskAnalysis, KanbanStage } from "@/lib/types";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getTaskStatus, getTaskTags, getTaskComments } from "@/lib/youtrack/youtrackService";

const STAGE_COLORS: Record<KanbanStage, string> = {
  Backlog: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30",
  Todo: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  "In Progress": "bg-blue-500/20 text-blue-300 border-blue-500/30",
  Review: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  Done: "bg-green-500/20 text-green-300 border-green-500/30",
};

const TYPE_COLORS: Record<string, string> = {
  "Bug Fix": "bg-red-500/20 text-red-300 border-red-500/30",
  Feature: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  Refactor: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  Configuration: "bg-teal-500/20 text-teal-300 border-teal-500/30",
  DevOps: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  Research: "bg-pink-500/20 text-pink-300 border-pink-500/30",
};

const ENV_COLORS: Record<string, string> = {
  Dev: "bg-blue-500/20 text-blue-300",
  Staging: "bg-yellow-500/20 text-yellow-300",
  Production: "bg-red-500/20 text-red-300",
};

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">None</p>;
  return (
    <ul className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2 text-sm">
          <span className="text-muted-foreground shrink-0 mt-0.5">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function NumberedList({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">None</p>;
  return (
    <ol className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-sm">
          <span className="shrink-0 w-5 h-5 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-medium">
            {i + 1}
          </span>
          <span className="pt-0.5">{item}</span>
        </li>
      ))}
    </ol>
  );
}

export default function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [task, setTask] = useState<YouTrackTask | null>(null);
  const [analysis, setAnalysis] = useState<TaskAnalysis | null>(null);
  const [taskLoading, setTaskLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [taskError, setTaskError] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [youtrackUrl, setYoutrackUrl] = useState("");
  const [aiConfigured, setAiConfigured] = useState(true);

  // Load task data and settings on mount
  useEffect(() => {
    // Fetch settings to get YouTrack URL and check AI config
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => {
        if (s?.youtrack_url) setYoutrackUrl(s.youtrack_url);
        // AI is configured if api key exists or provider is ollama
        const hasAI = s?.ai_provider === "ollama" || !!s?.ai_api_key;
        setAiConfigured(hasAI);
      })
      .catch(() => {});

    // Fetch task directly from YouTrack via analyze endpoint (GET)
    loadTask();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function loadTask() {
    setTaskLoading(true);
    setTaskError("");
    try {
      // Use the tasks API to get all tasks, then find this one
      const res = await fetch("/api/tasks");
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to load task");
      }
      const data = await res.json();
      const tasks: YouTrackTask[] = data.tasks ?? data;
      const found = tasks.find((t) => t.idReadable === id || t.id === id);
      if (found) {
        setTask(found);
      } else {
        setTaskError(`Task ${id} not found`);
      }
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setTaskLoading(false);
    }
  }

  async function runAnalysis() {
    setAnalysisLoading(true);
    setAnalysisError("");
    try {
      const res = await fetch(`/api/analyze/${encodeURIComponent(id)}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      if (data.task) setTask(data.task);
      setAnalysis(data.analysis);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setAnalysisLoading(false);
    }
  }

  const status = task ? getTaskStatus(task) : "";
  const tags = task ? getTaskTags(task) : [];
  const comments = task?.comments ?? [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm transition-colors">
              ← Back
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm font-mono font-medium">{id}</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">

        {/* Task loading */}
        {taskLoading && (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            Loading task…
          </div>
        )}

        {/* Task load error */}
        {taskError && !taskLoading && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive space-y-2">
            <p><strong>Error:</strong> {taskError}</p>
            <button onClick={loadTask} className="text-xs underline underline-offset-4">Try again</button>
          </div>
        )}

        {/* ── Task Content ── */}
        {task && !taskLoading && (
          <>
            {/* Title + meta */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono text-muted-foreground">{task.idReadable || task.id}</span>
                {status && (
                  <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium bg-zinc-500/20 text-zinc-300 border-zinc-500/30">
                    {status}
                  </span>
                )}
                {youtrackUrl && (
                  <a
                    href={`${youtrackUrl}/issue/${task.idReadable || task.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary underline underline-offset-4 hover:text-primary/80"
                  >
                    Open in YouTrack ↗
                  </a>
                )}
              </div>
              <h1 className="text-xl font-bold leading-snug">{task.summary}</h1>

              {/* Tags */}
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span key={tag} className="text-xs bg-muted rounded px-2 py-0.5 text-muted-foreground">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Description */}
            {task.description && (
              <SectionCard title="Description">
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{task.description}</p>
              </SectionCard>
            )}

            {/* Comments */}
            {comments.length > 0 && (
              <SectionCard title={`Comments (${comments.length})`}>
                <div className="space-y-3">
                  {comments.map((c) => (
                    <div key={c.id} className="space-y-0.5">
                      <p className="text-xs font-medium text-muted-foreground">{c.author?.name ?? "Unknown"}</p>
                      <p className="text-sm leading-relaxed">{c.text}</p>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* AI Analysis section */}
            {!analysis && !analysisLoading && (
              <div className="rounded-lg border border-dashed border-border p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">AI Analysis</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {aiConfigured
                      ? "Run AI analysis to get task breakdown, step-by-step plan, and Kanban suggestions."
                      : "AI Provider not configured. Go to Settings → AI Provider to set up."}
                  </p>
                </div>
                {aiConfigured ? (
                  <button
                    onClick={runAnalysis}
                    className="shrink-0 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    🤖 Analyze with AI
                  </button>
                ) : (
                  <Link
                    href="/settings"
                    className="shrink-0 rounded-md border border-input px-4 py-2 text-sm hover:bg-accent transition-colors"
                  >
                    Go to Settings →
                  </Link>
                )}
              </div>
            )}

            {/* Analysis loading */}
            {analysisLoading && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  Analyzing task with AI…
                </div>
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-24 rounded-lg bg-muted animate-pulse" />
                ))}
              </div>
            )}

            {/* Analysis error */}
            {analysisError && !analysisLoading && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive space-y-2">
                <p><strong>Error:</strong> {analysisError}</p>
                <button onClick={runAnalysis} className="text-xs underline underline-offset-4">Try again</button>
              </div>
            )}

            {/* Analysis results */}
            {analysis && !analysisLoading && (
              <div className="space-y-4">
                {/* Top badges row */}
                <div className="flex flex-wrap gap-2 items-center">
                  <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${TYPE_COLORS[analysis.taskType] ?? "bg-muted text-muted-foreground"}`}>
                    {analysis.taskType}
                  </span>
                  <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${STAGE_COLORS[analysis.suggestedKanbanStage]}`}>
                    📍 {analysis.suggestedKanbanStage}
                  </span>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${ENV_COLORS[analysis.environmentMapping] ?? "bg-muted text-muted-foreground"}`}>
                    🌍 {analysis.environmentMapping}
                  </span>
                </div>

                <SectionCard title="Summary">
                  <p className="text-sm leading-relaxed">{analysis.summary}</p>
                </SectionCard>

                <SectionCard title="What Needs to Be Done">
                  <BulletList items={analysis.whatNeedsToBeDone} />
                </SectionCard>

                <SectionCard title="Step-by-Step Plan">
                  <NumberedList items={analysis.stepByStepPlan} />
                </SectionCard>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SectionCard title="Suggested Kanban Stage">
                    <div className="space-y-1">
                      <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-bold ${STAGE_COLORS[analysis.suggestedKanbanStage]}`}>
                        {analysis.suggestedKanbanStage}
                      </span>
                      <p className="text-xs text-muted-foreground">{analysis.kanbanStageReason}</p>
                    </div>
                  </SectionCard>

                  <SectionCard title="Environment">
                    <div className="space-y-1">
                      <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${ENV_COLORS[analysis.environmentMapping] ?? "bg-muted"}`}>
                        {analysis.environmentMapping}
                      </span>
                      <p className="text-xs text-muted-foreground">{analysis.environmentReason}</p>
                    </div>
                  </SectionCard>
                </div>

                <SectionCard title="Technical Notes">
                  <BulletList items={analysis.technicalNotes} />
                </SectionCard>

                <SectionCard title="Risks / Blockers">
                  <BulletList items={analysis.risksBlockers} />
                </SectionCard>

                <div className="rounded-lg border-2 border-primary/30 bg-primary/5 p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Kanban Automation Hint
                    </p>
                    <p className="text-sm text-muted-foreground">Move this card to:</p>
                  </div>
                  <span className={`inline-flex items-center rounded-full border px-4 py-2 text-sm font-bold ${STAGE_COLORS[analysis.kanbanAutomationHint]}`}>
                    {analysis.kanbanAutomationHint}
                  </span>
                </div>

                <div className="flex gap-3 flex-wrap pt-2">
                  <button
                    onClick={runAnalysis}
                    className="rounded-md border border-input px-4 py-2 text-sm hover:bg-accent transition-colors"
                  >
                    ↻ Re-analyze
                  </button>
                  <Link
                    href="/history"
                    className="rounded-md border border-input px-4 py-2 text-sm hover:bg-accent transition-colors"
                  >
                    View History
                  </Link>
                  {youtrackUrl && (
                    <a
                      href={`${youtrackUrl}/issue/${id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      Open in YouTrack ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AIProvider, UserSettingsInput } from "@/lib/types";
import { ThemeToggle } from "@/components/ThemeToggle";

const AI_MODELS: Record<AIProvider, string[]> = {
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"],
  anthropic: ["claude-3-5-sonnet-20241022", "claude-3-5-haiku-20241022", "claude-3-opus-20240229"],
  ollama: ["llama3", "llama3.1", "mistral", "codellama", "gemma2"],
};

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop — clicking it closes the modal */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-md rounded-xl border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Close"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Setting Card ─────────────────────────────────────────────────────────────
function SettingCard({
  icon,
  title,
  description,
  status,
  configured,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  status: string;
  configured: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex flex-col gap-4 rounded-xl border border-border bg-card p-6 text-left transition-all duration-200 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5 cursor-pointer w-full"
    >
      {/* Icon */}
      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
        {icon}
      </div>

      {/* Text */}
      <div className="space-y-1">
        <h3 className="font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>

      {/* Status badge */}
      <div className="mt-auto">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            configured
              ? "bg-green-500/10 text-green-400"
              : "bg-muted text-muted-foreground"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${configured ? "bg-green-400" : "bg-muted-foreground"}`} />
          {status}
        </span>
      </div>

      {/* Arrow hint */}
      <div className="absolute right-4 top-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const [form, setForm] = useState<UserSettingsInput>({
    youtrack_url: "",
    youtrack_token: "",
    youtrack_project_id: "",
    youtrack_username: "",
    ai_provider: "openai",
    ai_api_key: "",
    ai_model: "gpt-4o",
    ai_base_url: "",
  });
  const [loading, setLoading] = useState(true);
  const [savingYT, setSavingYT] = useState(false);
  const [savingAI, setSavingAI] = useState(false);
  const [testingYT, setTestingYT] = useState(false);
  const [ytTestMsg, setYtTestMsg] = useState("");
  const [ytSaveMsg, setYtSaveMsg] = useState("");
  const [aiSaveMsg, setAiSaveMsg] = useState("");
  const [ytError, setYtError] = useState("");
  const [aiError, setAiError] = useState("");

  const [openModal, setOpenModal] = useState<"youtrack" | "ai" | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data) {
          setForm((prev) => ({
            ...prev,
            youtrack_url: data.youtrack_url || "",
            youtrack_project_id: data.youtrack_project_id || "",
            youtrack_username: data.youtrack_username || "",
            ai_provider: data.ai_provider || "openai",
            ai_model: data.ai_model || "gpt-4o",
            ai_base_url: data.ai_base_url || "",
          }));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function update(field: keyof UserSettingsInput, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "ai_provider") {
      const models = AI_MODELS[value as AIProvider];
      setForm((prev) => ({ ...prev, [field]: value as AIProvider, ai_model: models[0] }));
    }
  }

  async function saveYouTrack(e: React.FormEvent) {
    e.preventDefault();
    setSavingYT(true);
    setYtError("");
    setYtSaveMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setYtSaveMsg("✓ Saved successfully");
      setTimeout(() => { setYtSaveMsg(""); setOpenModal(null); }, 1200);
    } catch (err) {
      setYtError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSavingYT(false);
    }
  }

  async function saveAI(e: React.FormEvent) {
    e.preventDefault();
    setSavingAI(true);
    setAiError("");
    setAiSaveMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setAiSaveMsg("✓ Saved successfully");
      setTimeout(() => { setAiSaveMsg(""); setOpenModal(null); }, 1200);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSavingAI(false);
    }
  }

  async function testYouTrack() {
    setTestingYT(true);
    setYtTestMsg("");
    try {
      const res = await fetch("/api/settings/test-youtrack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtrack_url: form.youtrack_url, youtrack_token: form.youtrack_token }),
      });
      const data = await res.json();
      setYtTestMsg(data.success ? "✓ Connected successfully" : `✗ ${data.error}`);
    } catch {
      setYtTestMsg("✗ Connection failed");
    } finally {
      setTestingYT(false);
    }
  }

  const ytConfigured = !!(form.youtrack_url && form.youtrack_project_id);
  const aiConfigured = !!(form.ai_api_key || form.ai_provider === "ollama");

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm transition-colors">
              ← Back
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm font-medium">Settings</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* Main */}
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Click or hover a card to configure</p>
        </div>

        {/* Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* YouTrack Card */}
          <SettingCard
            icon={
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
            title="YouTrack"
            description="Connect to your YouTrack instance to fetch and manage tasks."
            status={ytConfigured ? "Configured" : "Not configured"}
            configured={ytConfigured}
            onClick={() => setOpenModal("youtrack")}
          />

          {/* AI Provider Card */}
          <SettingCard
            icon={
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M12 2a2 2 0 012 2v2a2 2 0 01-2 2 2 2 0 01-2-2V4a2 2 0 012-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M12 16a2 2 0 012 2v2a2 2 0 01-2 2 2 2 0 01-2-2v-2a2 2 0 012-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M4.93 4.93a2 2 0 012.83 0l1.41 1.41a2 2 0 010 2.83 2 2 0 01-2.83 0L4.93 7.76a2 2 0 010-2.83z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M14.83 14.83a2 2 0 012.83 0l1.41 1.41a2 2 0 010 2.83 2 2 0 01-2.83 0l-1.41-1.41a2 2 0 010-2.83z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M2 12a2 2 0 012-2h2a2 2 0 012 2 2 2 0 01-2 2H4a2 2 0 01-2-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M16 12a2 2 0 012-2h2a2 2 0 012 2 2 2 0 01-2 2h-2a2 2 0 01-2-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            }
            title="AI Provider"
            description="Configure the AI engine used for task analysis and suggestions."
            status={aiConfigured ? `${form.ai_provider} / ${form.ai_model}` : "Not configured"}
            configured={aiConfigured}
            onClick={() => setOpenModal("ai")}
          />
        </div>
      </main>

      {/* ── YouTrack Modal ── */}
      <Modal
        open={openModal === "youtrack"}
        onClose={() => { setOpenModal(null); setYtTestMsg(""); setYtError(""); setYtSaveMsg(""); }}
        title="YouTrack Settings"
      >
        <form onSubmit={saveYouTrack} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Instance URL</label>
            <input
              type="url"
              required
              value={form.youtrack_url}
              onChange={(e) => update("youtrack_url", e.target.value)}
              placeholder="https://yourteam.youtrack.cloud"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Permanent Token</label>
            <input
              type="password"
              required
              value={form.youtrack_token}
              onChange={(e) => update("youtrack_token", e.target.value)}
              placeholder="perm:••••••••••••••••"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="text-xs text-muted-foreground">
              Generate at: YouTrack → Profile → Account Security → Tokens
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">YouTrack Username</label>
            <input
              type="text"
              value={form.youtrack_username}
              onChange={(e) => update("youtrack_username", e.target.value)}
              placeholder="e.g. joemar.villagracia"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="text-xs text-muted-foreground">
              Your YouTrack login name — used to filter tasks assigned to you
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Project ID</label>
            <input
              type="text"
              required
              value={form.youtrack_project_id}
              onChange={(e) => update("youtrack_project_id", e.target.value)}
              placeholder="MY-PROJECT"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Test connection */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={testYouTrack}
              disabled={testingYT || !form.youtrack_url || !form.youtrack_token}
              className="rounded-md border border-input px-3 py-1.5 text-sm hover:bg-accent transition-colors disabled:opacity-50"
            >
              {testingYT ? "Testing…" : "Test Connection"}
            </button>
            {ytTestMsg && (
              <span className={`text-sm ${ytTestMsg.startsWith("✓") ? "text-green-400" : "text-destructive"}`}>
                {ytTestMsg}
              </span>
            )}
          </div>

          {ytError && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{ytError}</p>
          )}
          {ytSaveMsg && (
            <p className="text-sm text-green-400 bg-green-500/10 rounded-md px-3 py-2">{ytSaveMsg}</p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={savingYT}
              className="flex-1 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {savingYT ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setOpenModal(null)}
              className="rounded-md border border-input px-4 py-2 text-sm hover:bg-accent transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {/* ── AI Provider Modal ── */}
      <Modal
        open={openModal === "ai"}
        onClose={() => { setOpenModal(null); setAiError(""); setAiSaveMsg(""); }}
        title="AI Provider Settings"
      >
        <form onSubmit={saveAI} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Provider</label>
            <select
              value={form.ai_provider}
              onChange={(e) => update("ai_provider", e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic (Claude)</option>
              <option value="ollama">Ollama (Local)</option>
            </select>
          </div>

          {form.ai_provider !== "ollama" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">API Key</label>
              <input
                type="password"
                required={(form.ai_provider as string) !== "ollama"}
                value={form.ai_api_key}
                onChange={(e) => update("ai_api_key", e.target.value)}
                placeholder={form.ai_provider === "openai" ? "sk-••••••••" : "sk-ant-••••••••"}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">Model</label>
            <select
              value={form.ai_model}
              onChange={(e) => update("ai_model", e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {AI_MODELS[form.ai_provider].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {form.ai_provider === "ollama" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Ollama Base URL</label>
              <input
                type="url"
                value={form.ai_base_url}
                onChange={(e) => update("ai_base_url", e.target.value)}
                placeholder="http://localhost:11434"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          )}

          {aiError && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{aiError}</p>
          )}
          {aiSaveMsg && (
            <p className="text-sm text-green-400 bg-green-500/10 rounded-md px-3 py-2">{aiSaveMsg}</p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={savingAI}
              className="flex-1 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {savingAI ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setOpenModal(null)}
              className="rounded-md border border-input px-4 py-2 text-sm hover:bg-accent transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

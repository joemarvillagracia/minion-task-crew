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

export default function SettingsPage() {
  const [form, setForm] = useState<UserSettingsInput>({
    youtrack_url: "",
    youtrack_token: "",
    youtrack_project_id: "",
    ai_provider: "openai",
    ai_api_key: "",
    ai_model: "gpt-4o",
    ai_base_url: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingYT, setTestingYT] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [ytTestMsg, setYtTestMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data) {
          setForm((prev) => ({
            ...prev,
            youtrack_url: data.youtrack_url || "",
            youtrack_project_id: data.youtrack_project_id || "",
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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaveMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setSaveMsg("✓ Settings saved successfully");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSaving(false);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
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

      <main className="max-w-2xl mx-auto px-4 py-6">
        <form onSubmit={handleSave} className="space-y-8">

          {/* YouTrack Section */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">YouTrack</h2>
              <p className="text-sm text-muted-foreground">Connect to your YouTrack instance</p>
            </div>

            <div className="space-y-4 rounded-lg border border-border bg-card p-4">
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
            </div>
          </section>

          {/* AI Provider Section */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">AI Provider</h2>
              <p className="text-sm text-muted-foreground">Configure the AI engine for task analysis</p>
            </div>

            <div className="space-y-4 rounded-lg border border-border bg-card p-4">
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

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {form.ai_provider === "ollama" ? "Model" : "API Key"}
                </label>
                {(form.ai_provider as string) !== "ollama" && (
                  <input
                    type="password"
                    required={(form.ai_provider as string) !== "ollama"}
                    value={form.ai_api_key}
                    onChange={(e) => update("ai_api_key", e.target.value)}
                    placeholder={form.ai_provider === "openai" ? "sk-••••••••" : "sk-ant-••••••••"}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                )}
              </div>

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
            </div>
          </section>

          {/* Save */}
          {error && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{error}</p>
          )}
          {saveMsg && (
            <p className="text-sm text-green-400 bg-green-500/10 rounded-md px-3 py-2">{saveMsg}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving…" : "Save Settings"}
          </button>
        </form>
      </main>
    </div>
  );
}

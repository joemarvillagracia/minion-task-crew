import type { AIAdapter, AIAdapterConfig } from "./AIAdapter";

export class OllamaAdapter implements AIAdapter {
  private baseUrl: string;
  private model: string;

  constructor(config: AIAdapterConfig) {
    this.baseUrl = config.baseUrl || "http://localhost:11434";
    this.model = config.model || "llama3";
  }

  async analyze(prompt: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        stream: false,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Ollama API error ${res.status}: ${text}`);
    }

    const data = await res.json();
    return data?.message?.content ?? "";
  }
}

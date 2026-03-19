import Anthropic from "@anthropic-ai/sdk";
import type { AIAdapter, AIAdapterConfig } from "./AIAdapter";

export class AnthropicAdapter implements AIAdapter {
  private client: Anthropic;
  private model: string;

  constructor(config: AIAdapterConfig) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.baseUrl || undefined,
    });
    this.model = config.model || "claude-3-5-sonnet-20241022";
  }

  async analyze(prompt: string): Promise<string> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });
    const block = response.content[0];
    if (block.type === "text") return block.text;
    return "";
  }
}

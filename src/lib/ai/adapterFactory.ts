import type { AIProvider } from "@/lib/types";
import type { AIAdapter, AIAdapterConfig } from "./AIAdapter";
import { OpenAIAdapter } from "./OpenAIAdapter";
import { AnthropicAdapter } from "./AnthropicAdapter";
import { OllamaAdapter } from "./OllamaAdapter";

export function createAIAdapter(
  provider: AIProvider,
  config: AIAdapterConfig
): AIAdapter {
  switch (provider) {
    case "openai":
      return new OpenAIAdapter(config);
    case "anthropic":
      return new AnthropicAdapter(config);
    case "ollama":
      return new OllamaAdapter(config);
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}

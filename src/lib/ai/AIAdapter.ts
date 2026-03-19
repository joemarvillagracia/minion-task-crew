export interface AIAdapterConfig {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface AIAdapter {
  analyze(prompt: string): Promise<string>;
}

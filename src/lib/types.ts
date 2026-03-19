// ─── YouTrack Types ───────────────────────────────────────────────────────────

export interface YouTrackTag {
  id: string;
  name: string;
}

export interface YouTrackComment {
  id: string;
  text: string;
  author?: { name: string };
  created?: number;
}

export interface YouTrackCustomField {
  name: string;
  value: { name?: string; text?: string } | string | null;
}

export interface YouTrackTask {
  id: string;
  idReadable: string;
  summary: string;
  description?: string;
  tags?: YouTrackTag[];
  comments?: YouTrackComment[];
  customFields?: YouTrackCustomField[];
  created?: number;
  updated?: number;
}

// ─── AI / Analysis Types ──────────────────────────────────────────────────────

export type AIProvider = "openai" | "anthropic" | "ollama";

export type TaskType =
  | "Bug Fix"
  | "Feature"
  | "Refactor"
  | "Configuration"
  | "DevOps"
  | "Research";

export type KanbanStage = "Backlog" | "Todo" | "In Progress" | "Review" | "Done";

export type EnvironmentMapping = "Dev" | "Staging" | "Production";

export interface TaskAnalysis {
  summary: string;
  taskType: TaskType;
  whatNeedsToBeDone: string[];
  stepByStepPlan: string[];
  suggestedKanbanStage: KanbanStage;
  kanbanStageReason: string;
  environmentMapping: EnvironmentMapping;
  environmentReason: string;
  technicalNotes: string[];
  risksBlockers: string[];
  kanbanAutomationHint: KanbanStage;
}

// ─── User Settings Types ──────────────────────────────────────────────────────

export interface UserSettings {
  id: string;
  youtrack_url: string;
  youtrack_token: string;
  youtrack_project_id: string;
  youtrack_username: string;
  ai_provider: AIProvider;
  ai_api_key: string;
  ai_model: string;
  ai_base_url?: string;
  created_at: string;
  updated_at: string;
}

export interface UserSettingsInput {
  youtrack_url: string;
  youtrack_token: string;
  youtrack_project_id: string;
  youtrack_username: string;
  ai_provider: AIProvider;
  ai_api_key: string;
  ai_model: string;
  ai_base_url?: string;
}

// ─── Analysis History Types ───────────────────────────────────────────────────

export interface AnalysisHistoryEntry {
  id: string;
  user_id: string;
  youtrack_task_id: string;
  task_title: string;
  task_status: string;
  analysis: TaskAnalysis;
  suggested_stage: KanbanStage;
  created_at: string;
}

import type { YouTrackTask, TaskAnalysis, KanbanStage, TaskType, EnvironmentMapping } from "@/lib/types";
import { getTaskStatus, getTaskTags, getTaskComments } from "@/lib/youtrack/youtrackService";

export function buildMinionPrompt(task: YouTrackTask): string {
  const status = getTaskStatus(task);
  const tags = getTaskTags(task).join(", ") || "None";
  const comments = getTaskComments(task);

  return `You are part of "MinionTaskCrew", an AI system that acts like a crew of intelligent assistants helping developers complete tasks efficiently.

Your role:
- Analyze a YouTrack task
- Explain it clearly
- Break it into actionable steps
- Help move it through a Kanban workflow
- Think like a senior developer, but communicate simply

Context:
- Tasks come from YouTrack
- Users are developers who need fast, clear guidance
- The system uses a Kanban board with columns:
  Backlog → Todo → In Progress → Review → Done

Input:
Title: ${task.summary}
Description: ${task.description || "No description provided."}
Tags: ${tags}
Comments: ${comments}
Current Status: ${status}

Output format (STRICT — follow exactly as valid JSON, no markdown code blocks):

{
  "summary": "2-3 sentence clear explanation",
  "taskType": "Bug Fix | Feature | Refactor | Configuration | DevOps | Research",
  "whatNeedsToBeDone": ["bullet 1", "bullet 2"],
  "stepByStepPlan": ["step 1", "step 2"],
  "suggestedKanbanStage": "Backlog | Todo | In Progress | Review | Done",
  "kanbanStageReason": "short reason",
  "environmentMapping": "Dev | Staging | Production",
  "environmentReason": "short reason",
  "technicalNotes": ["note 1", "note 2"],
  "risksBlockers": ["risk 1", "risk 2"],
  "kanbanAutomationHint": "Backlog | Todo | In Progress | Review | Done"
}

Rules:
- Return ONLY valid JSON, no extra text, no markdown
- Be concise but actionable
- If unclear, infer intent and state assumptions in technicalNotes
- Optimize for developer productivity`;
}

export function parseAnalysisResponse(raw: string): TaskAnalysis {
  // Strip markdown code fences if present
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const parsed = JSON.parse(cleaned);

  const validTaskTypes: TaskType[] = ["Bug Fix", "Feature", "Refactor", "Configuration", "DevOps", "Research"];
  const validStages: KanbanStage[] = ["Backlog", "Todo", "In Progress", "Review", "Done"];
  const validEnvs: EnvironmentMapping[] = ["Dev", "Staging", "Production"];

  return {
    summary: String(parsed.summary || ""),
    taskType: validTaskTypes.includes(parsed.taskType) ? parsed.taskType : "Feature",
    whatNeedsToBeDone: Array.isArray(parsed.whatNeedsToBeDone) ? parsed.whatNeedsToBeDone : [],
    stepByStepPlan: Array.isArray(parsed.stepByStepPlan) ? parsed.stepByStepPlan : [],
    suggestedKanbanStage: validStages.includes(parsed.suggestedKanbanStage) ? parsed.suggestedKanbanStage : "Backlog",
    kanbanStageReason: String(parsed.kanbanStageReason || ""),
    environmentMapping: validEnvs.includes(parsed.environmentMapping) ? parsed.environmentMapping : "Dev",
    environmentReason: String(parsed.environmentReason || ""),
    technicalNotes: Array.isArray(parsed.technicalNotes) ? parsed.technicalNotes : [],
    risksBlockers: Array.isArray(parsed.risksBlockers) ? parsed.risksBlockers : [],
    kanbanAutomationHint: validStages.includes(parsed.kanbanAutomationHint) ? parsed.kanbanAutomationHint : "Backlog",
  };
}

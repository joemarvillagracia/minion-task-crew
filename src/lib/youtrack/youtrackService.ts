import type { YouTrackTask } from "@/lib/types";

const YOUTRACK_FIELDS =
  "id,idReadable,summary,description,tags(id,name),comments(id,text,author(name),created),customFields(name,value(name,text)),created,updated";

export async function fetchTasks(
  baseUrl: string,
  token: string,
  projectId: string,
  query?: string
): Promise<YouTrackTask[]> {
  const params = new URLSearchParams({
    fields: YOUTRACK_FIELDS,
    query: query || `project: ${projectId}`,
    $top: "50",
  });

  const res = await fetch(`${baseUrl}/api/issues?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`YouTrack API error ${res.status}: ${text}`);
  }

  return res.json();
}

export async function fetchTask(
  baseUrl: string,
  token: string,
  taskId: string
): Promise<YouTrackTask> {
  const params = new URLSearchParams({ fields: YOUTRACK_FIELDS });

  const res = await fetch(
    `${baseUrl}/api/issues/${taskId}?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`YouTrack API error ${res.status}: ${text}`);
  }

  return res.json();
}

export function getTaskStatus(task: YouTrackTask): string {
  const stateField = task.customFields?.find(
    (f) => f.name === "State" || f.name === "Status"
  );
  if (!stateField) return "Unknown";
  const val = stateField.value;
  if (typeof val === "string") return val;
  if (val && typeof val === "object") return val.name || val.text || "Unknown";
  return "Unknown";
}

export function getTaskTags(task: YouTrackTask): string[] {
  return task.tags?.map((t) => t.name) ?? [];
}

export function getTaskComments(task: YouTrackTask): string {
  if (!task.comments?.length) return "No comments.";
  return task.comments
    .map((c) => `[${c.author?.name ?? "Unknown"}]: ${c.text}`)
    .join("\n");
}

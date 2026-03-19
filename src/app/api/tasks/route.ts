import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchTasks } from "@/lib/youtrack/youtrackService";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: settings, error: settingsError } = await supabase
      .from("user_settings")
      .select("youtrack_url, youtrack_token, youtrack_project_id, youtrack_username")
      .eq("id", user.id)
      .single();

    if (settingsError || !settings) {
      return NextResponse.json(
        { error: "YouTrack settings not configured. Please visit Settings." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const customQuery = searchParams.get("query");
    const assigneeMe = searchParams.get("assignee") === "me";

    // Use YouTrack's built-in "for: me" which resolves to the token owner
    const query = customQuery
      ?? (assigneeMe
        ? `project: ${settings.youtrack_project_id} for: me`
        : `project: ${settings.youtrack_project_id}`);

    const tasks = await fetchTasks(
      settings.youtrack_url,
      settings.youtrack_token,
      settings.youtrack_project_id,
      query
    );

    return NextResponse.json({
      tasks,
      youtrack_username: settings.youtrack_username || "",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[/api/tasks]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

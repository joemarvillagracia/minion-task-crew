import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchTasks } from "@/lib/youtrack/youtrackService";
import type { AIProvider } from "@/lib/types";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: settings, error: settingsError } = await supabase
      .from("user_settings")
      .select("youtrack_url, youtrack_token, youtrack_project_id")
      .eq("id", user.id)
      .single();

    if (settingsError || !settings) {
      return NextResponse.json(
        { error: "YouTrack settings not configured. Please visit Settings." },
        { status: 400 }
      );
    }

    const tasks = await fetchTasks(
      settings.youtrack_url,
      settings.youtrack_token,
      settings.youtrack_project_id
    );

    return NextResponse.json(tasks);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

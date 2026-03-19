import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchTask } from "@/lib/youtrack/youtrackService";
import { buildMinionPrompt, parseAnalysisResponse } from "@/lib/prompt/promptBuilder";
import { createAIAdapter } from "@/lib/ai/adapterFactory";
import type { AIProvider } from "@/lib/types";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: settings, error: settingsError } = await supabase
      .from("user_settings")
      .select("youtrack_url, youtrack_token, ai_provider, ai_api_key, ai_model, ai_base_url")
      .eq("id", user.id)
      .single();

    if (settingsError || !settings) {
      return NextResponse.json(
        { error: "Settings not configured. Please visit Settings." },
        { status: 400 }
      );
    }

    // Fetch full task from YouTrack
    const task = await fetchTask(settings.youtrack_url, settings.youtrack_token, id);

    // Build prompt and call AI
    const prompt = buildMinionPrompt(task);
    const adapter = createAIAdapter(settings.ai_provider as AIProvider, {
      apiKey: settings.ai_api_key,
      model: settings.ai_model,
      baseUrl: settings.ai_base_url || undefined,
    });

    const rawResponse = await adapter.analyze(prompt);
    const analysis = parseAnalysisResponse(rawResponse);

    // Save to history
    await supabase.from("analysis_history").insert({
      user_id: user.id,
      youtrack_task_id: task.idReadable || task.id,
      task_title: task.summary,
      task_status: analysis.suggestedKanbanStage,
      analysis,
      suggested_stage: analysis.kanbanAutomationHint,
    });

    return NextResponse.json({ task, analysis });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

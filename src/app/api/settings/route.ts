import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { UserSettingsInput } from "@/lib/types";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("user_settings")
      .select("id, youtrack_url, youtrack_project_id, youtrack_username, ai_provider, ai_model, ai_base_url, updated_at")
      .eq("id", user.id)
      .single();

    if (error && error.code !== "PGRST116") throw error;

    return NextResponse.json(data ?? null);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: UserSettingsInput = await req.json();

    const { error } = await supabase.from("user_settings").upsert(
      {
        id: user.id,
        youtrack_url: body.youtrack_url,
        youtrack_token: body.youtrack_token,
        youtrack_project_id: body.youtrack_project_id,
        youtrack_username: body.youtrack_username || "",
        ai_provider: body.ai_provider,
        ai_api_key: body.ai_api_key,
        ai_model: body.ai_model,
        ai_base_url: body.ai_base_url || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { youtrack_url, youtrack_token } = await req.json();

    const res = await fetch(`${youtrack_url}/api/admin/projects?fields=id,name&$top=1`, {
      headers: {
        Authorization: `Bearer ${youtrack_token}`,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: `YouTrack returned ${res.status}` },
        { status: 200 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ success: false, error: message }, { status: 200 });
  }
}

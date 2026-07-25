import { NextResponse } from "next/server";
import { createServiceRoleClient, createUserScopedServerClient } from "../../../lib/supabase/server";
import { verifyTurnstile } from "../../../lib/turnstile";

type RequestBody = {
  action?: "create" | "join";
  displayName?: string;
  roomCode?: string;
  layout?: string;
  puzzleSize?: number;
  turnstileToken?: string;
};

function bearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
}

export async function POST(request: Request) {
  try {
    const accessToken = bearerToken(request);
    if (!accessToken) return NextResponse.json({ error: "Anonymous session required." }, { status: 401 });
    const body = await request.json() as RequestBody;
    if (body.action !== "create" && body.action !== "join") return NextResponse.json({ error: "Choose whether to create or join a room." }, { status: 400 });
    const verified = await verifyTurnstile(body.turnstileToken, request.headers.get("x-forwarded-for")?.split(",")[0]?.trim());
    if (!verified) return NextResponse.json({ error: "Please complete the anti-abuse check and try again." }, { status: 403 });
    const userClient = createUserScopedServerClient(accessToken);
    const userResult = await userClient.auth.getUser(accessToken);
    if (userResult.error || !userResult.data.user) return NextResponse.json({ error: "Anonymous session required." }, { status: 401 });
    const supabase = createServiceRoleClient();
    const displayName = body.displayName?.trim().slice(0, 32);
    if (!displayName) return NextResponse.json({ error: "Enter a display name." }, { status: 400 });

    const result = body.action === "create"
      ? await supabase.rpc("create_together_room", {
          requested_layout: body.layout,
          requested_puzzle_size: body.puzzleSize,
          requested_display_name: displayName,
          requested_user_id: userResult.data.user.id,
        })
      : await supabase.rpc("join_together_room", {
          requested_code: body.roomCode?.trim().toUpperCase(),
          requested_display_name: displayName,
          requested_user_id: userResult.data.user.id,
        });
    if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
    return NextResponse.json(result.data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Together is not configured yet.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

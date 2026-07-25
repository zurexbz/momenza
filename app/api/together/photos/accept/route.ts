import { NextResponse } from "next/server";
import { readImageDimensions } from "../../../../lib/imageDimensions";
import { createServiceRoleClient, createUserScopedServerClient } from "../../../../lib/supabase/server";
import { validateAcceptedPhoto } from "../../../../lib/together/photo";

function bearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
}

export async function POST(request: Request) {
  try {
    const accessToken = bearerToken(request);
    if (!accessToken) return NextResponse.json({ error: "Anonymous session required." }, { status: 401 });
    const body = await request.json() as { slotId?: string; storagePath?: string };
    if (!body.slotId || !body.storagePath) return NextResponse.json({ error: "Photo slot and path are required." }, { status: 400 });
    const supabase = createUserScopedServerClient(accessToken);
    const userResult = await supabase.auth.getUser(accessToken);
    if (userResult.error || !userResult.data.user) return NextResponse.json({ error: "Anonymous session required." }, { status: 401 });
    const download = await supabase.storage.from("room-photos").download(body.storagePath);
    if (download.error || !download.data) return NextResponse.json({ error: download.error?.message || "The private photo could not be validated." }, { status: 400 });
    const dimensions = readImageDimensions(await download.data.arrayBuffer());
    if (!dimensions) return NextResponse.json({ error: "The uploaded file is not a supported image." }, { status: 400 });
    const validationError = validateAcceptedPhoto(download.data.type, download.data.size, dimensions.width, dimensions.height);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
    const accepted = await createServiceRoleClient().rpc("accept_together_photo", {
      requested_slot_id: body.slotId,
      requested_storage_path: body.storagePath,
      requested_user_id: userResult.data.user.id,
    });
    if (accepted.error) return NextResponse.json({ error: accepted.error.message }, { status: 400 });
    return NextResponse.json(accepted.data);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Photo acceptance failed." }, { status: 500 });
  }
}

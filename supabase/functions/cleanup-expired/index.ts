import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const headers = { "content-type": "application/json" };

Deno.serve(async (request) => {
  const cleanupSecret = Deno.env.get("CLEANUP_SECRET");
  if (!cleanupSecret || request.headers.get("x-momenza-cleanup-secret") !== cleanupSecret) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceRoleKey) return new Response(JSON.stringify({ error: "Missing server configuration" }), { status: 500, headers });
  const supabase = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  const cleanup = await supabase.rpc("cleanup_expired_rooms");
  if (cleanup.error) return new Response(JSON.stringify({ error: cleanup.error.message }), { status: 500, headers });

  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  let deletedAnonymousUsers = 0;
  for (let page = 1; page <= 20; page += 1) {
    const result = await supabase.auth.admin.listUsers({ page, perPage: 100 });
    if (result.error) return new Response(JSON.stringify({ error: result.error.message }), { status: 500, headers });
    for (const user of result.data.users) {
      if (user.is_anonymous && new Date(user.created_at).getTime() <= cutoff) {
        const membership = await supabase.from("participants").select("id").eq("user_id", user.id).limit(1);
        if (!membership.error && membership.data.length === 0) {
          const removed = await supabase.auth.admin.deleteUser(user.id);
          if (!removed.error) deletedAnonymousUsers += 1;
        }
      }
    }
    if (result.data.users.length < 100) break;
  }

  return new Response(JSON.stringify({ expiredRooms: cleanup.data, deletedAnonymousUsers }), { status: 200, headers });
});

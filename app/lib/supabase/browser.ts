"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

export function hasSupabaseBrowserConfig(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Momenza Together is waiting for its Supabase project configuration.");
  browserClient = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return browserClient;
}

export async function ensureAnonymousSession(captchaToken?: string) {
  const client = getSupabaseBrowserClient();
  const existing = await client.auth.getSession();
  if (existing.data.session) return existing.data.session;
  const result = await client.auth.signInAnonymously({ options: captchaToken ? { captchaToken } : undefined });
  if (result.error || !result.data.session) throw result.error ?? new Error("Anonymous sign-in could not be completed.");
  return result.data.session;
}

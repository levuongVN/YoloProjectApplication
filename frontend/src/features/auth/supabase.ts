import { env } from "../../config/env";

const config = env.supabase;
export const authConfigured = !!config;

let client: ReturnType<typeof connect> | undefined;

async function connect(url: string, publishableKey: string) {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(url, publishableKey, {
    auth: { flowType: "pkce", detectSessionInUrl: false, persistSession: true, autoRefreshToken: true },
  });
}

export function authClient() {
  if (!config) throw new Error("Chưa cấu hình xác thực tài khoản.");
  return client ??= connect(config.url, config.publishableKey);
}

export async function signOutAccount() {
  const client = await authClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw error;
}

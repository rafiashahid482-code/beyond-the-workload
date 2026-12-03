/** Server-side environment access. Never import into client components. */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  hashSalt: process.env.RESPONSE_HASH_SALT ?? "",
  dailyLimit: Number(process.env.SUBMISSION_DAILY_LIMIT ?? 20),
};
export const dbConfigured = () => Boolean(env.supabaseUrl && env.serviceRoleKey);

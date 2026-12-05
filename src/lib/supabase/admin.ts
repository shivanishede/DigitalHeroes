import { createClient } from '@supabase/supabase-js';

/**
 * Privileged Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Use ONLY in server-side routes/actions after verifying admin/owner permissions.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

import { createClient } from '@/lib/supabase/server';

export type UserRole = 'visitor' | 'customer' | 'admin';

export interface AuthContext {
  userId: string | null;
  email: string | null;
  role: UserRole;
}

/**
 * Resolves the current user's role on the server.
 * Visitors return role = 'visitor'.
 */
export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { userId: null, email: null, role: 'visitor' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  return {
    userId: user.id,
    email: user.email ?? null,
    role: (profile?.role as UserRole) ?? 'customer',
  };
}

export async function requireRole(allowed: UserRole[]): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!allowed.includes(ctx.role)) {
    throw new Error(`Unauthorized: requires ${allowed.join(' or ')}`);
  }
  return ctx;
}

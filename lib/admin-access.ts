import type { SupabaseClient } from '@supabase/supabase-js';

const ADMIN_ROLES = [
  'super_admin',
  'admin',
  'product_manager',
  'order_manager',
  'accountant',
  'content_manager',
  'customer_support',
];

export async function hasDashboardAccess(
  db: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data, error } = await db
    .from('user_roles')
    .select('roles(name)')
    .eq('user_id', userId);

  return (
    !error &&
    (data || []).some(({ roles }) => {
      const role = Array.isArray(roles) ? roles[0] : roles;
      return ADMIN_ROLES.includes((role as { name: string } | null)?.name || '');
    })
  );
}

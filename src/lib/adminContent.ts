import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
export const ADMIN_TABLES = ['projects', 'collections', 'community_posts', 'comments', 'chat_messages'] as const;
export type AdminTable = typeof ADMIN_TABLES[number];
export type AdminRow = { id: string; name?: string; title?: string; body?: string; description?: string; javascript?: string; section?: string; channel?: string };
export async function requireAdmin() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error('Admin access required.');
  const role = await supabase.rpc('has_role', { _user_id: data.user.id, _role: 'admin' });
  if (role.error || !role.data) throw new Error('Admin access required.');
}
export async function listAdminContent(table: AdminTable, page: number) {
  z.enum(ADMIN_TABLES).parse(table);
  await requireAdmin();
  const { data, error, count } = await supabase.from(table).select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('id').range(page * 20, page * 20 + 19);
  if (error) throw error;
  return { rows: (data ?? []) as AdminRow[], count: count ?? 0 };
}
export async function deleteAdminContent(table: AdminTable, id: string) {
  z.enum(ADMIN_TABLES).parse(table); z.string().uuid().parse(id);
  await requireAdmin();
  const { data, error } = await supabase.from(table).delete().eq('id', id).select('id').single();
  if (error) throw error;
  if (!data) throw new Error('The content was not deleted.');
}
export async function editAdminContent(table: AdminTable, id: string, patch: Record<string, string>) {
  z.enum(ADMIN_TABLES).parse(table); z.string().uuid().parse(id);
  const schemas = {
    projects: z.object({ name: z.string().trim().min(1).max(200), description: z.string().max(10000) }),
    collections: z.object({ name: z.string().trim().min(1).max(200), description: z.string().max(10000) }),
    community_posts: z.object({ title: z.string().trim().min(1).max(120), body: z.string().max(10000), javascript: z.string().max(100000) }),
    comments: z.object({ body: z.string().trim().min(1).max(2000) }),
    chat_messages: z.object({ body: z.string().trim().min(1).max(2000) }),
  };
  const validated = schemas[table].strict().parse(patch);
  await requireAdmin();
  const { data, error } = await supabase.from(table).update(validated).eq('id', id).select('id').single();
  if (error) throw error;
  if (!data) throw new Error('The content was not saved.');
}

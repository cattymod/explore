import { beforeEach, expect, it, vi } from 'vitest';
const { getUser, rpc, from } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn(), from: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getUser }, rpc, from } }));
import { listAdminContent, editAdminContent, deleteAdminContent } from './adminContent';
beforeEach(() => vi.clearAllMocks());
it('rejects signed-out access before fetching admin content', async () => {
  getUser.mockResolvedValue({ data: { user: null }, error: null });
  await expect(listAdminContent('projects', 0)).rejects.toThrow('Admin access required');
  expect(from).not.toHaveBeenCalled();
});
it('rejects non-admin writes even if the UI was bypassed', async () => {
  getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
  rpc.mockResolvedValue({ data: false, error: null });
  await expect(deleteAdminContent('comments', '00000000-0000-4000-8000-000000000001')).rejects.toThrow('Admin access required');
  expect(from).not.toHaveBeenCalled();
});
it('does not let content editing change roles or ownership', async () => {
  await expect(editAdminContent('collections', '00000000-0000-4000-8000-000000000001', { name: 'Collection', description: '', owner_id: 'someone', role: 'admin' })).rejects.toThrow();
  expect(from).not.toHaveBeenCalled();
});
it('checks the verified admin before saving content', async () => {
  getUser.mockResolvedValue({ data: { user: { id: 'admin-user' } }, error: null });
  rpc.mockResolvedValue({ data: true, error: null });
  const update = vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'saved' }, error: null }) }) }) });
  from.mockReturnValue({ update });
  await editAdminContent('chat_messages', '00000000-0000-4000-8000-000000000001', { body: 'Helpful message' });
  expect(rpc).toHaveBeenCalledWith('has_role', { _user_id: 'admin-user', _role: 'admin' });
  expect(update).toHaveBeenCalledWith({ body: 'Helpful message' });
});
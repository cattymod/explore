import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { listAdminContent, editAdminContent, deleteAdminContent, type AdminTable, type AdminRow } from '@/lib/adminContent';
import { toast } from 'sonner';
const categories: { table: AdminTable; label: string }[] = [{ table: 'projects', label: 'Projects' }, { table: 'collections', label: 'Collections' }, { table: 'community_posts', label: 'Posts' }, { table: 'comments', label: 'Comments' }, { table: 'chat_messages', label: 'Chat' }];
export default function AdminSettings() {
  const admin = useIsAdmin();
  const client = useQueryClient();
  const [table, setTable] = useState<AdminTable>('projects');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<AdminRow | null>(null);
  const [patch, setPatch] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<AdminRow | null>(null);
  const content = useQuery({ queryKey: ['admin-content', table, page], queryFn: () => listAdminContent(table, page), enabled: admin });
  const refresh = () => client.invalidateQueries({ queryKey: ['admin-content'] });
  const save = useMutation({ mutationFn: () => editAdminContent(table, editing!.id, patch), onSuccess: () => { setEditing(null); refresh(); toast.success('Content saved'); }, onError: (e: Error) => toast.error(e.message) });
  const remove = useMutation({ mutationFn: () => deleteAdminContent(table, deleting!.id), onSuccess: () => { setDeleting(null); refresh(); toast.success('Content deleted'); }, onError: (e: Error) => toast.error(e.message) });
  if (!admin) return <p>Admin access required.</p>;
  const beginEdit = (row: AdminRow) => {
    const fields = table === 'projects' || table === 'collections' ? ['name', 'description'] : table === 'community_posts' ? ['title', 'body', 'javascript'] : ['body'];
    setPatch(Object.fromEntries(fields.map(field => [field, row[field as keyof AdminRow] ?? ''])));
    setEditing(row);
  };
  return <section className="space-y-4">
    <h2 className="text-xl font-bold">Admin content management</h2>
    <p className="text-sm text-muted-foreground">Manage community content. Every change checks your admin permission with Lovable Cloud. Accounts and roles cannot be changed here.</p>
    <Tabs value={table} onValueChange={value => { setTable(value as AdminTable); setPage(0); }}><TabsList className="flex h-auto flex-wrap">{categories.map(category => <TabsTrigger key={category.table} value={category.table}>{category.label}</TabsTrigger>)}</TabsList></Tabs>
    {content.isPending ? <p>Loading content…</p> : content.isError ? <p role="alert">{content.error.message}</p> : <>
      {content.data.rows.length === 0 && <p>No content found.</p>}
      {content.data.rows.map(row => <article key={row.id} className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-bold break-words">{row.name || row.title || row.channel || 'Comment'}</h3>
        <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3 break-words">{row.body || row.description}</p>
        {row.section && <p className="text-xs text-muted-foreground">{row.section}</p>}
        <div className="flex gap-2 flex-wrap mt-3">
          {(table === 'projects' || table === 'collections') && <Button asChild variant="outline" size="sm"><Link to={`/${table}/${row.id}`}>Open {table === 'projects' ? 'project' : 'collection'}</Link></Button>}
          <Button variant="outline" size="sm" onClick={() => beginEdit(row)}>Edit</Button>
          <Button variant="destructive" size="sm" onClick={() => setDeleting(row)}>Delete</Button>
        </div>
      </article>)}
      <div className="flex items-center justify-between"><Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page + 1}</span><Button variant="outline" disabled={(page + 1) * 20 >= content.data.count} onClick={() => setPage(page + 1)}>Next</Button></div>
      <p className="text-xs text-muted-foreground">Open projects to replace files, thumbnails, or dimensions. Open collections to manage their picture, permissions, and included projects.</p>
    </>}
    <Dialog open={!!editing} onOpenChange={open => { if (!open && !save.isPending) setEditing(null); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Edit content</DialogTitle><DialogDescription>Changes are public. Shared JavaScript remains text and is never run here.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>{Object.entries(patch).map(([field, value]) => <label key={field} className="block text-sm capitalize">{field}<textarea aria-label={field} className="mt-1 block w-full rounded-lg border border-input bg-background p-2" value={value} onChange={e => setPatch({ ...patch, [field]: e.target.value })} rows={field === 'name' || field === 'title' ? 1 : 5} /></label>)}<Button disabled={save.isPending} type="submit">{save.isPending ? 'Saving…' : 'Save changes'}</Button></form></DialogContent></Dialog>
    <AlertDialog open={!!deleting} onOpenChange={open => { if (!open && !remove.isPending) setDeleting(null); }}><AlertDialogContent><AlertDialogTitle>Delete this content permanently?</AlertDialogTitle><AlertDialogDescription>This cannot be undone. Deleting a project or collection also removes its related entries.</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel><Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>{remove.isPending ? 'Deleting…' : 'Confirm deletion'}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}

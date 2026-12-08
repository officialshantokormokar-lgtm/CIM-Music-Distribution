import Shell from '@/components/Shell';
import { supabaseServer } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import ReleaseEditor from '@/components/ReleaseEditor';

export default async function EditRelease({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: release, error } = await sb
    .from('releases')
    .select('id,title,kind,status,admin_note,artist_id,upc,label_name,main_genre,sub_genre,p_line,c_line,platforms,artwork_path,tracks,artist_names')
    .eq('id', id)
    .eq('artist_id', user.id)
    .maybeSingle();

  if (error || !release || !['In Issue', 'Rejected', 'Error'].includes(release.status)) notFound();
  return <Shell><ReleaseEditor release={release} /></Shell>;
}

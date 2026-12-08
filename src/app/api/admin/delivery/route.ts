import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

const allowed = ['queued','processing','delivered','live','failed','taken_down'];
export async function POST(req: NextRequest) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.redirect(new URL('/login', req.url), 303);
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (me?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', req.url), 303);
  const f = await req.formData();
  const release_id = String(f.get('release_id') || '');
  const platform = String(f.get('platform') || '').trim();
  const status = String(f.get('status') || 'queued');
  if (!release_id || !platform || !allowed.includes(status)) return NextResponse.redirect(new URL('/admin?error=delivery', req.url), 303);
  const { data: release } = await sb.from('releases').select('id,artist_id').eq('id', release_id).maybeSingle();
  if (!release) return NextResponse.redirect(new URL('/admin?error=delivery-release', req.url), 303);
  const row = { release_id, artist_id: release.artist_id, platform, status, platform_release_id: String(f.get('platform_release_id') || '').trim() || null, store_url: String(f.get('store_url') || '').trim() || null, live_at: status === 'live' ? (String(f.get('live_at') || '').trim() || new Date().toISOString()) : null, delivered_at: ['delivered','live'].includes(status) ? new Date().toISOString() : null, admin_note: String(f.get('admin_note') || '').trim() || null };
  const { data: existing } = await sb.from('delivery_records').select('id').eq('release_id', release_id).eq('platform', platform).maybeSingle();
  const result = existing ? await sb.from('delivery_records').update(row).eq('id', existing.id) : await sb.from('delivery_records').insert(row);
  if (result.error) { console.error(result.error); return NextResponse.redirect(new URL('/admin?error=delivery-save', req.url), 303); }
  return NextResponse.redirect(new URL('/admin#delivery', req.url), 303);
}

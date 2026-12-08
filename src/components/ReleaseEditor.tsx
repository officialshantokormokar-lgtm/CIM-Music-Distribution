'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { genres, platforms, subGenres } from '@/lib/config';

type SavedTrack = {
  track_number?: number;
  title?: string;
  version?: string;
  artist_names?: string[];
  lyricist?: string;
  composer?: string;
  audio_path?: string;
};
type TrackDraft = {
  title: string;
  version: string;
  artists: string[];
  lyricist: string;
  composer: string;
  audio: File | null;
  existingAudioPath: string;
};
type ReleaseData = {
  id: string; title: string; kind: 'single' | 'ep'; status: string;
  admin_note: string | null; upc: string | null; label_name: string | null;
  main_genre: string | null; sub_genre: string | null; p_line: string | null;
  c_line: string | null; platforms: string[] | null; artwork_path: string | null;
  tracks: SavedTrack[] | null; artist_names: string[] | null;
};
const blankTrack = (): TrackDraft => ({ title: '', version: 'Original', artists: [''], lyricist: '', composer: '', audio: null, existingAudioPath: '' });
const safeName = (name: string) => name.replace(/[^a-z0-9._-]+/gi, '_');
const validAudio = (file: File) => ['mp3', 'wav', 'flac'].includes(file.name.toLowerCase().split('.').pop() || '') && file.size <= 100 * 1024 * 1024;

function ArtistList({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  return <div className="rounded-xl border border-slate-200 p-3">
    <div className="mb-2 flex items-center justify-between"><b className="text-sm">Artist credits</b><button type="button" className="text-sm font-semibold text-violet-700" onClick={() => onChange([...value, ''])}>+ Add artist</button></div>
    {value.map((artist, index) => <div key={index} className="mb-2 flex gap-2"><input className="field" value={artist} placeholder={`Artist ${index + 1}`} onChange={e => onChange(value.map((x, i) => i === index ? e.target.value : x))}/>{value.length > 1 && <button type="button" className="rounded-lg border px-3" onClick={() => onChange(value.filter((_, i) => i !== index))}>×</button>}</div>)}
  </div>;
}

export default function ReleaseEditor({ release }: { release: ReleaseData }) {
  const router = useRouter();
  const savedTracks = Array.isArray(release.tracks) ? release.tracks : [];
  const initialTracks = savedTracks.length ? savedTracks.map(t => ({
    title: t.title || '', version: t.version || 'Original',
    artists: Array.isArray(t.artist_names) && t.artist_names.length ? t.artist_names : (release.artist_names?.length ? release.artist_names : ['']),
    lyricist: t.lyricist || '', composer: t.composer || '', audio: null, existingAudioPath: t.audio_path || '',
  })) : [{ ...blankTrack(), title: release.title, artists: release.artist_names?.length ? release.artist_names : [''], existingAudioPath: (release as ReleaseData & { audio_path?: string | null }).audio_path || '' }];
  const [tracks, setTracks] = useState<TrackDraft[]>(initialTracks);
  const [label, setLabel] = useState(release.label_name || '');
  const [genre, setGenre] = useState(release.main_genre || 'Pop');
  const [subGenre, setSubGenre] = useState(release.sub_genre || '');
  const [pLine, setPLine] = useState(release.p_line || '');
  const [cLine, setCLine] = useState(release.c_line || '');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(release.platforms || []);
  const [artwork, setArtwork] = useState<File | null>(null);
  const [correction, setCorrection] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const subOptions = useMemo(() => subGenres[genre] || [], [genre]);

  function updateTrack(index: number, patch: Partial<TrackDraft>) {
    setTracks(old => old.map((track, i) => i === index ? { ...track, ...patch } : track));
  }
  async function checkArtwork(file: File): Promise<string | null> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Artwork must be JPG, PNG or WebP.';
    if (file.size > 10 * 1024 * 1024) return 'Artwork must be 10 MB or smaller.';
    const url = URL.createObjectURL(file);
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(url); resolve(image.width === image.height && image.width >= 1500 && image.width <= 3000 ? null : `Artwork must be square and 1500–3000 px. Current: ${image.width}×${image.height}.`); };
      image.onerror = () => { URL.revokeObjectURL(url); resolve('Could not read artwork image.'); };
      image.src = url;
    });
  }

  async function save() {
    if (busy) return;
    setMessage('');
    if (!label.trim() || !selectedPlatforms.length) { setMessage('Label name and at least one distribution platform are required.'); return; }
    if (!tracks.length || tracks.length > (release.kind === 'ep' ? 15 : 1)) { setMessage('A Single must contain one track. An EP can contain 1–15 tracks.'); return; }
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      if (!t.title.trim() || !t.artists.some(a => a.trim()) || (!t.audio && !t.existingAudioPath)) { setMessage(`Track ${i + 1}: title, at least one artist and audio are required.`); return; }
      if (t.audio && !validAudio(t.audio)) { setMessage(`Track ${i + 1}: use MP3, WAV or FLAC up to 100 MB.`); return; }
    }
    if (artwork) { const error = await checkArtwork(artwork); if (error) { setMessage(error); return; } }
    setBusy(true);
    const sb = supabaseBrowser();
    const { data: { user }, error: authError } = await sb.auth.getUser();
    if (authError || !user) { setBusy(false); router.push('/login'); return; }
    const base = `${user.id}/${release.id}`;
    let artworkPath = release.artwork_path || '';
    if (artwork) {
      artworkPath = `${base}/artwork-${Date.now()}-${safeName(artwork.name)}`;
      const upload = await sb.storage.from('release-files').upload(artworkPath, artwork, { upsert: false });
      if (upload.error) { setBusy(false); setMessage(`Artwork upload failed: ${upload.error.message}`); return; }
    }
    const finalTracks: SavedTrack[] = [];
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      let audioPath = t.existingAudioPath;
      if (t.audio) {
        audioPath = `${base}/track-${i + 1}-${Date.now()}-${safeName(t.audio.name)}`;
        const upload = await sb.storage.from('release-files').upload(audioPath, t.audio, { upsert: false });
        if (upload.error) { setBusy(false); setMessage(`Track ${i + 1} upload failed: ${upload.error.message}`); return; }
      }
      finalTracks.push({ track_number: i + 1, title: t.title.trim(), version: t.version.trim() || 'Original', artist_names: t.artists.map(a => a.trim()).filter(Boolean), lyricist: t.lyricist.trim(), composer: t.composer.trim(), audio_path: audioPath });
    }
    const primary = finalTracks[0];
    const releaseTitle = release.kind === 'single' ? primary.title : `EP: ${primary.title}${finalTracks.length > 1 ? ` +${finalTracks.length - 1} tracks` : ''}`;
    const { error } = await sb.from('releases').update({
      title: releaseTitle,
      artist_names: Array.from(new Set(finalTracks.flatMap(t => t.artist_names || []))),
      label_name: label.trim(), main_genre: genre, sub_genre: subGenre,
      version: primary.version, lyricist: primary.lyricist, composer: primary.composer,
      p_line: pLine.trim(), c_line: cLine.trim(), platforms: selectedPlatforms,
      artwork_path: artworkPath || null, audio_path: primary.audio_path || null,
      tracks: finalTracks, artist_note: correction.trim() || null,
      status: 'Under Review', admin_note: null, updated_at: new Date().toISOString(),
    }).eq('id', release.id).eq('artist_id', user.id);
    setBusy(false);
    if (error) { setMessage(`Could not resubmit: ${error.message}. Check the release-edit SQL policy is installed.`); return; }
    setDone(true);
    router.refresh();
  }

  return <div className="card mx-auto max-w-5xl p-5 md:p-8">
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-violet-700">Release correction workspace</p><h1 className="mt-1 text-2xl font-extrabold">Edit and resubmit {release.kind === 'ep' ? 'EP' : 'Single'}</h1><p className="mt-2 text-sm text-amber-700">Current admin status: {release.status}</p></div><span className="rounded-full bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800">UPC: {release.upc || 'Not assigned'}</span></div>
    <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"><b>Admin feedback</b><p className="mt-1">{release.admin_note || 'Review all release details and make any required corrections.'}</p></div>
    {release.kind === 'ep' && <div className="mb-4 flex items-center justify-between rounded-xl bg-slate-50 p-3"><b className="text-sm">Tracks: {tracks.length}/15</b><button type="button" disabled={tracks.length >= 15} className="text-sm font-bold text-violet-700 disabled:opacity-40" onClick={() => setTracks(old => [...old, blankTrack()])}>+ Add track</button></div>}
    <div className="space-y-4">{tracks.map((track, index) => <section key={index} className="rounded-2xl border border-slate-200 p-4 md:p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{release.kind === 'ep' ? `Track ${index + 1}` : 'Song details'}</h2>{release.kind === 'ep' && tracks.length > 1 && <button type="button" className="text-sm font-semibold text-red-600" onClick={() => setTracks(old => old.filter((_, i) => i !== index))}>Remove track</button>}</div>
      <label className="mb-3 block text-sm font-medium">Track title<input className="field mt-1" value={track.title} onChange={e => updateTrack(index, { title: e.target.value })}/></label>
      <label className="mb-3 block text-sm font-medium">Version<input className="field mt-1" value={track.version} onChange={e => updateTrack(index, { version: e.target.value })}/></label>
      <div className="mb-3"><ArtistList value={track.artists} onChange={v => updateTrack(index, { artists: v })}/></div>
      <div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-medium">Lyricist<input className="field mt-1" value={track.lyricist} onChange={e => updateTrack(index, { lyricist: e.target.value })}/></label><label className="text-sm font-medium">Composer<input className="field mt-1" value={track.composer} onChange={e => updateTrack(index, { composer: e.target.value })}/></label></div>
      <label className="mt-3 block text-sm font-medium">Replace audio (optional)<input className="field mt-1" type="file" accept=".mp3,.wav,.flac,audio/mpeg,audio/wav,audio/flac" onChange={e => updateTrack(index, { audio: e.target.files?.[0] || null })}/></label><p className="mt-1 text-xs text-slate-500">{track.audio ? `New file: ${track.audio.name}` : track.existingAudioPath ? 'Existing audio retained unless you choose a replacement.' : 'No audio file saved.'}</p>
    </section>)}</div>
    <section className="mt-6 rounded-2xl border border-slate-200 p-4 md:p-5"><h2 className="mb-4 font-bold">Release information</h2>
      <label className="mb-3 block text-sm font-medium">Label name<input className="field mt-1" value={label} onChange={e => setLabel(e.target.value)}/></label>
      <div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-medium">Main genre<select className="field mt-1" value={genre} onChange={e => { setGenre(e.target.value); setSubGenre(''); }}>{genres.map(g => <option key={g}>{g}</option>)}</select></label><label className="text-sm font-medium">Sub genre<select className="field mt-1" value={subGenre} onChange={e => setSubGenre(e.target.value)}><option value="">Select subgenre</option>{subOptions.map(g => <option key={g}>{g}</option>)}</select></label></div>
      <div className="mt-3 grid gap-3 md:grid-cols-2"><label className="text-sm font-medium">(P) Line<input className="field mt-1" value={pLine} onChange={e => setPLine(e.target.value)}/></label><label className="text-sm font-medium">(C) Line<input className="field mt-1" value={cLine} onChange={e => setCLine(e.target.value)}/></label></div>
      <label className="mt-4 block text-sm font-medium">Replace artwork (optional)<input className="field mt-1" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={e => setArtwork(e.target.files?.[0] || null)}/></label><p className="mt-1 text-xs text-slate-500">{artwork ? `New artwork: ${artwork.name}` : release.artwork_path ? 'Existing artwork retained unless you choose a replacement.' : 'No artwork saved.'}</p>
    </section>
    <section className="mt-6 rounded-2xl border border-slate-200 p-4 md:p-5"><h2 className="mb-3 font-bold">Distribution platforms</h2><label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={selectedPlatforms.length === platforms.length} onChange={e => setSelectedPlatforms(e.target.checked ? [...platforms] : [])}/> Select all platforms</label><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{platforms.map(platform => <label key={platform} className={`flex items-center gap-2 rounded-lg border p-2 text-sm ${selectedPlatforms.includes(platform) ? 'border-violet-300 bg-violet-50' : 'border-slate-200'}`}><input type="checkbox" checked={selectedPlatforms.includes(platform)} onChange={e => setSelectedPlatforms(old => e.target.checked ? [...old, platform] : old.filter(x => x !== platform))}/>{platform}</label>)}</div></section>
    <label className="mt-6 block text-sm font-medium">Correction note<textarea className="field mt-1" rows={3} value={correction} onChange={e => setCorrection(e.target.value)} placeholder="Explain what you corrected for the review team"/></label>
    {message && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{message}</p>}
    <div className="mt-6 flex flex-wrap gap-3"><button className="btn" disabled={busy} onClick={save}>{busy ? 'Uploading and resubmitting…' : 'Save changes & resubmit'}</button><button type="button" className="rounded-xl border px-5 py-3 text-sm font-semibold" disabled={busy} onClick={() => router.push('/dashboard')}>Cancel</button></div>
    {done && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-3xl text-emerald-700">✓</div><h2 className="text-2xl font-bold">Resubmission successful</h2><p className="mt-2 text-sm text-slate-600">Your corrected release is back in the admin review queue.</p><p className="mt-2 font-bold text-violet-700">Status: Under Review</p><button className="btn mt-6 w-full" onClick={() => router.push('/dashboard')}>Go to dashboard</button></div></div>}
  </div>;
}

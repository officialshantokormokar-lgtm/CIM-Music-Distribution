'use client';
import { useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { platforms, genres, subGenres } from '@/lib/config';
import { useRouter } from 'next/navigation';

type Track = { title:string; version:string; artists:string[]; lyricist:string; composer:string; audio:File|null };
const emptyTrack = ():Track => ({title:'',version:'Original',artists:[''],lyricist:'',composer:'',audio:null});
const MAX_AUDIO = 100 * 1024 * 1024;
const MAX_ART = 10 * 1024 * 1024;
const audioExt = (f:File) => f.name.toLowerCase().split('.').pop() || '';
function validAudio(f:File){ return ['mp3','wav','flac'].includes(audioExt(f)) && f.size <= MAX_AUDIO; }
function validateArtwork(file:File):Promise<string|null>{
 return new Promise(resolve=>{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){resolve('Artwork must be JPG, PNG or WebP.');return;}
  if(file.size>MAX_ART){resolve('Artwork must be 10 MB or smaller.');return;}
  const url=URL.createObjectURL(file); const img=new Image();
  img.onload=()=>{URL.revokeObjectURL(url); if(img.width!==img.height || img.width<1500 || img.width>3000){resolve(`Artwork must be square and between 1500×1500 and 3000×3000 pixels. Current: ${img.width}×${img.height}.`);}else resolve(null);};
  img.onerror=()=>{URL.revokeObjectURL(url);resolve('Could not read artwork image.');}; img.src=url;
 });
}
const slug=(s:string)=>s.replace(/[^a-z0-9._-]+/gi,'_');
function ArtistInputs({artists,onChange}:{artists:string[];onChange:(v:string[])=>void}){
 return <div className="mb-4 rounded-xl border border-slate-200 p-3"><div className="mb-2 flex items-center justify-between"><b className="text-sm">Artist(s)</b><button type="button" className="text-sm font-semibold text-blue-700" onClick={()=>onChange([...artists,''])}>+ Add artist</button></div>{artists.map((a,i)=><div className="mb-2 flex gap-2" key={i}><input className="field" placeholder={`Artist ${i+1}`} value={a} onChange={e=>onChange(artists.map((x,j)=>j===i?e.target.value:x))}/>{artists.length>1&&<button type="button" className="rounded-lg border px-3" onClick={()=>onChange(artists.filter((_,j)=>j!==i))}>×</button>}</div>)}</div>
}
function platformLogo(name:string){const n=name.toLowerCase();if(n.includes('spotify'))return 'spotify';if(n.includes('apple'))return 'applemusic';if(n.includes('youtube'))return 'youtube';if(n.includes('amazon'))return 'amazonmusic';if(n.includes('deezer'))return 'deezer';if(n.includes('tiktok'))return 'tiktok';if(n.includes('tidal'))return 'tidal';if(n.includes('facebook'))return 'facebook';if(n.includes('instagram'))return 'instagram';if(n.includes('soundcloud'))return 'soundcloud';if(n.includes('jiosaavn'))return 'jiosaavn';return ''; }
function PlatformPicker({selected,onChange}:{selected:string[];onChange:(v:string[])=>void}){
 const all=selected.length===platforms.length;
 return <section className="mb-5"><h2 className="mb-3 font-semibold">Distribution platforms</h2><label className="mb-3 flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={all} onChange={e=>onChange(e.target.checked?[...platforms]:[])}/> Select all platforms</label><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{platforms.map((p,i)=><label key={p} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2 text-sm ${selected.includes(p)?'border-blue-400 bg-blue-50':'border-slate-200'}`}><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 p-1">{platformLogo(p)?<img alt="" className="h-6 w-6 object-contain" src={`https://cdn.simpleicons.org/${platformLogo(p)}`} />:<span className="text-[10px] font-bold text-slate-700">{p.split(/\s|\//).filter(Boolean).map(x=>x[0]).join('').slice(0,2).toUpperCase()}</span>}</span><input type="checkbox" checked={selected.includes(p)} onChange={e=>onChange(e.target.checked?[...selected,p]:selected.filter(x=>x!==p))}/><span>{p}</span></label>)}</div><p className="mt-2 text-xs text-slate-500">Platform marks are displayed beside each service name.</p></section>
}
export default function ReleaseForm({kind}:{kind:'single'|'ep'}){
 const [tracks,setTracks]=useState<Track[]>([emptyTrack()]);
 const [label,setLabel]=useState(''); const [genre,setGenre]=useState('Pop'); const [sub,setSub]=useState('');
 const [pLine,setPLine]=useState(''); const [cLine,setCLine]=useState(''); const [art,setArt]=useState<File|null>(null);
 const [selected,setSelected]=useState<string[]>([]); const [msg,setMsg]=useState(''); const [success,setSuccess]=useState(false); const [busy,setBusy]=useState(false); const router=useRouter();
 const options=useMemo(()=>subGenres[genre]||[],[genre]);
 function updateTrack(index:number,patch:Partial<Track>){setTracks(old=>old.map((t,i)=>i===index?{...t,...patch}:t));}
 async function submit(){
  if(busy)return; setMsg('');
  const sb=supabaseBrowser(); const {data:{user},error:userError}=await sb.auth.getUser();
  if(userError||!user){router.push('/login');return;}
  if(!label.trim()||!art||!selected.length){setMsg('Label, artwork and at least one distribution platform are required.');return;}
  if(tracks.length!==(kind==='single'?1:tracks.length)||tracks.length<1||tracks.length>(kind==='ep'?15:1)){setMsg('An EP can contain 1 to 15 tracks.');return;}
  for(let i=0;i<tracks.length;i++){
   const t=tracks[i];
   if(!t.title.trim()||!t.artists.some(a=>a.trim())||!t.audio){setMsg(`Complete title, at least one artist and audio for track ${i+1}.`);return;}
   if(!validAudio(t.audio)){setMsg(`Track ${i+1}: choose MP3, WAV or FLAC up to 100 MB.`);return;}
  }
  const artError=await validateArtwork(art); if(artError){setMsg(artError);return;}
  setBusy(true);
  const primary=tracks[0];
  const {data:rel,error}=await sb.from('releases').insert({artist_id:user.id,title:kind==='single'?primary.title:`EP: ${primary.title}${tracks.length>1?` +${tracks.length-1} tracks`:''}`,kind,status:'Under Review',artist_names:Array.from(new Set(tracks.flatMap(t=>t.artists.map(a=>a.trim()).filter(Boolean)))),label_name:label.trim(),main_genre:genre,sub_genre:sub,version:primary.version,lyricist:primary.lyricist,composer:primary.composer,p_line:pLine,c_line:cLine,platforms:selected}).select().single();
  if(error||!rel){setMsg(error?.message||'Could not create release.');setBusy(false);return;}
  const base=`${user.id}/${rel.id}`;
  const artPath=`${base}/artwork-${slug(art.name)}`;
  const artUpload=await sb.storage.from('release-files').upload(artPath,art,{upsert:false});
  if(artUpload.error){await sb.from('releases').delete().eq('id',rel.id);setMsg(artUpload.error.message);setBusy(false);return;}
  const savedTracks=[] as Array<Record<string,unknown>>;
  for(let i=0;i<tracks.length;i++){
   const t=tracks[i]; const file=t.audio!; const path=`${base}/track-${i+1}-${slug(file.name)}`;
   const up=await sb.storage.from('release-files').upload(path,file,{upsert:false});
   if(up.error){await sb.storage.from('release-files').remove([artPath,...savedTracks.map(x=>String(x.audio_path))]);await sb.from('releases').delete().eq('id',rel.id);setMsg(up.error.message);setBusy(false);return;}
   savedTracks.push({track_number:i+1,title:t.title.trim(),version:t.version,artist_names:t.artists.map(a=>a.trim()).filter(Boolean),lyricist:t.lyricist,composer:t.composer,audio_path:path});
  }
  const {error:updateError}=await sb.from('releases').update({artwork_path:artPath,audio_path:savedTracks[0]?.audio_path,tracks:savedTracks}).eq('id',rel.id);
  if(updateError){setMsg(`Release created, but track details could not be saved: ${updateError.message}`);setBusy(false);return;}
  setMsg(''); setSuccess(true); setBusy(false); router.refresh();
 }
 return <div className="card max-w-4xl p-5 md:p-7"><h1 className="mb-2 text-2xl font-bold">Release {kind==='single'?'Single':'EP'}</h1><p className="mb-6 text-sm text-slate-500">{kind==='single'?'Submit one song with multiple primary artists if needed.':'Add up to 15 tracks. Each track has its own metadata and audio; the EP uses one shared artwork.'}</p>
 {kind==='ep'&&<div className="mb-4 flex items-center justify-between rounded-xl bg-blue-50 p-3 text-sm"><b>EP tracks: {tracks.length}/15</b><button type="button" disabled={tracks.length>=15} className="font-semibold text-blue-700 disabled:opacity-40" onClick={()=>setTracks(x=>[...x,emptyTrack()])}>+ Add song</button></div>}
 {tracks.map((t,i)=><section key={i} className="mb-5 rounded-2xl border border-slate-200 p-4"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{kind==='single'?'Song details':`Track ${i+1}`}</h2>{kind==='ep'&&tracks.length>1&&<button type="button" className="text-sm text-red-600" onClick={()=>setTracks(x=>x.filter((_,j)=>j!==i))}>Remove track</button>}</div>
 <label className="mb-3 block text-sm">Song name<input className="field mt-1" value={t.title} onChange={e=>updateTrack(i,{title:e.target.value})} placeholder="Song title"/></label>
 <label className="mb-3 block text-sm">Song version<input className="field mt-1" value={t.version} onChange={e=>updateTrack(i,{version:e.target.value})}/></label>
 <ArtistInputs artists={t.artists} onChange={v=>updateTrack(i,{artists:v})}/>
 <div className="grid gap-3 md:grid-cols-2"><label className="mb-2 block text-sm">Lyricist<input className="field mt-1" value={t.lyricist} onChange={e=>updateTrack(i,{lyricist:e.target.value})}/></label><label className="mb-2 block text-sm">Composer<input className="field mt-1" value={t.composer} onChange={e=>updateTrack(i,{composer:e.target.value})}/></label></div>
 <label className="mb-2 block text-sm">Audio file (MP3 / WAV / FLAC, max 100 MB)<input className="field mt-1" type="file" accept=".mp3,.wav,.flac,audio/mpeg,audio/wav,audio/flac" onChange={e=>updateTrack(i,{audio:e.target.files?.[0]||null})}/></label>{t.audio&&<p className="text-xs text-slate-500">{t.audio.name} · {(t.audio.size/1024/1024).toFixed(1)} MB</p>}</section>)}
 <label className="mb-3 block text-sm">Label name<input className="field mt-1" value={label} onChange={e=>setLabel(e.target.value)} placeholder="Label / self-released"/></label>
 <div className="grid gap-3 md:grid-cols-2"><label className="mb-3 block text-sm">Main genre<select className="field mt-1" value={genre} onChange={e=>{setGenre(e.target.value);setSub('');}}>{genres.map(x=><option key={x}>{x}</option>)}</select></label><label className="mb-3 block text-sm">Sub genre<select className="field mt-1" value={sub} onChange={e=>setSub(e.target.value)}><option value="">Select sub genre</option>{options.map(x=><option key={x}>{x}</option>)}</select></label></div>
 <div className="grid gap-3 md:grid-cols-2"><label className="mb-3 block text-sm">(P) Line<input className="field mt-1" value={pLine} onChange={e=>setPLine(e.target.value)}/></label><label className="mb-3 block text-sm">(C) Line<input className="field mt-1" value={cLine} onChange={e=>setCLine(e.target.value)}/></label></div>
 <p className="mb-2 text-xs text-slate-500">UPC is assigned by the administrator after submission.</p>
 <label className="mb-4 block text-sm">{kind==='ep'?'EP artwork':'Artwork'} (JPG / PNG / WebP, square 1500×1500 to 3000×3000 px, max 10 MB)<input className="field mt-1" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={e=>setArt(e.target.files?.[0]||null)}/></label>{art&&<p className="mb-3 text-xs text-slate-500">{art.name} · {(art.size/1024/1024).toFixed(1)} MB (dimensions checked on submit)</p>}
 <PlatformPicker selected={selected} onChange={setSelected}/>
 <button className="btn" disabled={busy} onClick={submit}>{busy?'Uploading and submitting…':'Submit release'}</button>{msg&&<p role="status" className="mt-3 text-sm text-red-600">{msg}</p>}{success&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"><button type="button" aria-label="Close" onClick={()=>router.push('/dashboard')} className="float-right text-2xl text-slate-500">×</button><div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700">✓</div><h2 className="text-2xl font-bold">Submission successful</h2><p className="mt-2 text-slate-600">Your release is submitted and waiting for admin review.</p><p className="mt-1 text-sm font-semibold text-violet-700">Status: Under Review</p><button className="btn mt-6 w-full" onClick={()=>router.push('/dashboard')}>Close</button></div></div>}</div>
}

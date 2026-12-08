'use client';
import {useRouter} from 'next/navigation';import {supabaseBrowser} from '@/lib/supabase/client';
export default function LogoutButton(){const r=useRouter();return <button className="header-help" onClick={async()=>{await supabaseBrowser().auth.signOut();r.push('/login');r.refresh();}}>Log out</button>}

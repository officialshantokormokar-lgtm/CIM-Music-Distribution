
import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

const allowedStatuses = [
  'In Progress',
  'Under Review',
  'Approved',
  'Rejected',
  'In Issue',
  'Error',
  'Distributed',
];

export async function POST(request: NextRequest) {
  try {
    const sb = await supabaseServer();

    const {
      data: { user },
      error: authError,
    } = await sb.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Login session expired. Please login again.' },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await sb
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || profile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin permission required.' },
        { status: 403 }
      );
    }

    const form = await request.formData();

    const id = String(form.get('id') || '').trim();
    const status = String(form.get('status') || '').trim();
    const upc = String(form.get('upc') || '').trim();
    const admin_note = String(form.get('admin_note') || '').trim();

    if (!id || !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Invalid release ID or status.' },
        { status: 400 }
      );
    }

    if (
      (status === 'Rejected' || status === 'In Issue') &&
      !admin_note
    ) {
      return NextResponse.json(
        { error: 'Reject বা Issue করার আগে Admin Note লিখুন।' },
        { status: 400 }
      );
    }

    const { data, error } = await sb
      .from('releases')
      .update({
        status,
        upc: upc || null,
        admin_note: admin_note || null,
      })
      .eq('id', id)
      .select('id, status');

    if (error) {
      console.error('Release update error:', error);

      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json(
        {
          error:
            'Release update হয়নি। সম্ভবত Supabase RLS Policy Admin-কে UPDATE করতে দিচ্ছে না।',
        },
        { status: 403 }
      );
    }

    return NextResponse.redirect(
      new URL('/admin#releases', request.url),
      303
    );
  } catch (error) {
    console.error('Admin release API error:', error);

    return NextResponse.json(
      { error: 'Unexpected server error while updating release.' },
      { status: 500 }
    );
  }
}

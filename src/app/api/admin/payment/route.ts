
import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  const sb = await supabaseServer();

  const {
    data: { user },
  } = await sb.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized. Please login again.' },
      { status: 401 }
    );
  }

  const { data: me } = await sb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (me?.role !== 'admin') {
    return NextResponse.json(
      { error: 'Forbidden. Admin access required.' },
      { status: 403 }
    );
  }

  const formData = await req.formData();

  const id = String(formData.get('id') || '').trim();
  const status = String(formData.get('status') || '').trim();
  const admin_note = String(formData.get('admin_note') || '').trim();

  if (!id) {
    return NextResponse.json(
      { error: 'Payment request ID is missing.' },
      { status: 400 }
    );
  }

  if (!['received', 'rejected'].includes(status)) {
    return NextResponse.json(
      { error: 'Invalid payment status.' },
      { status: 400 }
    );
  }

  if (status === 'rejected' && !admin_note) {
    return NextResponse.json(
      { error: 'Reject করার আগে Rejection Reason লিখুন।' },
      { status: 400 }
    );
  }

  const { data, error } = await sb
    .from('payment_requests')
    .update({
      status,
      admin_note: admin_note || null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id');

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    );
  }

  if (!data || data.length === 0) {
    return NextResponse.json(
      { error: 'Payment request not found or already reviewed.' },
      { status: 400 }
    );
  }

  // Subscription activation is handled by the database trigger.
  return NextResponse.redirect(new URL('/admin#payments', req.url));
}

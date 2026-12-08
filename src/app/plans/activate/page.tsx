
'use client';

import { Suspense, useState } from 'react';
import Shell from '@/components/Shell';
import { useSearchParams, useRouter } from 'next/navigation';
import { plans, paymentMethods } from '@/lib/config';
import { supabaseBrowser } from '@/lib/supabase/client';

function ActivateContent() {
  const q = useSearchParams();
  const r = useRouter();
  const plan = plans.find(x => x.id === q.get('plan')) || plans[0];

  const [method, M] = useState('');
  const [trx, T] = useState('');
  const [busy, B] = useState(false);
  const [result, R] = useState<{ok:boolean;title:string;message:string}|null>(null);

  const m = paymentMethods.find(x => x.id === method);

  async function submit() {
    if (busy) return;

    if (plan.price > 0 && (!method || !trx.trim())) {
      R({ok:false,title:'Missing information',message:'Select a payment method and enter your transaction ID.'});
      return;
    }

    B(true);
    const sb = supabaseBrowser();
    const {data:{user}} = await sb.auth.getUser();

    if (!user) {
      B(false);
      r.push('/login');
      return;
    }

    if (plan.price === 0) {
      const {error} = await sb.from('subscriptions').insert({
        artist_id:user.id,
        plan_id:plan.id,
        status:'active',
        started_at:new Date().toISOString(),
        expires_at:null
      });

      B(false);
      R(error
        ? {ok:false,title:'Activation failed',message:error.message}
        : {ok:true,title:'Free plan activated',message:'Your Free Plan is now active.'}
      );
      return;
    }

    const {error} = await sb.from('payment_requests').insert({
      artist_id:user.id,
      plan_id:plan.id,
      method,
      transaction_id:trx.trim(),
      amount:plan.price,
      currency:'BDT',
      status:'pending'
    });

    B(false);
    R(error
      ? {ok:false,title:'Submission failed',message:error.message}
      : {ok:true,title:'Payment submitted',message:'Your transaction ID has been sent to CIM Music Admin. Your plan will activate after verification.'}
    );
  }

  return (
    <Shell>
      <div className="mx-auto max-w-xl card p-7 animate-enter">
        <p className="text-xs font-bold uppercase tracking-widest text-violet-600">Plan checkout</p>
        <h1 className="mt-2 text-2xl font-bold">{plan.name}</h1>
        <p className="my-3 text-3xl font-black">
          ৳{plan.price}
          <span className="text-sm font-normal text-slate-500">{plan.price ? '/ month' : ''}</span>
        </p>

        {plan.price > 0 && (
          <>
            <h2 className="mt-5 font-semibold">1. Select payment method</h2>
            <div className="my-3 grid grid-cols-2 gap-2">
              {paymentMethods.map(x => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => M(x.id)}
                  className={`rounded-xl border p-3 font-semibold transition ${method === x.id ? 'border-violet-500 bg-violet-50 text-violet-800 shadow-sm' : 'border-slate-200 bg-white hover:border-violet-200'}`}
                >
                  {x.name}
                </button>
              ))}
            </div>

            {m && (
              <div className="rounded-xl border border-violet-100 bg-gradient-to-r from-violet-50 to-cyan-50 p-4 text-sm animate-enter">
                <b>2. Send payment to</b>
                {'number' in m
                  ? <p className="mt-2 text-lg font-black tracking-wide">{m.number}</p>
                  : m.accounts.map(a => <p className="mt-2" key={a}>{a}</p>)
                }
                <p className="mt-2 text-xs text-slate-500">
                  Please send exactly ৳{plan.price} and keep your transaction ID.
                </p>
              </div>
            )}

            <label className="mt-4 block text-sm font-semibold">
              3. Transaction ID
              <input
                className="field mt-1"
                value={trx}
                onChange={e => T(e.target.value)}
                placeholder="Enter transaction ID"
              />
            </label>
          </>
        )}

        <button
          className="btn mt-5 w-full"
          onClick={submit}
          disabled={busy || (plan.price > 0 && (!method || !trx.trim()))}
        >
          {busy ? 'Submitting…' : plan.price ? 'Submit payment request' : 'Activate free plan'}
        </button>

        {result && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
            <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl">
              <button onClick={() => R(null)} className="float-right text-2xl text-slate-400" aria-label="Close">×</button>
              <div className={`mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full text-3xl font-black ${result.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                {result.ok ? '✓' : '×'}
              </div>
              <h2 className="text-xl font-bold">{result.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{result.message}</p>
              <button className="btn mt-5 w-full" onClick={() => { R(null); if (result.ok) r.push('/dashboard'); }}>
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}

export default function Activate() {
  return (
    <Suspense fallback={<Shell><div className="p-8 text-center">Loading plan...</div></Shell>}>
      <ActivateContent />
    </Suspense>
  );
}

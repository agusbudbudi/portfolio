import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MailCheck, MailX } from 'lucide-react';
import { apiSetSubscription } from '../../lib/emailCampaignApi';

// /email/unsubscribe?u=<userId>&t=<token>, the footer link of every
// broadcast. Opening it unsubscribes right away (one click, no login), with
// an undo. Mail providers' own unsubscribe button posts to the API directly.

type State = 'working' | 'unsubscribed' | 'subscribed' | 'invalid' | 'error';

const EmailUnsubscribePage: React.FC = () => {
  const [params] = useSearchParams();
  const userId = params.get('u') ?? '';
  const token = params.get('t') ?? '';
  const [state, setState] = useState<State>(userId && token ? 'working' : 'invalid');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  // What the last request asked for, so "Coba lagi" repeats it.
  const lastWanted = useRef(false);

  const apply = async (subscribed: boolean) => {
    lastWanted.current = subscribed;
    setBusy(true);
    try {
      const result = await apiSetSubscription(userId, token, subscribed);
      setState(result.subscribed ? 'subscribed' : 'unsubscribed');
    } catch (err) {
      setState(err instanceof Error && 'status' in err && (err as { status: number }).status === 400 ? 'invalid' : 'error');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    // Once, also under StrictMode's double effect run.
    if (started.current || !userId || !token) return;
    started.current = true;
    void apply(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const content: Record<State, { icon: React.ReactNode; title: string; body: React.ReactNode }> = {
    working: { icon: <MailX size={28} />, title: 'Memproses…', body: 'Sebentar, kami sedang menyimpan pilihanmu.' },
    unsubscribed: {
      icon: <MailX size={28} />,
      title: 'Kamu sudah berhenti berlangganan',
      body: 'Kamu tidak akan menerima email info dan pengingat dari Mentor.QA lagi. Akun dan progres belajarmu tetap aman.',
    },
    subscribed: {
      icon: <MailCheck size={28} />,
      title: 'Kamu berlangganan lagi',
      body: 'Kamu akan menerima email info fitur baru dan pengingat belajar lagi.',
    },
    invalid: {
      icon: <MailX size={28} />,
      title: 'Link tidak valid',
      body: 'Link ini rusak atau tidak lengkap. Buka lagi link "Berhenti berlangganan" dari email terbaru kami.',
    },
    error: {
      icon: <MailX size={28} />,
      title: 'Gagal menyimpan',
      body: 'Ada gangguan di server kami. Coba lagi sebentar lagi.',
    },
  };
  const view = content[state];

  return (
    <section className="max-w-[520px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 pb-20 font-ld-sans text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-ld-lilac text-ld-violet flex items-center justify-center">{view.icon}</div>
      <h1 className="m-0 mt-5 font-ld-display font-semibold text-2xl sm:text-3xl text-ld-onyx" aria-live="polite">{view.title}</h1>
      <p className="m-0 mt-3 text-sm sm:text-[15px] leading-relaxed text-ld-graphite">{view.body}</p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {state === 'unsubscribed' && (
          <button type="button" disabled={busy} onClick={() => apply(true)} className="px-4 py-2.5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium border-none cursor-pointer disabled:opacity-60">
            {busy ? 'Menyimpan…' : 'Berlangganan lagi'}
          </button>
        )}
        {state === 'subscribed' && (
          <button type="button" disabled={busy} onClick={() => apply(false)} className="px-4 py-2.5 rounded-lg border border-ld-frost bg-white text-sm text-ld-graphite cursor-pointer disabled:opacity-60">
            {busy ? 'Menyimpan…' : 'Berhenti berlangganan'}
          </button>
        )}
        {state === 'error' && (
          <button type="button" disabled={busy} onClick={() => apply(lastWanted.current)} className="px-4 py-2.5 rounded-lg bg-ld-violet text-white text-sm font-medium border-none cursor-pointer disabled:opacity-60">
            Coba lagi
          </button>
        )}
        <Link to="/" className="px-4 py-2.5 text-sm text-ld-violet no-underline hover:underline">Ke beranda Mentor.QA</Link>
      </div>

      <p className="m-0 mt-10 text-xs text-ld-fog">
        Baca <Link to="/kebijakan-privasi#email" className="text-ld-violet">Kebijakan Privasi</Link> untuk tahu cara kami mengelola email.
      </p>
    </section>
  );
};

export default EmailUnsubscribePage;

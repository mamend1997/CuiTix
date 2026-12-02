'use client';

import { FormEvent, useState } from 'react';
import { signIn } from 'next-auth/react';

type CredentialsLoginProps = { audience: 'admin' | 'eo' };

export default function CredentialsLogin({ audience }: CredentialsLoginProps) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isEo = audience === 'eo';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const callbackUrl = new URLSearchParams(window.location.search).get('callbackUrl') || (isEo ? '/eo' : '/admin');
    const result = await signIn('credentials', {
      email: String(form.get('email')),
      password: String(form.get('password')),
      callbackUrl,
      redirect: false
    });
    if (result?.error) {
      setError('Login gagal. Periksa email, kata sandi, dan koneksi database.');
      setBusy(false);
      return;
    }
    window.location.assign(result?.url || callbackUrl);
  }

  return <main className="grid min-h-screen place-items-center bg-slate-100 p-4"><section className="w-full max-w-sm border border-slate-200 bg-white p-7 shadow-sm"><div className="mb-7 flex items-center gap-3"><img src="/logo2.png" alt="CuiTix" className="h-11 w-11 rounded object-contain"/><div><h1 className="text-xl font-extrabold">{isEo ? 'Masuk Event Organizer' : 'Masuk CuiTix'}</h1><p className="text-xs text-slate-500">{isEo ? 'Dashboard event organizer' : 'Dashboard admin'}</p></div></div><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-semibold">Email<input required name="email" type="email" autoComplete="username" className="mt-1 w-full rounded border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"/></label><label className="block text-sm font-semibold">Kata sandi<input required name="password" type="password" autoComplete="current-password" className="mt-1 w-full rounded border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"/></label>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<button disabled={busy} className="w-full rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? 'Memeriksa...' : 'Masuk'}</button></form></section></main>;
}
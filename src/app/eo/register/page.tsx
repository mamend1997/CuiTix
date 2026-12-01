'use client';

import { FormEvent, useState } from 'react';

export default function EoRegisterPage() {
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const response = await fetch('/api/eo/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
    const result = await response.json();
    if (!response.ok) { setError(result.error || 'Pendaftaran gagal.'); setBusy(false); return; }
    setComplete(true); setBusy(false);
  }
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-4"><section className="w-full max-w-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <img src="/logo.png" alt="CuiTix" className="mb-6 h-9 w-auto object-contain"/>
    {complete ? <div><h1 className="text-2xl font-extrabold">Pendaftaran diterima</h1><p className="mt-3 text-sm leading-6 text-slate-600">Akun EO Anda berstatus menunggu verifikasi. Setelah disetujui, masuk untuk mengelola lomba.</p><a href="/admin-login?callbackUrl=%2Feo" className="mt-6 inline-flex rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white">Masuk ke dashboard</a></div> : <>
      <h1 className="text-2xl font-extrabold">Daftar sebagai Event Organizer</h1><p className="mt-2 text-sm text-slate-600">Lengkapi identitas komunitas dan penanggung jawab untuk ditinjau CuiTix.</p>
      <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field name="organizationName" label="Nama EO / komunitas" required/><Field name="contactName" label="Penanggung jawab" required/>
        <Field name="phone" label="WhatsApp aktif" type="tel" required/><Field name="city" label="Kota" required/>
        <Field name="email" label="Email login" type="email" required/><Field name="password" label="Password (min. 10 karakter)" type="password" required minLength={10}/>
        {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
        <button disabled={busy} className="rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2">{busy ? 'Mengirim...' : 'Kirim pendaftaran EO'}</button>
      </form>
      <p className="mt-5 text-sm text-slate-600">Sudah punya akun? <a href="/admin-login?callbackUrl=%2Feo" className="font-bold text-blue-800">Masuk</a></p>
    </>}
  </section></main>;
}

function Field({ name, label, type = 'text', required = false, minLength }: { name: string; label: string; type?: string; required?: boolean; minLength?: number }) {
  return <label className="block text-sm font-semibold text-slate-800">{label}<input name={name} type={type} required={required} minLength={minLength} autoComplete={name === 'password' ? 'new-password' : undefined} className="mt-1.5 w-full rounded border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"/></label>;
}

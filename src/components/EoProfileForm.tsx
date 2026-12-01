'use client';

import { FormEvent, useState } from 'react';
import { Save } from 'lucide-react';
type Profile = { organizationName: string; contactName: string; phone: string; city: string; bankName: string | null; bankAccountName: string | null; bankAccountNumber: string | null; eWalletProvider: string | null; eWalletAccount: string | null; status: string };
const input = 'mt-1 w-full rounded border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-blue-700';
export function EoProfileForm({ profile }: { profile: Profile }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    const body = Object.fromEntries(new FormData(event.currentTarget).entries());
    const response = await fetch('/api/eo/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json();
    setMessage(response.ok ? 'Profil berhasil disimpan.' : result.error || 'Profil tidak berhasil disimpan.');
    setBusy(false);
  }
  return <section className="space-y-6"><header><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Pengaturan EO</p><h1 className="mt-1 text-2xl font-extrabold">Profil & Rekening Pencairan</h1></header><form onSubmit={submit} className="grid gap-6 lg:grid-cols-2"><fieldset className="grid gap-4 border border-slate-200 bg-white p-5"><legend className="px-2 font-bold">Identitas & kontak</legend><Field name="organizationName" label="Nama EO / komunitas" defaultValue={profile.organizationName}/><Field name="contactName" label="Penanggung jawab" defaultValue={profile.contactName}/><Field name="phone" label="WhatsApp" defaultValue={profile.phone}/><Field name="city" label="Kota" defaultValue={profile.city}/><p className="text-xs text-slate-500">Status verifikasi: <strong>{profile.status}</strong></p></fieldset><fieldset className="grid gap-4 border border-slate-200 bg-white p-5"><legend className="px-2 font-bold">Rekening pencairan</legend><Field name="bankName" label="Nama bank" defaultValue={profile.bankName ?? ''}/><Field name="bankAccountName" label="Nama pemilik rekening" defaultValue={profile.bankAccountName ?? ''}/><Field name="bankAccountNumber" label="Nomor rekening" defaultValue={profile.bankAccountNumber ?? ''}/><Field name="eWalletProvider" label="Provider e-wallet" defaultValue={profile.eWalletProvider ?? ''}/><Field name="eWalletAccount" label="Nomor e-wallet" defaultValue={profile.eWalletAccount ?? ''}/><p className="text-xs leading-5 text-amber-800">Informasi rekening hanya dapat dikelola oleh akun EO dan admin berwenang.</p></fieldset>{message && <p role="status" className="text-sm text-slate-700 lg:col-span-2">{message}</p>}<button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white disabled:opacity-60 lg:col-span-2"><Save size={16}/>{busy ? 'Menyimpan...' : 'Simpan profil'}</button></form></section>;
}
function Field({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) { return <label className="block text-sm font-semibold">{label}<input name={name} defaultValue={defaultValue} className={input}/></label>; }

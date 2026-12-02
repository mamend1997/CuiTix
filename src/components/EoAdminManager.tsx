'use client';

import { useEffect, useState } from 'react';
import { Copy, Eye, EyeOff, Plus, RefreshCw, Save, Search, UserRound } from 'lucide-react';

 type OrganizerRow = {
  id: string; eoName: string; contactPerson: string; city: string; phone: string; status: 'APPROVED' | 'PENDING_VERIFICATION' | 'SUSPENDED'; isActive: boolean;
  bankName: string | null; bankAccountNumber: string | null; bankAccountName: string | null; platformFeePercent: number | null; notes: string | null; eventCount: number;
  user: { id: string; fullName: string; phone: string; email: string | null; isActive: boolean };
};

const blank = { fullName: '', phone: '', email: '', password: '', eoName: '', contactPerson: '', city: '', status: 'APPROVED', bankName: '', bankAccountNumber: '', bankAccountName: '', platformFeePercent: '0', notes: '' };

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%';
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export default function EoAdminManager() {
  const [rows, setRows] = useState<OrganizerRow[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OrganizerRow | null>(null);
  const [form, setForm] = useState(blank);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [credentials, setCredentials] = useState<{ eoName: string; phone: string; initialPassword: string } | null>(null);

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    const response = await fetch(`/api/admin/eo?${params}`);
    const result = await response.json();
    if (response.ok) setRows(result.data);
  }

  useEffect(() => { load(); }, [statusFilter]);

  function openCreate() {
    setEditing(null); setForm({ ...blank, password: generatePassword() }); setCredentials(null); setMessage(''); setModalOpen(true);
  }

  function openEdit(row: OrganizerRow) {
    setEditing(row); setCredentials(null); setMessage('');
    setForm({
      fullName: row.user.fullName, phone: row.phone, email: row.user.email || '', password: '', eoName: row.eoName,
      contactPerson: row.contactPerson, city: row.city, status: row.status, bankName: row.bankName || '',
      bankAccountNumber: row.bankAccountNumber || '', bankAccountName: row.bankAccountName || '',
      platformFeePercent: String(row.platformFeePercent ?? 0), notes: row.notes || ''
    });
    setModalOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(''); setCredentials(null);
    try {
      if (editing) {
        const body = {
          fullName: form.fullName, phone: form.phone, email: form.email,
          isActive: editing.isActive, status: form.status, eoName: form.eoName, contactPerson: form.contactPerson,
          city: form.city, bankName: form.bankName, bankAccountNumber: form.bankAccountNumber,
          bankAccountName: form.bankAccountName, platformFeePercent: Number(form.platformFeePercent), notes: form.notes,
          ...(form.password ? { password: form.password } : {})
        };
        const response = await fetch(`/api/admin/eo/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Perubahan EO gagal disimpan.');
        setMessage('Perubahan EO berhasil disimpan.');
        if (result.credentials) setCredentials({ eoName: form.eoName, phone: result.credentials.phone, initialPassword: result.credentials.initialPassword });
        await load();
      } else {
        const response = await fetch('/api/admin/eo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          fullName: form.fullName, phone: form.phone, email: form.email || undefined, password: form.password,
          eoName: form.eoName, contactPerson: form.contactPerson || form.fullName, city: form.city, status: form.status,
          bankName: form.bankName || undefined, bankAccountNumber: form.bankAccountNumber || undefined,
          bankAccountName: form.bankAccountName || undefined, platformFeePercent: Number(form.platformFeePercent), notes: form.notes || undefined
        }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Akun EO gagal dibuat.');
        setCredentials(result.credentials); setMessage(result.message);
        await load();
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Terjadi kesalahan.'); }
    finally { setBusy(false); }
  }

  async function setActive(row: OrganizerRow, isActive: boolean) {
    const response = await fetch(`/api/admin/eo/${row.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive }) });
    if (response.ok) await load();
  }

  async function copyCredentials() {
    if (!credentials) return;
    await navigator.clipboard.writeText(`CuiTix - Akun Event Organizer\nNama EO: ${credentials.eoName}\nNomor WhatsApp Login: ${credentials.phone}\nKata Sandi: ${credentials.initialPassword}`);
    setMessage('Informasi akun berhasil disalin.');
  }

  return <section className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Administrator</p><h1 className="mt-1 text-2xl font-extrabold">Manajemen EO</h1></div><button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white"><Plus size={17}/>Tambah Akun EO</button></header>
    <div className="flex flex-wrap gap-3 rounded-md border border-slate-200 bg-white p-3"><label className="flex min-w-64 flex-1 items-center gap-2 rounded border border-slate-300 px-3"><Search size={16} className="text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && load()} placeholder="Cari nama EO, kontak, atau WhatsApp" className="h-10 min-w-0 flex-1 text-sm outline-none"/></label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded border border-slate-300 px-3 text-sm"><option value="">Semua status</option><option value="APPROVED">Disetujui</option><option value="PENDING_VERIFICATION">Menunggu</option><option value="SUSPENDED">Ditangguhkan</option></select><button type="button" onClick={load} className="grid h-10 w-10 place-items-center rounded border border-slate-300"><RefreshCw size={16}/></button></div>
    {message && <p role="status" className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</p>}
    <div className="overflow-x-auto rounded-md border border-slate-200 bg-white"><table className="w-full min-w-[980px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">EO / Akun</th><th>Kontak</th><th>Kota</th><th>Status EO</th><th>Akun</th><th>Lomba</th><th>Aksi</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id} className="border-t"><td className="p-4"><p className="font-bold">{row.eoName}</p><p className="mt-1 text-xs text-slate-500">{row.user.fullName}</p></td><td><p>{row.phone}</p><p className="mt-1 text-xs text-slate-500">{row.user.email || '-'}</p></td><td>{row.city}</td><td><span className={`rounded px-2 py-1 text-xs font-bold ${row.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : row.status === 'SUSPENDED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{row.status === 'APPROVED' ? 'Disetujui' : row.status === 'SUSPENDED' ? 'Ditangguhkan' : 'Menunggu'}</span></td><td><span className={`text-xs font-bold ${row.isActive ? 'text-emerald-700' : 'text-red-700'}`}>{row.isActive ? 'Aktif' : 'Suspended'}</span></td><td>{row.eventCount}</td><td><div className="flex gap-2"><button type="button" onClick={() => openEdit(row)} className="rounded border border-slate-300 px-3 py-2 text-xs font-bold">Edit / Sandi</button><button type="button" onClick={() => setActive(row, !row.isActive)} className={`rounded px-3 py-2 text-xs font-bold ${row.isActive ? 'border border-red-300 text-red-700' : 'bg-emerald-700 text-white'}`}>{row.isActive ? 'Suspend' : 'Aktifkan'}</button></div></td></tr>)}</tbody></table>{rows.length === 0 && <p className="p-8 text-center text-sm text-slate-500">Belum ada akun EO.</p>}</div>

    {modalOpen && <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-slate-950/50 p-4"><form onSubmit={submit} className="my-4 w-full max-w-3xl rounded-md bg-white p-5 shadow-xl"><div className="flex items-start justify-between"><div><p className="text-xs font-bold text-blue-700">{editing ? 'Edit akun EO' : 'Akun EO baru'}</p><h2 className="mt-1 text-xl font-extrabold">{editing ? editing.eoName : 'Tambah Akun EO'}</h2></div><button type="button" onClick={() => setModalOpen(false)} className="h-9 w-9 rounded text-slate-500 hover:bg-slate-100">×</button></div>
      {credentials && <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 p-4"><p className="font-bold text-emerald-900">Ringkasan Kredensial EO</p><div className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><p><span className="text-slate-500">Nama EO:</span> <strong>{credentials.eoName}</strong></p><p><span className="text-slate-500">WhatsApp:</span> <strong>{credentials.phone}</strong></p><p className="sm:col-span-2"><span className="text-slate-500">Kata Sandi:</span> <strong>{credentials.initialPassword}</strong></p></div><button type="button" onClick={copyCredentials} className="mt-3 inline-flex items-center gap-2 rounded border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-800"><Copy size={15}/>Salin Info Akun</button></div>}
      <div className="mt-5 grid gap-4 md:grid-cols-2"><Field label="Nama Lengkap" value={form.fullName} onChange={(value) => setForm({ ...form, fullName: value })}/><Field label="Nomor WhatsApp" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })}/><Field label="Email (opsional)" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })}/><label className="text-sm font-semibold">Kata Sandi Awal<div className="mt-1 flex gap-2"><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength={8} required={!editing} className="h-10 min-w-0 flex-1 rounded border border-slate-300 px-3 font-normal"/><button type="button" onClick={() => setShowPassword((value) => !value)} className="grid h-10 w-10 place-items-center rounded border border-slate-300">{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button><button type="button" onClick={() => setForm({ ...form, password: generatePassword() })} className="h-10 rounded border border-slate-300 px-3 text-xs font-bold">Acak</button></div></label><Field label="Nama EO / Penyelenggara" value={form.eoName} onChange={(value) => setForm({ ...form, eoName: value })}/><Field label="Nama Penanggung Jawab" value={form.contactPerson} onChange={(value) => setForm({ ...form, contactPerson: value })}/><Field label="Kota" value={form.city} onChange={(value) => setForm({ ...form, city: value })}/><label className="text-sm font-semibold">Status awal<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="mt-1 h-10 w-full rounded border border-slate-300 px-3"><option value="APPROVED">APPROVED</option><option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option><option value="SUSPENDED">SUSPENDED</option></select></label><Field label="Bank (opsional)" value={form.bankName} onChange={(value) => setForm({ ...form, bankName: value })}/><Field label="Nomor Rekening (opsional)" value={form.bankAccountNumber} onChange={(value) => setForm({ ...form, bankAccountNumber: value })}/><Field label="Nama Pemilik Rekening (opsional)" value={form.bankAccountName} onChange={(value) => setForm({ ...form, bankAccountName: value })}/><Field label="Komisi Platform % (opsional)" type="number" value={form.platformFeePercent} onChange={(value) => setForm({ ...form, platformFeePercent: value })}/><label className="text-sm font-semibold md:col-span-2">Catatan Admin<textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} rows={3} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 font-normal"/></label></div>
      {message && <p className="mt-4 text-sm text-red-700">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setModalOpen(false)} className="rounded border border-slate-300 px-4 py-2.5 text-sm font-bold">Tutup</button><button disabled={busy} className="inline-flex items-center gap-2 rounded bg-[#0038A8] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"><Save size={16}/>{busy ? 'Memproses...' : editing ? 'Simpan Perubahan' : 'Buat Akun EO'}</button></div>
    </form></div>}
  </section>;
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="text-sm font-semibold">{label}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={label !== 'Email (opsional)' && label !== 'Nama Penanggung Jawab' && label !== 'Bank (opsional)' && label !== 'Nomor Rekening (opsional)' && label !== 'Nama Pemilik Rekening (opsional)' && label !== 'Komisi Platform % (opsional)'} className="mt-1 h-10 w-full rounded border border-slate-300 px-3 font-normal"/></label>;
}

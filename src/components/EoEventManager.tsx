'use client';

import { FormEvent, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
type TicketClassDraft = { id?: string; className: string; birdType: string; price: string; totalQuota: string; maxPerUser: string; gantanganMode: 'AUTO_RANDOM' | 'SELECT_NUMBER' };
type EoEvent = { id: string; title: string; slug: string; description: string; category: string; city: string; venue: string; address: string; googleMapsEmbed?: string | null; posterUrl?: string | null; startAt: string | Date; startTime?: string | null; status: string; categories: Array<{ id: string; name: string; birdType: string; price: number; quota: number; totalQuota: number; sold: number; held: number; maxPerUser: number; maxPerBooking: number; gantanganMode: 'AUTO_RANDOM' | 'SELECT_NUMBER' }> };
const blankClass = (): TicketClassDraft => ({ className: '', birdType: 'Murai Batu', price: '', totalQuota: '', maxPerUser: '4', gantanganMode: 'AUTO_RANDOM' });
const field = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-blue-700';

export function EoEventManager({ initialEvents, canManage }: { initialEvents: EoEvent[]; canManage: boolean }) {
  const [events, setEvents] = useState(initialEvents);
  const [editing, setEditing] = useState<EoEvent | null>(null);
  const [classes, setClasses] = useState<TicketClassDraft[]>([blankClass()]);
  const [poster, setPoster] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');

  function uploadPoster(file?: File) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setMessage('Poster maksimal 4 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = async () => {
        if (Math.abs(image.naturalWidth / image.naturalHeight - 16 / 9) > 0.04) { setMessage('Poster harus memiliki rasio 16:9.'); return; }
        setMessage('Mengunggah poster...');
        const form = new FormData(); form.append('file', file);
        const response = await fetch('/api/uploads', { method: 'POST', body: form });
        const result = await response.json();
        if (!response.ok) { setMessage(result.error || 'Upload poster gagal.'); return; }
        setPoster(result.url); setMessage('Poster tersimpan.');
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!canManage) return;
    setBusy(true); setMessage('');
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? '');
    const body = {
      ...(editing ? { id: editing.id } : {}), title: value('title'), slug: value('slug'), category: value('category'), city: value('city'), venue: value('venue'), address: value('address'), description: value('description'),
      googleMapsEmbed: value('googleMapsEmbed'), posterUrl: poster || value('posterUrl'), eventDate: value('eventDate'), startTime: value('startTime'), status: value('status'),
      classes: classes.map((item) => ({ ...item, price: Number(item.price), totalQuota: Number(item.totalQuota), maxPerUser: Number(item.maxPerUser) }))
    };
    const response = await fetch('/api/eo/events', { method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error || 'Perubahan tidak berhasil disimpan.'); setBusy(false); return; }
    window.location.reload();
  }

  function editEvent(event: EoEvent) {
    setEditing(event); setPoster('');
    setClasses(event.categories.map((item) => ({ id: item.id, className: item.name, birdType: item.birdType, price: String(item.price), totalQuota: String(item.totalQuota || item.quota), maxPerUser: String(item.maxPerUser || item.maxPerBooking), gantanganMode: item.gantanganMode })));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function changeStatus(event: EoEvent) {
    const status = event.status === 'PUBLISHED' ? 'PAUSED' : event.status === 'PENDING_REVIEW' ? 'DRAFT' : event.status === 'DRAFT' ? 'PENDING_REVIEW' : 'CLOSED';
    const response = await fetch('/api/eo/events', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: event.id, status }) });
    if (response.ok) window.location.reload();
    else setMessage((await response.json()).error || 'Status tidak dapat diubah.');
  }

  async function removeEvent(event: EoEvent) {
    if (!window.confirm(`Arsipkan/hapus lomba "${event.title}"?`)) return;
    const response = await fetch('/api/eo/events', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: event.id }) });
    if (response.ok) window.location.reload();
    else setMessage((await response.json()).error || 'Event tidak dapat dihapus.');
  }

  const visible = events.filter((event) => `${event.title} ${event.city} ${event.status}`.toLowerCase().includes(filter.toLowerCase()));
  return <section className="space-y-6"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Pengelolaan acara</p><h1 className="mt-1 text-2xl font-extrabold">Lomba & Kelas Gantangan</h1></div><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Cari lomba atau kota" className="rounded border border-slate-300 px-3 py-2 text-sm"/></header>
    {!canManage && <p className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Fitur pengelolaan aktif setelah akun EO disetujui.</p>}
    {message && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</p>}
    {canManage && <form key={editing?.id ?? 'new'} onSubmit={saveEvent} className="grid gap-4 border border-slate-200 bg-white p-5 md:grid-cols-2"><h2 className="font-bold md:col-span-2">{editing ? 'Edit lomba' : 'Buat lomba baru'}</h2>
      <Field name="title" label="Judul lomba" required defaultValue={editing?.title}/><Field name="slug" label="Slug URL" required defaultValue={editing?.slug}/><Field name="category" label="Kategori lomba" required defaultValue={editing?.category}/><Field name="city" label="Kota" required defaultValue={editing?.city}/><Field name="venue" label="Lapangan / venue" required defaultValue={editing?.venue}/><Field name="address" label="Alamat" defaultValue={editing?.address}/><Field name="eventDate" label="Tanggal" type="date" required defaultValue={editing?.startAt ? new Date(editing.startAt).toISOString().slice(0, 10) : ''}/><Field name="startTime" label="Jam mulai" type="time" required defaultValue={editing?.startTime ?? new Date(editing?.startAt ?? Date.now()).toTimeString().slice(0, 5)}/><Field name="googleMapsEmbed" label="URL embed Google Maps" defaultValue={editing?.googleMapsEmbed ?? ''}/>
      <div><Field name="posterUrl" label="URL poster (opsional jika upload)" type="url" defaultValue={editing?.posterUrl ?? ''}/><input type="file" accept="image/*" onChange={(event) => uploadPoster(event.target.files?.[0])} className="mt-2 block w-full text-xs"/><p className="mt-1 text-[11px] text-slate-500">JPEG/PNG maksimal 4 MB, wajib 16:9.</p>{(poster || editing?.posterUrl) && <img src={poster || editing?.posterUrl!} alt="Preview poster lomba" className="mt-2 aspect-video w-48 object-cover"/>}</div>
      <label className="block text-sm font-semibold">Status<select name="status" defaultValue={editing?.status ?? 'DRAFT'} className={field}><option value="DRAFT">Simpan draf</option><option value="PENDING_REVIEW">Kirim untuk review publikasi</option><option value="PUBLISHED">Tayang (dikelola admin)</option><option value="PAUSED">Jeda penjualan</option><option value="SOLD_OUT">Kuota habis (dikelola sistem)</option><option value="CLOSED">Tutup lomba</option></select></label>
      <label className="block text-sm font-semibold md:col-span-2">Aturan lomba / hadiah<textarea name="description" rows={3} required defaultValue={editing?.description ?? ''} className={field}/></label>
      <div className="space-y-3 md:col-span-2"><div className="flex items-center justify-between"><h3 className="font-bold">Kelas & kuota gantangan</h3><button type="button" onClick={() => setClasses([...classes, blankClass()])} className="inline-flex items-center gap-1 text-sm font-bold text-blue-800"><Plus size={16}/> Tambah kelas</button></div>{classes.map((ticketClass, index) => <div key={index} className="grid gap-3 border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-3"><input required aria-label="Nama kelas" placeholder="Nama kelas" value={ticketClass.className} onChange={(event) => setClasses(classes.map((item, row) => row === index ? { ...item, className: event.target.value } : item))} className={field}/><input required aria-label="Jenis burung" placeholder="Jenis burung" value={ticketClass.birdType} onChange={(event) => setClasses(classes.map((item, row) => row === index ? { ...item, birdType: event.target.value } : item))} className={field}/><input required min="0" type="number" aria-label="Harga" placeholder="Harga tiket" value={ticketClass.price} onChange={(event) => setClasses(classes.map((item, row) => row === index ? { ...item, price: event.target.value } : item))} className={field}/><input required min="1" type="number" aria-label="Kuota" placeholder="Kuota total" value={ticketClass.totalQuota} onChange={(event) => setClasses(classes.map((item, row) => row === index ? { ...item, totalQuota: event.target.value } : item))} className={field}/><input required min="1" max="20" type="number" aria-label="Batas per transaksi" placeholder="Maks. tiket/transaksi" value={ticketClass.maxPerUser} onChange={(event) => setClasses(classes.map((item, row) => row === index ? { ...item, maxPerUser: event.target.value } : item))} className={field}/><select aria-label="Mode nomor gantangan" value={ticketClass.gantanganMode} onChange={(event) => setClasses(classes.map((item, row) => row === index ? { ...item, gantanganMode: event.target.value as TicketClassDraft['gantanganMode'] } : item))} className={field}><option value="AUTO_RANDOM">Nomor otomatis acak</option><option value="SELECT_NUMBER">Pilih nomor</option></select>{classes.length > 1 && <button type="button" onClick={() => setClasses(classes.filter((_, row) => row !== index))} className="text-left text-xs font-bold text-red-700">Hapus kelas</button>}</div>)}</div>
      <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white disabled:opacity-60 md:col-span-2"><Save size={16}/>{busy ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Simpan lomba'}</button>{editing && <button type="button" onClick={() => { setEditing(null); setPoster(''); setClasses([blankClass()]); }} className="text-sm font-bold text-slate-600">Batal edit</button>}
    </form>}
    <div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[980px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Lomba</th><th>Tanggal</th><th>Kelas & kuota</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{visible.map((event) => <tr key={event.id} className="border-t align-top"><td className="p-4 font-bold">{event.title}<small className="mt-1 block font-normal text-slate-500">{event.city} · {event.venue}</small></td><td>{new Date(event.startAt).toLocaleDateString('id-ID')}<small className="block text-slate-500">{event.startTime ?? ''}</small></td><td>{event.categories.map((item) => <p key={item.id} className="mb-1 text-xs"><strong>{item.name}</strong><br/>Tersedia {Math.max(0, item.quota - item.sold - item.held)} · Hold {item.held} · Paid {item.sold}</p>)}</td><td><span className="text-xs font-bold">{event.status}</span></td><td><div className="flex flex-wrap gap-3">{canManage && <><button onClick={() => editEvent(event)} className="font-bold text-blue-800">Edit</button><button onClick={() => changeStatus(event)} className="font-bold text-blue-800">{event.status === 'PUBLISHED' ? 'Jeda jualan' : event.status === 'PAUSED' || event.status === 'CLOSED' ? 'Ajukan buka' : event.status === 'PENDING_REVIEW' ? 'Tarik review' : 'Kirim review'}</button><button onClick={() => removeEvent(event)} aria-label="Arsipkan lomba" className="text-red-700"><Trash2 size={16}/></button></>}</div></td></tr>)}{!visible.length && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Belum ada lomba.</td></tr>}</tbody></table></div>
  </section>;
}

function Field({ name, label, type = 'text', required = false, defaultValue = '' }: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string }) {
  return <label className="block text-sm font-semibold">{label}<input name={name} type={type} required={required} defaultValue={defaultValue} className={field}/></label>;
}

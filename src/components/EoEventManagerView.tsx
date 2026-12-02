'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Pause, Pencil, Play, Plus, RotateCcw, Save, Send, Trash2 } from 'lucide-react';

type TicketClassDraft = { id?: string; className: string; birdType: string; price: string; totalQuota: string; maxPerUser: string; gantanganMode: 'AUTO_RANDOM' | 'SELECT_NUMBER' };
type EoEvent = {
  id: string; title: string; slug: string; description: string; category: string; city: string; venue: string; address: string;
  googleMapsEmbed?: string | null; posterUrl?: string | null; supportingImageUrls: string[]; facilities: string[];
  termsAndConditions?: string | null; startAt: string | Date; startTime?: string | null; status: string;
  categories: Array<{ id: string; name: string; birdType: string; price: number; quota: number; totalQuota: number; sold: number; held: number; maxPerUser: number; maxPerBooking: number; gantanganMode: 'AUTO_RANDOM' | 'SELECT_NUMBER' }>;
};

const blankClass = (): TicketClassDraft => ({ className: '', birdType: 'Murai Batu', price: '', totalQuota: '', maxPerUser: '4', gantanganMode: 'AUTO_RANDOM' });
const field = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-blue-700';
const rupiah = new Intl.NumberFormat('id-ID');
const formatPrice = (value: string | number) => rupiah.format(Number(String(value).replace(/\D/g, '')) || 0);
const parsePrice = (value: string) => Number(value.replace(/\D/g, '')) || 0;

export function EoEventManagerView({ initialEvents, canManage, initialFormOpen = false }: { initialEvents: EoEvent[]; canManage: boolean; initialFormOpen?: boolean }) {
  const [events] = useState(initialEvents);
  const [editing, setEditing] = useState<EoEvent | null>(null);
  const [showForm, setShowForm] = useState(initialFormOpen);
  const [classes, setClasses] = useState<TicketClassDraft[]>([blankClass()]);
  const [facilities, setFacilities] = useState(['', '', '']);
  const [poster, setPoster] = useState('');
  const [supportingImages, setSupportingImages] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filter, setFilter] = useState('');

  async function uploadImage(file: File) {
    const form = new FormData();
    form.append('file', file);
    const response = await fetch('/api/uploads', { method: 'POST', body: form });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Upload gambar gagal.');
    return String(result.url);
  }

  async function uploadPoster(file?: File) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setMessage('Banner utama maksimal 4 MB.'); return; }
    const source = URL.createObjectURL(file);
    try {
      const ratio = await new Promise<number>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image.naturalWidth / image.naturalHeight);
        image.onerror = () => reject(new Error('File gambar tidak valid.'));
        image.src = source;
      });
      if (Math.abs(ratio - 16 / 9) > 0.04) { setMessage('Banner utama harus memiliki rasio 16:9.'); return; }
      setUploading(true);
      setMessage('Mengunggah banner utama...');
      setPoster(await uploadImage(file));
      setMessage('Banner utama tersimpan.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload banner gagal.');
    } finally {
      URL.revokeObjectURL(source);
      setUploading(false);
    }
  }

  async function uploadSupportingImages(files?: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (supportingImages.length + selected.length > 8) { setMessage('Maksimal 8 foto pendukung.'); return; }
    setUploading(true);
    setMessage('Mengunggah foto pendukung...');
    try {
      const uploaded: string[] = [];
      for (const file of selected) {
        if (file.size > 4 * 1024 * 1024) throw new Error('Setiap foto pendukung maksimal 4 MB.');
        uploaded.push(await uploadImage(file));
      }
      setSupportingImages((current) => [...current, ...uploaded]);
      setMessage('Foto pendukung tersimpan.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload foto pendukung gagal.');
    } finally {
      setUploading(false);
    }
  }

  function updateClass(index: number, patch: Partial<TicketClassDraft>) {
    setClasses((current) => current.map((item, row) => row === index ? { ...item, ...patch } : item));
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage) return;
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? '');
    const posterUrl = poster || value('posterUrl');
    if (!posterUrl) {
      setMessage('Isi URL banner utama atau unggah file banner.');
      setBusy(false);
      return;
    }
    const body = {
      ...(editing ? { id: editing.id } : {}), title: value('title'), category: value('category'), city: value('city'),
      venue: value('venue'), address: value('address'), description: value('description'), googleMapsEmbed: value('googleMapsEmbed'),
      posterUrl, supportingImageUrls: supportingImages,
      facilities: facilities.map((item) => item.trim()).filter(Boolean), termsAndConditions: value('termsAndConditions'),
      eventDate: value('eventDate'), startTime: value('startTime'), status: value('status'),
      classes: classes.map((item) => ({ ...item, price: parsePrice(item.price), totalQuota: Number(item.totalQuota), maxPerUser: Number(item.maxPerUser) }))
    };
    const response = await fetch('/api/eo/events', { method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error || 'Perubahan tidak berhasil disimpan.'); setBusy(false); return; }
    window.location.assign('/eo/events');
  }

  function editEvent(event: EoEvent) {
    setEditing(event);
    setPoster('');
    setSupportingImages(event.supportingImageUrls ?? []);
    setFacilities(event.facilities?.length ? event.facilities : ['', '', '']);
    setClasses(event.categories.map((item) => ({ id: item.id, className: item.name, birdType: item.birdType, price: formatPrice(item.price), totalQuota: String(item.totalQuota || item.quota), maxPerUser: String(item.maxPerUser || item.maxPerBooking), gantanganMode: item.gantanganMode })));
    setShowForm(true);
    setMessage('');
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
  const actionText = (event: EoEvent) => event.status === 'PUBLISHED' ? 'Jeda penjualan' : event.status === 'PENDING_REVIEW' ? 'Tarik review' : event.status === 'DRAFT' ? 'Kirim review' : 'Ajukan buka';

  return <section className="space-y-6">
    {showForm ? <>
      <header className="flex items-center justify-between gap-4"><h1 className="text-2xl font-extrabold">{editing ? 'Edit lomba' : 'Buat lomba baru'}</h1><button type="button" onClick={() => window.location.assign('/eo/events')} className="inline-flex items-center gap-2 text-sm font-bold text-slate-600"><ArrowLeft size={17}/> Kembali</button></header>
      {message && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</p>}
      {canManage && <form key={editing?.id ?? 'new'} onSubmit={saveEvent} className="grid gap-4 border border-slate-200 bg-white p-5 md:grid-cols-2">
        <Field name="title" label="Judul lomba" required defaultValue={editing?.title}/><Field name="category" label="Kategori lomba" required defaultValue={editing?.category}/>
        <Field name="city" label="Kota" required defaultValue={editing?.city}/><Field name="venue" label="Lapangan / venue" required defaultValue={editing?.venue}/>
        <Field name="address" label="Alamat" defaultValue={editing?.address}/><Field name="eventDate" label="Tanggal" type="date" required defaultValue={editing?.startAt ? new Date(editing.startAt).toISOString().slice(0, 10) : ''}/>
        <Field name="startTime" label="Jam mulai" type="time" required defaultValue={editing?.startTime ?? new Date(editing?.startAt ?? Date.now()).toTimeString().slice(0, 5)}/><Field name="googleMapsEmbed" label="URL embed Google Maps" defaultValue={editing?.googleMapsEmbed ?? ''}/>

        <div><Field name="posterUrl" label="URL banner utama (opsional jika upload)" type="url" defaultValue={editing?.posterUrl ?? ''}/><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { void uploadPoster(event.target.files?.[0]); }} className="mt-2 block w-full text-xs"/><p className="mt-1 text-[11px] text-slate-500">PNG, JPEG, atau WebP maksimal 4 MB, rasio 16:9.</p>{(poster || editing?.posterUrl) && <img src={poster || editing?.posterUrl!} alt="Preview banner utama" className="mt-2 aspect-video w-48 object-cover"/>}</div>
        <div><label className="block text-sm font-semibold">Upload foto pendukung</label><input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(event) => { void uploadSupportingImages(event.target.files); event.currentTarget.value = ''; }} className="mt-2 block w-full text-xs"/><p className="mt-1 text-[11px] text-slate-500">Maksimal 8 foto, masing-masing 4 MB.</p>{!!supportingImages.length && <div className="mt-3 flex flex-wrap gap-2">{supportingImages.map((url, index) => <div key={`${url}-${index}`} className="relative"><img src={url} alt={`Foto pendukung ${index + 1}`} className="h-20 w-28 object-cover"/><button type="button" aria-label={`Hapus foto pendukung ${index + 1}`} onClick={() => setSupportingImages(supportingImages.filter((_, row) => row !== index))} className="absolute right-1 top-1 bg-white p-1 text-red-700"><Trash2 size={14}/></button></div>)}</div>}</div>

        <label className="block text-sm font-semibold">Status<select name="status" defaultValue={editing?.status ?? 'DRAFT'} className={field}><option value="DRAFT">Simpan draf</option><option value="PENDING_REVIEW">Kirim untuk review publikasi</option>{editing && !['DRAFT', 'PENDING_REVIEW'].includes(editing.status) && <option value={editing.status}>{editing.status}</option>}</select></label>
        <label className="block text-sm font-semibold md:col-span-2">Deskripsi<textarea name="description" rows={4} required defaultValue={editing?.description ?? ''} className={field}/></label>

        <div className="space-y-3 md:col-span-2"><div className="flex items-center justify-between"><h2 className="font-bold">Fasilitas</h2><button type="button" onClick={() => setFacilities([...facilities, ''])} className="inline-flex items-center gap-1 text-sm font-bold text-blue-800"><Plus size={16}/> Tambah fasilitas</button></div>{facilities.map((facility, index) => <div key={index} className="flex gap-2"><input aria-label={`Fasilitas ${index + 1}`} placeholder={`Fasilitas ${index + 1}`} value={facility} onChange={(event) => setFacilities(facilities.map((item, row) => row === index ? event.target.value : item))} className={field}/><button type="button" aria-label={`Hapus fasilitas ${index + 1}`} onClick={() => setFacilities(facilities.filter((_, row) => row !== index))} className="px-2 text-red-700"><Trash2 size={17}/></button></div>)}</div>
        <label className="block text-sm font-semibold md:col-span-2">Syarat & ketentuan<textarea name="termsAndConditions" rows={4} defaultValue={editing?.termsAndConditions ?? ''} className={field}/></label>

        <div className="space-y-3 md:col-span-2"><div className="flex items-center justify-between"><h2 className="font-bold">Kelas & kuota gantangan</h2><button type="button" onClick={() => setClasses([...classes, blankClass()])} className="inline-flex items-center gap-1 text-sm font-bold text-blue-800"><Plus size={16}/> Tambah kelas</button></div>{classes.map((ticketClass, index) => <div key={index} className="grid gap-3 border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
          <input required aria-label="Nama kelas" placeholder="Nama kelas" value={ticketClass.className} onChange={(event) => updateClass(index, { className: event.target.value })} className={field}/><input required aria-label="Jenis burung" placeholder="Jenis burung" value={ticketClass.birdType} onChange={(event) => updateClass(index, { birdType: event.target.value })} className={field}/>
          <label className="block text-sm font-semibold">Harga tiket<div className="mt-1 flex items-center rounded border border-slate-300 focus-within:border-blue-700"><span className="pl-3 text-sm text-slate-500">Rp</span><input required min="0" inputMode="numeric" aria-label="Harga tiket" placeholder="5.000.000" value={ticketClass.price} onChange={(event) => updateClass(index, { price: formatPrice(event.target.value) })} className="w-full bg-transparent px-3 py-2 text-sm font-normal outline-none"/></div></label>
          <input required min="1" type="number" aria-label="Kuota" placeholder="Kuota total" value={ticketClass.totalQuota} onChange={(event) => updateClass(index, { totalQuota: event.target.value })} className={field}/><input required min="1" max="20" type="number" aria-label="Batas per transaksi" placeholder="Maks. tiket/transaksi" value={ticketClass.maxPerUser} onChange={(event) => updateClass(index, { maxPerUser: event.target.value })} className={field}/>
          <div className="flex gap-2"><select aria-label="Mode nomor gantangan" value={ticketClass.gantanganMode} onChange={(event) => updateClass(index, { gantanganMode: event.target.value as TicketClassDraft['gantanganMode'] })} className={field}><option value="AUTO_RANDOM">Nomor otomatis acak</option><option value="SELECT_NUMBER">Pilih nomor</option></select><button type="button" aria-label={`Hapus kelas ${index + 1}`} onClick={() => setClasses(classes.filter((_, row) => row !== index))} disabled={classes.length === 1} className="px-2 text-red-700 disabled:opacity-40"><Trash2 size={17}/></button></div>
        </div>)}</div>
        <button disabled={busy || uploading} className="inline-flex items-center justify-center gap-2 rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white disabled:opacity-60 md:col-span-2"><Save size={16}/>{busy ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Simpan lomba'}</button>
      </form>}
    </> : <>
      <header className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-2xl font-extrabold">Lomba & Kelas Gantangan</h1><div className="flex flex-wrap items-center gap-3"><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Cari lomba atau kota" className={field}/>{canManage && <Link href="/eo/events?create=1" className="inline-flex items-center gap-2 rounded bg-[#0038A8] px-4 py-2.5 text-sm font-bold text-white"><Plus size={17}/> Buat lomba baru</Link>}</div></header>
      {!canManage && <p className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Fitur pengelolaan aktif setelah akun EO disetujui.</p>}{message && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</p>}
      <div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Lomba</th><th>Tanggal</th><th>Kelas & kuota</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
        {visible.map((event) => <tr key={event.id} className="border-t align-top"><td className="p-4 font-bold">{event.title}<small className="mt-1 block font-normal text-slate-500">{event.city} · {event.venue}</small></td><td className="whitespace-nowrap">{new Date(event.startAt).toLocaleDateString('id-ID')}<small className="block text-slate-500">{event.startTime ?? ''}</small></td><td className="py-2">{event.categories.map((item) => <div key={item.id} className="mb-2 text-xs"><strong>{item.name}</strong><p>Rp {rupiah.format(item.price)}</p><p className="text-slate-500">Tersedia {Math.max(0, item.quota - item.sold - item.held)} · Hold {item.held} · Paid {item.sold}</p></div>)}</td><td><span className="text-xs font-bold">{event.status}</span></td><td><div className="flex items-center gap-2">{canManage && <>
          <button type="button" onClick={() => editEvent(event)} title="Edit lomba" aria-label={`Edit ${event.title}`} className="p-1 text-blue-800"><Pencil size={17}/></button>
          <button type="button" onClick={() => changeStatus(event)} title={actionText(event)} aria-label={actionText(event)} className="p-1 text-blue-800">{event.status === 'PUBLISHED' ? <Pause size={17}/> : event.status === 'PENDING_REVIEW' ? <RotateCcw size={17}/> : event.status === 'DRAFT' ? <Send size={17}/> : <Play size={17}/>}</button>
          <button type="button" onClick={() => removeEvent(event)} title="Arsipkan lomba" aria-label={`Arsipkan ${event.title}`} className="p-1 text-red-700"><Trash2 size={17}/></button>
        </>}</div></td></tr>)}
        {!visible.length && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Belum ada lomba.</td></tr>}
      </tbody></table></div>
    </>}
  </section>;
}

function Field({ name, label, type = 'text', required = false, defaultValue = '' }: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string }) {
  return <label className="block text-sm font-semibold">{label}<input name={name} type={type} required={required} defaultValue={defaultValue} className={field}/></label>;
}
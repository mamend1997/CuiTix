'use client';

import { useRef, useState } from 'react';
import { Plus, Save, Trash2, ExternalLink, Download } from 'lucide-react';

type Kind = 'events' | 'banners' | 'settings' | 'pages';
type TicketClassDraft = { className: string; birdType: string; price: string; totalQuota: string; maxPerUser: string; gantanganMode: 'AUTO_RANDOM' | 'SELECT_NUMBER' };
const blankClass = (): TicketClassDraft => ({ className: '', birdType: 'Murai Batu', price: '', totalQuota: '', maxPerUser: '4', gantanganMode: 'AUTO_RANDOM' });

export function AdminManager({ kind, initial }: { kind: Kind; initial: any }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [classes, setClasses] = useState<TicketClassDraft[]>([blankClass()]);
  const [pageSlug, setPageSlug] = useState(initial.pages?.[0]?.slug ?? 'tentang-kami');
  const [editing, setEditing] = useState<any>(null);
  const [bannerEditing, setBannerEditing] = useState<any>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [faviconPreview, setFaviconPreview] = useState('');

  function uploadImage(event: React.ChangeEvent<HTMLInputElement>, ratio: number) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setMessage('Ukuran gambar maksimal 4 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = async () => {
        if (ratio && Math.abs(image.naturalWidth / image.naturalHeight - ratio) > 0.04) {
          setMessage(`Rasio gambar harus ${ratio === 16 / 9 ? '16:9' : '21:9'}.`);
          return;
        }
        setMessage('Mengunggah gambar...');
        const upload = new FormData(); upload.append('file', file);
        const response = await fetch('/api/uploads', { method: 'POST', body: upload });
        const result = await response.json();
        if (!response.ok) { setMessage(result.error || 'Upload gambar gagal.'); return; }
        setImagePreview(result.url); setMessage('Gambar tersimpan.');
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function uploadFavicon(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setMessage('Ukuran favicon maksimal 4 MB.'); return; }
    setMessage('Mengunggah favicon...');
    const upload = new FormData(); upload.append('file', file);
    const response = await fetch('/api/uploads', { method: 'POST', body: upload });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error || 'Upload favicon gagal.'); return; }
    setFaviconPreview(result.url); setMessage('Favicon tersimpan.');
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? '');
    let body: Record<string, any> = {};
    if (kind === 'events') body = {
      id: value('id') || undefined, title: value('title'), slug: value('slug'), category: value('category'), city: value('city'), venue: value('venue'), address: value('address'), description: value('description'),
      posterUrl: imagePreview || value('posterUrl'), eventDate: value('eventDate'), startTime: value('startTime'), status: value('status'), isFeatured: form.get('isFeatured') === 'on',
      classes: classes.map((item) => ({ ...item, price: Number(item.price), totalQuota: Number(item.totalQuota), maxPerUser: Number(item.maxPerUser) }))
    };
    if (kind === 'banners') body = { id: value('id') || undefined, title: value('title'), imageUrl: imagePreview || value('imageUrl'), targetUrl: value('targetUrl'), order: Number(value('order')), isActive: form.get('isActive') === 'on' };
    if (kind === 'pages') body = { slug: value('slug'), title: value('title'), content: value('content') };
    if (kind === 'settings') body = {
      brandName: value('brandName'), tagline: value('tagline'), logoUrl: imagePreview || value('logoUrl'), faviconUrl: faviconPreview || settings.faviconUrl || '', primaryColor: value('primaryColor'), aboutDescription: value('aboutDescription'), contactEmail: value('contactEmail'), contactWhatsapp: value('contactWhatsapp'), address: value('address'), copyrightText: value('copyrightText'), metaDescription: value('metaDescription'),
      socialLinks: { instagram: value('instagram'), tiktok: value('tiktok'), youtube: value('youtube'), facebook: value('facebook') }, appStoreLinks: { googlePlay: value('googlePlay'), appStore: value('appStore') }, popularCities: value('popularCities'), announcementLinks: value('announcementLinks'), provider: value('provider'), paymentMode: value('paymentMode'), apiKey: value('apiKey'), serverKey: value('serverKey')
    };
    try {
      const response = await fetch(`/api/admin/${kind}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Perubahan gagal disimpan');
      setMessage('Perubahan berhasil disimpan.'); window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Terjadi kesalahan.'); }
    finally { setBusy(false); }
  }

  async function remove(resource: string, id: string) {
    if (!window.confirm('Hapus item ini?')) return;
    const response = await fetch(`/api/admin/${resource}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (response.ok) window.location.reload(); else setMessage('Item tidak dapat dihapus.');
  }

  async function toggleEvent(id: string, status: string) {
    const next = status === 'PUBLISHED' ? 'SOLD_OUT' : 'PUBLISHED';
    const response = await fetch('/api/admin/events', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: next }) });
    if (response.ok) window.location.reload();
  }

  async function toggleBanner(id: string, isActive: boolean) {
    const response = await fetch('/api/admin/banners', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, isActive: !isActive }) });
    if (response.ok) window.location.reload();
  }

  const title = { events: 'Manajemen Event & Kelas', banners: 'Banner Promo Beranda', settings: 'Pengaturan Tampilan & Brand', pages: 'Halaman & Konten Statis' }[kind];
  const settings = initial.settings ?? {};
  const gateway = initial.gateway ?? {};
  return <section className="space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">CMS CuiTix</p><h1 className="mt-1 text-2xl font-extrabold text-slate-950">{title}</h1></header>
    {message && <p role="status" className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</p>}
    {kind === 'events' && <>
      <form key={editing?.id ?? 'new-event'} onSubmit={submit} className="grid gap-4 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
        <input type="hidden" name="id" value={editing?.id ?? ''}/>
        <h2 className="text-base font-bold md:col-span-2">{editing ? 'Edit Event' : 'Tambah Event'}</h2>
        <Field name="title" label="Nama event" required defaultValue={editing?.title}/><Field name="slug" label="Slug URL" required defaultValue={editing?.slug}/>
        <Field name="category" label="Kategori" required defaultValue={editing?.eventCategory?.name ?? editing?.category}/><Field name="city" label="Kota" required defaultValue={editing?.city}/>
        <Field name="venue" label="Nama lokasi" required defaultValue={editing?.venueName ?? editing?.venue}/><Field name="address" label="Alamat" defaultValue={editing?.address}/><Field name="googleMapsEmbed" label="URL embed Google Maps" defaultValue={editing?.googleMapsEmbed ?? ''}/>
        <Field name="eventDate" label="Tanggal" type="date" required defaultValue={editing?.startAt ? new Date(editing.startAt).toISOString().slice(0, 10) : ''}/><Field name="startTime" label="Waktu mulai" type="time" required defaultValue={editing?.startTime ?? ''}/>
        <div><Field name="posterUrl" label="URL poster (16:9)" type="url" defaultValue={editing?.bannerUrl ?? editing?.posterUrl ?? ''}/><input type="file" accept="image/*" onChange={(event) => uploadImage(event, 16 / 9)} className="mt-2 block w-full text-xs"/><p className="mt-1 text-[11px] text-slate-500">Upload maksimal 4 MB, rasio 16:9.</p>{(imagePreview || editing?.bannerUrl || editing?.posterUrl) && <img src={imagePreview || editing?.bannerUrl || editing?.posterUrl} alt="Preview poster" className="mt-2 aspect-video w-48 object-cover"/>}</div>
        <label className="text-sm font-semibold">Status<select name="status" defaultValue={editing?.status ?? 'DRAFT'} className={inputClass}><option value="DRAFT">Draft</option><option value="PUBLISHED">Publish</option><option value="SOLD_OUT">Tutup penjualan</option><option value="ENDED">Selesai</option></select></label>
        <label className="text-sm font-semibold md:col-span-2">Deskripsi / aturan lomba<textarea name="description" rows={3} defaultValue={editing?.description ?? ''} className={inputClass} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isFeatured" defaultChecked={editing?.isFeatured ?? false}/> Tampilkan sebagai event unggulan</label>
        <div className="space-y-3 md:col-span-2"><div className="flex items-center justify-between"><h3 className="font-bold">Kelas gantangan</h3><button type="button" onClick={() => setClasses([...classes, blankClass()])} className="inline-flex items-center gap-1 text-sm font-bold text-blue-800"><Plus size={16}/> Tambah Kelas Lomba</button></div>
          {classes.map((item, index) => <div key={index} className="grid gap-3 rounded border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
            <input aria-label="Nama kelas" placeholder="Nama kelas" value={item.className} onChange={(e) => setClasses(classes.map((v, i) => i === index ? { ...v, className: e.target.value } : v))} className={inputClass} required />
            <input aria-label="Jenis burung" placeholder="Jenis burung" value={item.birdType} onChange={(e) => setClasses(classes.map((v, i) => i === index ? { ...v, birdType: e.target.value } : v))} className={inputClass} required />
            <input aria-label="Harga" type="number" placeholder="Harga tiket" value={item.price} onChange={(e) => setClasses(classes.map((v, i) => i === index ? { ...v, price: e.target.value } : v))} className={inputClass} required />
            <input aria-label="Kuota" type="number" placeholder="Kuota gantangan" value={item.totalQuota} onChange={(e) => setClasses(classes.map((v, i) => i === index ? { ...v, totalQuota: e.target.value } : v))} className={inputClass} required />
            <input aria-label="Batas per pengguna" type="number" placeholder="Maks. per pembeli" value={item.maxPerUser} onChange={(e) => setClasses(classes.map((v, i) => i === index ? { ...v, maxPerUser: e.target.value } : v))} className={inputClass} />
            <select aria-label="Mode nomor gantangan" value={item.gantanganMode} onChange={(e) => setClasses(classes.map((v, i) => i === index ? { ...v, gantanganMode: e.target.value as TicketClassDraft['gantanganMode'] } : v))} className={inputClass}><option value="AUTO_RANDOM">Nomor otomatis acak</option><option value="SELECT_NUMBER">Pilih nomor</option></select>
            {classes.length > 1 && <button type="button" onClick={() => setClasses(classes.filter((_, i) => i !== index))} className="text-left text-sm text-red-700">Hapus kelas</button>}
          </div>)}
        </div>
        <button disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded bg-[#0038A8] px-4 text-sm font-bold text-white disabled:opacity-60 md:col-span-2"><Save size={16}/> Simpan Event</button>
        {editing && <button type="button" onClick={() => { setEditing(null); setClasses([blankClass()]); setImagePreview(''); }} className="text-sm font-bold text-slate-600">Batal edit</button>}
      </form>
      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Event</th><th>Kota / Jadwal</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{initial.events?.map((event: any) => <tr key={event.id} className="border-t"><td className="p-4 font-bold">{event.title}</td><td>{event.city}<br/>{new Date(event.startAt).toLocaleDateString('id-ID')}</td><td>{event.categories?.length ?? 0}</td><td>{event.status}</td><td className="space-x-3"><button onClick={() => { setEditing(event); setImagePreview(''); setClasses((event.categories ?? []).map((item: any) => ({ className: item.name, birdType: item.birdType, price: String(item.price), totalQuota: String(item.totalQuota || item.quota), maxPerUser: String(item.maxPerUser || item.maxPerBooking), gantanganMode: item.gantanganMode }))); }} className="font-bold text-blue-800">Edit</button><button onClick={() => toggleEvent(event.id, event.status)} className="font-bold text-blue-800">{event.status === 'PUBLISHED' ? 'Tutup' : 'Publish'}</button><button onClick={() => remove('events', event.id)} className="font-bold text-red-700">Arsip/Hapus</button></td></tr>)}</tbody></table></div>
    </>}
    {kind === 'banners' && <>
      <form key={bannerEditing?.id ?? 'new-banner'} onSubmit={submit} className="grid gap-4 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2"><input type="hidden" name="id" value={bannerEditing?.id ?? ''}/><h2 className="font-bold md:col-span-2">{bannerEditing ? 'Edit Banner' : 'Tambah Banner'} 21:9</h2><Field name="title" label="Judul banner" required defaultValue={bannerEditing?.title}/><div><Field name="imageUrl" label="URL gambar (opsional jika upload)" type="url" defaultValue={bannerEditing?.imageUrl}/><input type="file" accept="image/*" onChange={(event) => uploadImage(event, 21 / 9)} className="mt-2 block w-full text-xs"/><p className="mt-1 text-[11px] text-slate-500">Upload maksimal 4 MB, rasio 21:9.</p>{(imagePreview || bannerEditing?.imageUrl) && <img src={imagePreview || bannerEditing?.imageUrl} alt="Preview banner" className="mt-2 aspect-[21/9] w-48 object-cover"/>}</div><Field name="targetUrl" label="Link tujuan" required defaultValue={bannerEditing?.targetUrl}/><Field name="order" label="Urutan" type="number" defaultValue={String(bannerEditing?.order ?? 0)}/><label className="flex items-center gap-2 text-sm"><input name="isActive" type="checkbox" defaultChecked={bannerEditing?.isActive ?? true}/> Aktif di beranda</label><button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white"><Save size={16}/> Simpan Banner</button>{bannerEditing && <button type="button" onClick={() => { setBannerEditing(null); setImagePreview(''); }} className="text-sm font-bold text-slate-600">Batal edit</button>}</form>
      <div className="divide-y rounded-md border bg-white">{initial.banners?.map((banner: any) => <div key={banner.id} className="flex flex-wrap items-center gap-4 p-4"><img src={banner.imageUrl} alt="" className="aspect-[21/9] w-40 bg-slate-100 object-cover"/><div className="min-w-40 flex-1"><p className="font-bold">{banner.title}</p><p className="text-xs text-slate-500">Urutan {banner.order} · {banner.targetUrl}</p></div><button onClick={() => { setBannerEditing(banner); setImagePreview(''); }} className="text-sm font-bold text-blue-800">Edit</button><button onClick={() => toggleBanner(banner.id, banner.isActive)} className="text-sm font-bold text-blue-800">{banner.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button><button aria-label="Hapus banner" onClick={() => remove('banners', banner.id)} className="p-2 text-red-700"><Trash2 size={17}/></button></div>)}</div>
    </>}
    {kind === 'pages' && <div className="grid gap-5 lg:grid-cols-[220px_1fr]"><nav className="flex gap-2 overflow-auto lg:flex-col">{initial.pages?.map((page: any) => <button key={page.slug} onClick={() => setPageSlug(page.slug)} className={`shrink-0 rounded px-3 py-2 text-left text-sm font-bold ${pageSlug === page.slug ? 'bg-[#0038A8] text-white' : 'bg-white text-slate-700'}`}>{page.title}</button>)}</nav>{(() => { const page = initial.pages?.find((item: any) => item.slug === pageSlug) ?? initial.pages?.[0]; return page ? <form key={page.slug} onSubmit={submit} className="space-y-4 rounded-md border bg-white p-5"><input type="hidden" name="slug" value={page.slug}/><Field name="title" label="Judul halaman" defaultValue={page.title}/><label className="block text-sm font-semibold">Konten halaman<RichTextEditor name="content" initialContent={page.content}/></label><button className="inline-flex items-center gap-2 rounded bg-[#0038A8] px-4 py-3 text-sm font-bold text-white"><Save size={16}/> Simpan halaman</button></form> : <p>Belum ada halaman statis.</p>; })()}</div>}
    {kind === 'settings' && <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
      <fieldset className="grid gap-4 rounded-md border bg-white p-5"><legend className="px-2 font-bold">Identitas & SEO</legend><Field name="brandName" label="Nama brand" defaultValue={settings.brandName ?? 'CuiTix'}/><Field name="tagline" label="Tagline" defaultValue={settings.tagline}/><div><Field name="logoUrl" label="URL logo" defaultValue={settings.logoUrl}/><input type="file" accept="image/*" onChange={(event) => uploadImage(event, 0)} className="mt-2 block w-full text-xs"/>{(imagePreview || settings.logoUrl) && <img src={imagePreview || settings.logoUrl} alt="Preview logo" className="mt-2 h-12 max-w-48 object-contain"/>}</div><div><p className="text-sm font-semibold">Favicon</p><input type="file" accept=".ico,.png,.jpg,.jpeg,.webp,image/x-icon,image/vnd.microsoft.icon,image/png,image/jpeg,image/webp" onChange={uploadFavicon} className="mt-2 block w-full text-xs"/><p className="mt-1 text-[11px] text-slate-500">Upload maksimal 4 MB: ICO, PNG, JPEG, atau WebP.</p>{(faviconPreview || settings.faviconUrl) && <img src={faviconPreview || settings.faviconUrl} alt="Preview favicon" className="mt-2 h-12 w-12 rounded border border-slate-200 bg-white object-contain p-1"/>}</div><label className="text-sm font-semibold">Warna aksen<input name="primaryColor" type="color" defaultValue={settings.primaryColor ?? '#0038A8'} className="mt-2 h-10 w-full"/></label><label className="text-sm font-semibold">Meta description<textarea name="metaDescription" defaultValue={settings.metaDescription} className={inputClass}/></label></fieldset>
      <fieldset className="grid gap-4 rounded-md border bg-white p-5"><legend className="px-2 font-bold">Topbar & Footer</legend><label className="text-sm font-semibold">Link announcement bar, satu per baris: label|URL<textarea name="announcementLinks" rows={3} defaultValue={Array.isArray(settings.announcementLinks) ? settings.announcementLinks.map((item: any) => `${item.label}|${item.href}`).join('\n') : ''} className={inputClass}/></label><label className="text-sm font-semibold">Deskripsi CuiTix<textarea name="aboutDescription" defaultValue={settings.aboutDescription} className={inputClass}/></label><Field name="contactEmail" label="Email" defaultValue={settings.contactEmail}/><Field name="contactWhatsapp" label="WhatsApp CS" defaultValue={settings.contactWhatsapp}/><Field name="address" label="Alamat" defaultValue={settings.address}/><Field name="copyrightText" label="Teks copyright" defaultValue={settings.copyrightText}/><Field name="popularCities" label="Kota populer, pisahkan koma" defaultValue={Array.isArray(settings.popularCities) ? settings.popularCities.join(', ') : ''}/><div className="grid grid-cols-2 gap-3">{['instagram','tiktok','youtube','facebook'].map((key) => <Field key={key} name={key} label={key} defaultValue={settings.socialLinks?.[key]}/>)}</div><div className="grid grid-cols-2 gap-3"><Field name="googlePlay" label="Google Play" defaultValue={settings.appStoreLinks?.googlePlay}/><Field name="appStore" label="App Store" defaultValue={settings.appStoreLinks?.appStore}/></div></fieldset>
      <fieldset className="grid gap-4 rounded-md border bg-white p-5 lg:col-span-2"><legend className="px-2 font-bold">Payment Gateway</legend><div className="grid gap-4 md:grid-cols-3"><label className="text-sm font-semibold">Provider<select name="provider" defaultValue={gateway.provider ?? 'qiospay'} className={inputClass}><option value="qiospay">Qiospay</option><option value="midtrans">Midtrans</option><option value="xendit">Xendit</option><option value="duitku">Duitku</option></select></label><label className="text-sm font-semibold">Mode<select name="paymentMode" defaultValue={gateway.mode ?? 'SANDBOX'} className={inputClass}><option>SANDBOX</option><option>PRODUCTION</option></select></label><Field name="apiKey" label="API key (kosongkan untuk tetap memakai yang tersimpan)" type="password"/><Field name="serverKey" label="Server key (kosongkan untuk tetap memakai yang tersimpan)" type="password"/></div></fieldset>
      <button disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded bg-[#0038A8] px-4 text-sm font-bold text-white lg:col-span-2"><Save size={16}/> Simpan Pengaturan</button>
    </form>}
  </section>;
}

const inputClass = 'mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';
function Field({ name, label, type = 'text', required = false, defaultValue }: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string }) {
  return <label className="block text-sm font-semibold">{label}<input name={name} type={type} required={required} defaultValue={defaultValue ?? ''} className={inputClass}/></label>;
}

function RichTextEditor({ name, initialContent }: { name: string; initialContent: string }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [content, setContent] = useState(initialContent);
  function format(command: string, value?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) setContent(editorRef.current.innerHTML);
  }
  return <div className="mt-1 overflow-hidden rounded border border-slate-300">
    <div className="flex flex-wrap gap-1 border-b bg-slate-50 p-2">
      <button type="button" title="Tebal" onClick={() => format('bold')} className="h-8 w-8 rounded border bg-white font-bold">B</button>
      <button type="button" title="Miring" onClick={() => format('italic')} className="h-8 w-8 rounded border bg-white italic">I</button>
      <button type="button" title="Judul bagian" onClick={() => format('formatBlock', 'h2')} className="h-8 rounded border bg-white px-2 text-xs font-bold">H2</button>
      <button type="button" title="Daftar poin" onClick={() => format('insertUnorderedList')} className="h-8 rounded border bg-white px-2 text-xs">Daftar poin</button>
      <button type="button" title="Daftar bernomor" onClick={() => format('insertOrderedList')} className="h-8 rounded border bg-white px-2 text-xs">Daftar nomor</button>
    </div>
    <div ref={editorRef} contentEditable suppressContentEditableWarning onInput={(event) => setContent(event.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: initialContent }} className="min-h-72 p-4 text-sm leading-7 outline-none" />
    <input type="hidden" name={name} value={content}/>
  </div>;
}

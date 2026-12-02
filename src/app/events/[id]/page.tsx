'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, ShieldCheck, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';

const fallbackCategories = [
  { id: 'cat-vip', name: 'VIP', price: 750000, available: 180 },
  { id: 'cat-presale', name: 'Presale', price: 350000, available: 420 },
  { id: 'cat-reguler', name: 'Reguler', price: 150000, available: 880 }
];

const tabContent = {
  Deskripsi: 'Ajang kicau burung dengan penilaian profesional, kelas Murai Batu, dan area komunitas yang nyaman bagi peserta serta penonton.',
  Fasilitas: 'Area gantangan berstandar, meja registrasi, konsumsi peserta, tempat parkir, instalasi listrik, dan area penonton.',
  'Syarat & Ketentuan': 'Peserta wajib membawa identitas, burung dalam kondisi sehat, mengikuti peraturan panitia, dan melakukan registrasi sebelum jadwal penutupan.'
};

export default function EventDetailPage({ params }: { params: { id: string } }) {
  const [event, setEvent] = useState<any>(fallbackEvents.find((item) => item.id === params.id) ?? fallbackEvents[0]);
  const [categories, setCategories] = useState(fallbackCategories);
  const supportingPhotos = Array.isArray(event.supportingImageUrls) ? event.supportingImageUrls.filter((url: unknown): url is string => typeof url === 'string') : [];
  const photos = [
    event.posterUrl || 'https://images.unsplash.com/photo-1520637836862-4d197d17c93a?w=1400',
    ...(supportingPhotos.length ? supportingPhotos : [
      'https://images.unsplash.com/photo-1544923246-77307dd654cb?w=1400',
      'https://images.unsplash.com/photo-1520637836862-4d197d17c93a?w=1400&sat=-20',
      'https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=1400'
    ])
  ];
  const minimumPrice = Math.min(...categories.map((category) => category.price));
  const mapUrl = (() => {
    try {
      const url = new URL(event.googleMapsEmbed);
      return ['www.google.com', 'maps.google.com', 'www.google.co.id'].includes(url.hostname) && url.pathname.includes('/maps') ? url.toString() : '';
    } catch { return ''; }
  })();
  const [activeTab, setActiveTab] = useState<keyof typeof tabContent>('Deskripsi');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const facilities: string[] = Array.isArray(event.facilities) ? event.facilities.filter((item: unknown): item is string => typeof item === 'string') : [];
  const activeContent = activeTab === 'Deskripsi'
    ? event.description || tabContent.Deskripsi
    : activeTab === 'Fasilitas'
      ? facilities.length ? facilities.map((item) => `• ${item}`).join('\n') : tabContent.Fasilitas
      : event.termsAndConditions || tabContent['Syarat & Ketentuan'];

  useEffect(() => {
    fetch(`/api/events/${encodeURIComponent(params.id)}`).then((response) => response.ok ? response.json() : null).then((data) => {
      if (!data) return;
      setEvent(data);
      if (data.categories?.length) setCategories(data.categories);
    }).catch(() => undefined);
  }, [params.id]);

  useEffect(() => {
    const syncLogin = () => setIsLoggedIn(true);
    fetch('/api/auth/me').then((response) => response.json()).then((data) => setIsLoggedIn(Boolean(data.user))).catch(() => setIsLoggedIn(false));
    window.addEventListener('cuitix-login-success', syncLogin);
    return () => window.removeEventListener('cuitix-login-success', syncLogin);
  }, []);

  const requireLogin = () => {
    if (isLoggedIn) return true;
    window.dispatchEvent(new CustomEvent('cuitix-open-login'));
    return false;
  };

  const openTicketPage = () => {
    if (!requireLogin()) return;
    window.location.href = `/pesan/${params.id}`;
  };

  useEffect(() => {
    if (!previewOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [previewOpen]);

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Jelajah" />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <button type="button" onClick={() => { setPhotoIndex(0); setPreviewOpen(true); }} className="block w-full overflow-hidden rounded-xl border border-gray-200 text-left" aria-label="Buka preview foto utama">
              <img className="aspect-[16/9] w-full object-cover" src={photos[photoIndex] ?? photos[0]} alt={event.title} />
            </button>

            <div className="mt-3 grid grid-cols-4 gap-3">
              {photos.map((photo, index) => (
                <button key={photo + index} type="button" onClick={() => { setPhotoIndex(index); setPreviewOpen(true); }} className={`relative aspect-[16/10] overflow-hidden rounded-lg border-2 ${photoIndex === index ? 'border-[#1687E5]' : 'border-transparent'}`}>
                  <img src={photo} alt={`Foto pendukung ${index + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>

            <div className="mt-6 border-b border-gray-200">
              <div className="flex gap-6" role="tablist">
                {(Object.keys(tabContent) as Array<keyof typeof tabContent>).map((tab) => (
                  <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)} className={`border-b-2 pb-3 text-sm font-bold transition ${activeTab === tab ? 'border-[#1687E5] text-[#1687E5]' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>{tab}</button>
                ))}
              </div>
            </div>
            <p className="mt-5 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-gray-600">{activeContent}</p>
            <div className="mt-7 space-y-3">{categories.map((category: any) => <div key={category.id} className="flex items-center justify-between gap-3 border-b border-gray-100 py-3"><div><p className="text-sm font-bold text-gray-900">{category.name}</p><p className="text-xs text-gray-500">Sisa {category.available} gantangan</p></div><p className="text-sm font-extrabold text-[#1687E5]">Rp {new Intl.NumberFormat('id-ID').format(category.price)}</p></div>)}</div>
          </div>

          <aside className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="p-5">
                <h2 className="text-lg font-extrabold uppercase text-gray-900">{event.title}</h2>
                <div className="mt-5 space-y-3 text-sm text-gray-800">
                  <p className="flex items-start gap-2"><CalendarDays size={18} className="mt-0.5 shrink-0"/><span>{new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(new Date(event.startAt)).replace('GMT+7', 'WIB')}</span></p>
                  <p className="flex items-start gap-2"><MapPin size={18} className="mt-0.5 shrink-0"/><span>{event.venue}, {event.city}</span></p>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue} ${event.city}`)}`} target="_blank" rel="noreferrer" className="inline-block pl-6 font-bold text-[#1687E5]">Petunjuk Arah</a>
                  {mapUrl && <iframe title={`Peta ${event.venue}`} src={mapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-3 h-48 w-full border-0" />}
                </div>
              </div>
              <div className="border-t border-gray-200 px-5 py-4">
                <p className="text-sm text-gray-400">Dibuat Oleh</p>
                <p className="mt-1 text-sm font-extrabold text-gray-900">SENIORA BEM FK UNIAIR</p>
              </div>
            </div>

            <div className="sticky top-20 h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">Harga mulai dari</p>
                <span className="text-lg font-extrabold text-[#1687E5]">Rp {new Intl.NumberFormat('id-ID').format(minimumPrice)}</span>
              </div>
              <button type="button" onClick={openTicketPage} className="mt-5 w-full rounded-lg bg-[#1687E5] py-3 text-sm font-bold text-white">Pesan Sekarang</button>
              <p className="mt-3 flex items-center justify-center gap-1 text-xs text-gray-500"><ShieldCheck size={14}/>Stok diamankan selama 15 menit</p>
            </div>
          </aside>
        </div>
      </main>
      <Footer />

      {previewOpen && (
        <div className="fixed inset-0 z-[120] grid h-[100dvh] place-items-center overflow-hidden bg-slate-950/90 p-4" role="dialog" aria-modal="true" aria-label="Preview foto lomba">
          <button type="button" aria-label="Tutup preview" onClick={() => setPreviewOpen(false)} className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><X size={22}/></button>
          <button type="button" aria-label="Foto sebelumnya" onClick={() => setPhotoIndex((photoIndex - 1 + photos.length) % photos.length)} className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronLeft size={24}/></button>
          <img src={photos[photoIndex]} alt={`Preview foto ${photoIndex + 1}`} className="max-h-[75dvh] w-auto max-w-[85vw] rounded-lg object-contain shadow-2xl" />
          <button type="button" aria-label="Foto berikutnya" onClick={() => setPhotoIndex((photoIndex + 1) % photos.length)} className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronRight size={24}/></button>
          <div className="absolute bottom-4 flex gap-2">
            {photos.map((photo, index) => <button key={photo + index} type="button" aria-label={`Pilih foto ${index + 1}`} onClick={() => setPhotoIndex(index)} className={`h-14 w-20 overflow-hidden rounded-md border-2 ${photoIndex === index ? 'border-white' : 'border-white/30'}`}><img src={photo} alt="" className="h-full w-full object-cover" /></button>)}
          </div>
        </div>
      )}
    </>
  );
}

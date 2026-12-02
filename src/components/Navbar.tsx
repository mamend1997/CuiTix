'use client';

import { ChevronDown, Eye, EyeOff, LogOut, Search, Ticket, UserRound, X } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useEffect, useState } from 'react';
import type { EventCardData } from './EventCard';

const menuItems = [
  { label: 'Beranda', href: '/', active: true },
  { label: 'Jelajah', href: '/jelajah', active: false },
  { label: 'Tentang', href: '/page/tentang-kami', active: false },
  { label: 'Hubungi Kami', href: '/hubungi-kami', active: false }
];

export function Navbar({ events = [], activeMenu = 'Beranda', settings }: { events?: EventCardData[]; activeMenu?: 'Beranda' | 'Jelajah' | 'Tentang' | 'Hubungi Kami'; settings?: { brandName?: string | null; logoUrl?: string | null; tagline?: string | null; announcementLinks?: unknown } | null }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetIdentity, setResetIdentity] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [query, setQuery] = useState('');
  const [authUser, setAuthUser] = useState<{ id: string; fullName: string; phone: string; role: string } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loginIdentity, setLoginIdentity] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const loginValid = loginIdentity.trim().length > 0 && loginPassword.trim().length > 0;
  const passwordValid = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password);
  useEffect(() => {
    fetch('/api/auth/me').then((response) => response.json()).then((data) => setAuthUser(data.user)).catch(() => setAuthUser(null));
  }, []);

  useEffect(() => {
    const openLogin = () => setLoginOpen(true);
    window.addEventListener('cuitix-open-login', openLogin);
    return () => window.removeEventListener('cuitix-open-login', openLogin);
  }, []);

  useEffect(() => {
    const modalOpen = registerOpen || loginOpen || resetOpen;
    if (!modalOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousPointerEvents = document.body.style.pointerEvents;
    document.body.style.overflow = 'hidden';
    document.body.style.pointerEvents = 'none';
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.pointerEvents = previousPointerEvents;
    };
  }, [registerOpen, loginOpen, resetOpen]);

  const normalizedQuery = query.trim().toLowerCase();
  async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true); setAuthError('');
    try {
      const response = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: registerName, phone: registerPhone, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Pendaftaran gagal.');
      const login = await signIn('credentials', { phone: registerPhone, password, redirect: false });
      if (login?.error) throw new Error('Pendaftaran berhasil, tetapi sesi login belum dibuat. Silakan masuk.');
      setAuthUser(result.user); setRegisterOpen(false); setPassword('');
      window.dispatchEvent(new CustomEvent('cuitix-login-success'));
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'Pendaftaran gagal.'); }
    finally { setAuthBusy(false); }
  }

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true); setAuthError('');
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: loginIdentity, password: loginPassword }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Login gagal.');
      const login = await signIn('credentials', { phone: loginIdentity, password: loginPassword, redirect: false });
      if (login?.error) throw new Error('Nomor WhatsApp atau kata sandi tidak sesuai.');
      setAuthUser(result.user); setLoginOpen(false); setLoginPassword('');
      window.dispatchEvent(new CustomEvent('cuitix-login-success'));
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'Login gagal.'); }
    finally { setAuthBusy(false); }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthUser(null); setProfileOpen(false);
    window.location.reload();
  }

  const results = normalizedQuery
    ? events.filter((event) => `${event.title} ${event.city} ${event.venue}`.toLowerCase().includes(normalizedQuery)).slice(0, 6)
    : events.slice(0, 5);

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-[#0E2F73]">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
        <a href="/" className="flex h-9 shrink-0 items-center rounded-md bg-white px-1.5" aria-label="Cuitix">
          <img src={settings?.logoUrl || '/logo.png'} alt={settings?.brandName || 'CuiTix'} className="h-7 w-auto object-contain" />
        </a>

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex" aria-label="Navigasi utama">
          {menuItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-normal transition ${item.label === activeMenu ? 'bg-[#1687E5] text-white' : 'text-white hover:bg-white/10'}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="relative ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Buka pencarian lomba"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
            className="grid h-10 w-10 place-items-center rounded-lg border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
          >
            {searchOpen ? <X size={18} /> : <Search size={18} />}
          </button>

          {searchOpen && (
            <div className="absolute right-28 top-12 z-[60] w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
              <div className="flex h-12 items-center border-b border-gray-100 px-3">
                <Search size={17} className="shrink-0 text-[#1687E5]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Cari lomba kicau"
                  className="min-w-0 flex-1 px-3 text-sm text-gray-900 outline-none"
                  placeholder="Cari lomba, kota, atau jenis burung"
                />
              </div>
              <div className="max-h-80 overflow-y-auto py-1">
                {results.length > 0 ? results.map((event) => (
                  <a key={event.id} href={`/events/${event.id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-sky-50">
                    <div className="h-11 w-16 shrink-0 rounded-md bg-[#e9eef5]" />
                    <div className="min-w-0">
                      <p className="line-clamp-1 text-sm font-bold text-gray-900">{event.title}</p>
                      <p className="mt-1 text-xs text-gray-500">{event.city} · {event.venue}</p>
                    </div>
                  </a>
                )) : (
                  <p className="px-4 py-5 text-center text-sm text-gray-500">Lomba tidak ditemukan</p>
                )}
              </div>
            </div>
          )}

          {authUser ? <div className="relative"><button type="button" onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-bold text-white"><UserRound size={17}/><span className="hidden max-w-28 truncate sm:inline">Halo, {authUser.fullName.split(' ')[0]}</span><ChevronDown size={15}/></button>{profileOpen && <div className="absolute right-0 top-12 z-[70] w-56 rounded-lg border border-gray-200 bg-white p-2 shadow-xl"><a href="/check-ticket" className="flex items-center gap-2 rounded px-3 py-2 text-sm font-bold text-gray-700 hover:bg-sky-50"><Ticket size={16}/>Tiket Saya</a>{['EO','ADMIN'].includes(authUser.role) && <a href={authUser.role === 'ADMIN' ? '/admin' : '/eo'} className="flex items-center gap-2 rounded px-3 py-2 text-sm font-bold text-gray-700 hover:bg-sky-50"><UserRound size={16}/>Dashboard {authUser.role}</a>}<button type="button" onClick={handleLogout} className="mt-1 flex w-full items-center gap-2 rounded px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50"><LogOut size={16}/>Keluar</button></div>}</div> : <><button type="button" onClick={() => setRegisterOpen(true)} className="hidden rounded-lg border border-white px-4 py-2 text-sm font-bold text-white sm:block">Daftar</button><button type="button" onClick={() => setLoginOpen(true)} className="rounded-lg bg-[#1687E5] px-4 py-2 text-sm font-bold text-white">Masuk</button></>}
        </div>
      </div>

      {registerOpen && (
        <div className="register-modal-backdrop pointer-events-auto fixed inset-0 z-[100] grid h-[100dvh] place-items-center overflow-hidden bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="register-title">
          <div className="register-modal-panel pointer-events-auto my-auto max-h-[calc(100dvh-32px)] w-full max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div><h2 id="register-title" className="text-2xl font-extrabold text-gray-900">Buat Akun Baru</h2></div>
              <button type="button" aria-label="Tutup pendaftaran" onClick={() => setRegisterOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 hover:bg-gray-100"><X size={20} /></button>
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleRegister}>
              <label className="block text-sm font-bold text-gray-800">Nama Lengkap
                <input required name="name" value={registerName} onChange={(event) => setRegisterName(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-gray-300 px-4 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan nama lengkap" />
              </label>
              <label className="block text-sm font-bold text-gray-800">Nomor Telepon/WhatsApp
                <input required name="phone" inputMode="tel" value={registerPhone} onChange={(event) => setRegisterPhone(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-gray-300 px-4 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Contoh: 6285721650006" />
              </label>
              <label className="block text-sm font-bold text-gray-800">Kata Sandi
                <div className="relative mt-2"><input required type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 w-full rounded-lg border border-gray-300 px-4 pr-12 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Minimal 8 karakter" />
                  <button type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
                </div>
                <span className={`mt-1.5 block text-[11px] font-normal ${passwordValid ? 'text-green-600' : 'text-gray-500'}`}>Gunakan 8+ karakter, huruf besar, angka, dan simbol.</span>
              </label>
              {authError && <p role="alert" className="text-sm text-red-700">{authError}</p>}
              <button type="submit" disabled={!passwordValid || registerName.trim().length < 3 || authBusy} className="h-12 w-full rounded-lg bg-[#1687E5] text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{authBusy ? 'Memproses...' : 'Daftar'}</button>
            </form>

            <p className="mt-5 text-center text-sm text-gray-600">Sudah punya akun? <button type="button" onClick={() => { setRegisterOpen(false); setLoginOpen(true); }} className="font-bold text-[#1687E5]">Masuk</button></p>
            <p className="mt-5 text-center text-xs leading-5 text-gray-500">Dengan menggunakan website ini, membeli tiket, atau membuat akun, Anda setuju dengan <a href="/syarat-ketentuan" className="font-bold text-gray-700 underline">Syarat Layanan & Kebijakan Privasi</a></p>
          </div>
        </div>
      )}

      {resetOpen && (
        <div className="register-modal-backdrop pointer-events-auto fixed inset-0 z-[110] grid h-[100dvh] place-items-center overflow-hidden bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="register-modal-panel pointer-events-auto my-auto max-h-[calc(100dvh-32px)] w-full max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 id="reset-title" className="text-2xl font-extrabold text-gray-900">Atur ulang kata sandi</h2>
              <button type="button" aria-label="Tutup atur ulang kata sandi" onClick={() => setResetOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 hover:bg-gray-100"><X size={20} /></button>
            </div>

            {resetSent ? (
              <div className="mt-6">
                <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-800">Tautan untuk mengatur ulang kata sandi telah dikirim ke <strong>{resetIdentity}</strong>.</div>
                <a href="/" onClick={() => setResetOpen(false)} className="mt-5 block text-center text-sm font-bold text-[#1687E5]">Kembali ke beranda</a>
              </div>
            ) : (
              <form className="mt-5 space-y-5" onSubmit={(event) => { event.preventDefault(); setResetSent(true); }}>
                <p className="text-sm leading-6 text-gray-600">Masukkan email atau nomor WhatsApp terdaftar Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi Anda.</p>
                <label className="block text-sm font-bold text-gray-800">Email atau Nomor WhatsApp
                  <input required value={resetIdentity} onChange={(event) => setResetIdentity(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-gray-300 px-4 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan email atau nomor WhatsApp" />
                </label>
                <button type="submit" disabled={resetIdentity.trim().length === 0} className="h-12 w-full rounded-lg bg-[#1687E5] text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500">Atur ulang kata sandi</button>
                <a href="/" onClick={() => setResetOpen(false)} className="block text-center text-sm font-bold text-[#1687E5]">Kembali ke beranda</a>
              </form>
            )}
          </div>
        </div>
      )}

      {loginOpen && (
        <div className="register-modal-backdrop pointer-events-auto fixed inset-0 z-[100] grid h-[100dvh] place-items-center overflow-hidden bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="login-title">
          <div className="register-modal-panel pointer-events-auto my-auto max-h-[calc(100dvh-32px)] w-full max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 id="login-title" className="text-2xl font-extrabold text-gray-900">Masuk</h2>
              <button type="button" aria-label="Tutup masuk" onClick={() => setLoginOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 hover:bg-gray-100"><X size={20} /></button>
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleLogin}>
              <label className="block text-sm font-bold text-gray-800">Nomor Telepon/WhatsApp
                <input required value={loginIdentity} onChange={(event) => setLoginIdentity(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-gray-300 px-4 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan email atau nomor telepon" />
              </label>
              <label className="block text-sm font-bold text-gray-800">Kata Sandi
                <div className="relative mt-2">
                  <input required type={showLoginPassword ? 'text' : 'password'} value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} className="h-12 w-full rounded-lg border border-gray-300 px-4 pr-12 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan kata sandi" />
                  <button type="button" aria-label={showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShowLoginPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">{showLoginPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
                </div>
              </label>

              <div className="text-left text-sm text-gray-600">
                Lupa kata sandi? <button type="button" onClick={() => { setLoginOpen(false); setResetOpen(true); setResetSent(false); }} className="font-bold text-[#1687E5]">Atur ulang kata sandi</button>
              </div>

              {authError && <p role="alert" className="text-sm text-red-700">{authError}</p>}
              <button type="submit" disabled={!loginValid || authBusy} className="h-12 w-full rounded-lg bg-[#1687E5] text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500">{authBusy ? 'Memeriksa...' : 'Masuk'}</button>
            </form>

            <p className="mt-5 text-center text-sm text-gray-600">Belum punya akun? <button type="button" onClick={() => { setLoginOpen(false); setRegisterOpen(true); }} className="font-bold text-[#1687E5]">Daftar</button></p>
            <p className="mt-5 text-center text-xs leading-5 text-gray-500">Dengan menggunakan website ini, membeli tiket, atau membuat akun, Anda setuju dengan <a href="/syarat-ketentuan" className="font-bold text-gray-700 underline">Syarat Layanan & Kebijakan Privasi</a></p>
          </div>
        </div>
      )}
    </header>
  );
}

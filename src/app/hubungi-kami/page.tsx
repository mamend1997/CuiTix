'use client';

import { useState } from 'react';
import { Home, Mail, MessageCircle, ChevronDown, Instagram, Music2, Youtube, Facebook, Linkedin, Send } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';

export default function HubungiKamiPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Hubungi Kami" />
      <main className="mx-auto max-w-7xl px-4 py-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1fr_600px]">
          <section>
            <h1 className="text-4xl font-extrabold text-gray-900">Hubungi Kami</h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-gray-800">
              Jika Anda memiliki pertanyaan seputar kerja sama atau mengalami kendala terkait tiket, silakan hubungi kami melalui kontak yang tersedia.
            </p>
            <p className="mt-5 text-base text-gray-800">Tim kami siap membantu Anda sebaik mungkin.</p>

            <div className="mt-8 space-y-4 text-base text-gray-900">
              <div className="flex items-start gap-3">
                <Home size={21} className="mt-0.5 shrink-0" />
                <p>Jl. Raya Cikoneng No. 144<br/>Kec. Cikoneng, Kab. Ciamis 46261</p>
              </div>
              <a href="https://wa.me/6285721650006" className="flex items-center gap-3 hover:text-[#1687E5]">
                <MessageCircle size={21} /> <span>+62 857-2165-0006</span>
              </a>
              <a href="mailto:cuitix@gmail.com" className="flex items-center gap-3 hover:text-[#1687E5]">
                <Mail size={21} /> <span>cuitix@gmail.com</span>
              </a>
            </div>

            <div className="mt-12 flex gap-3 text-gray-900">
              <a href="#" aria-label="Instagram" className="grid h-9 w-9 place-items-center"><Instagram size={21} /></a>
              <a href="#" aria-label="TikTok" className="grid h-9 w-9 place-items-center"><Music2 size={21} /></a>
              <a href="#" aria-label="X" className="grid h-9 w-9 place-items-center font-bold">X</a>
              <a href="#" aria-label="LinkedIn" className="grid h-9 w-9 place-items-center"><Linkedin size={21} /></a>
              <a href="#" aria-label="YouTube" className="grid h-9 w-9 place-items-center"><Youtube size={21} /></a>
              <a href="#" aria-label="Facebook" className="grid h-9 w-9 place-items-center"><Facebook size={21} /></a>
            </div>
          </section>

          <section className="lg:px-6">
            <h2 className="text-2xl font-extrabold text-gray-900">Terhubung dengan kami</h2>
            <p className="mt-2 text-lg text-gray-500">Hubungi kami kapan saja</p>

            {submitted ? (
              <div className="mt-8 rounded-xl border border-green-200 bg-green-50 p-6 text-green-800">
                Pesan Anda telah berhasil dikirim.
              </div>
            ) : (
              <form className="mt-6 space-y-5" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
                <label className="block text-sm font-bold text-gray-900">
                  Nama Lengkap <span className="text-red-500">*</span>
                  <input required className="mt-2 h-12 w-full rounded-lg border border-gray-300 px-4 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan nama lengkap Anda" />
                </label>
                <label className="block text-sm font-bold text-gray-900">
                  Email <span className="text-red-500">*</span>
                  <input required type="email" className="mt-2 h-12 w-full rounded-lg border border-gray-300 px-4 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan email Anda" />
                </label>
                <label className="block text-sm font-bold text-gray-900">
                  Subject <span className="text-red-500">*</span>
                  <div className="relative mt-2">
                    <select required defaultValue="" className="h-12 w-full appearance-none rounded-lg border border-gray-300 bg-white px-4 pr-10 text-sm font-normal text-gray-700 outline-none focus:border-[#1687E5]">
                      <option value="" disabled>Pilih subject</option>
                      <option>Informasi Lomba</option>
                      <option>Pembayaran</option>
                      <option>Kerja Sama EO</option>
                      <option>Kendala Tiket</option>
                      <option>Lainnya</option>
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  </div>
                </label>
                <label className="block text-sm font-bold text-gray-900">
                  Pesan
                  <textarea className="mt-2 h-28 w-full resize-none rounded-lg border border-gray-300 px-4 py-3 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan pesan Anda" />
                </label>
                <button type="submit" className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1687E5] text-sm font-bold text-white transition hover:bg-[#1074C7]">
                  <Send size={16} /> Kirim Pesan
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

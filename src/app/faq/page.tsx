'use client';

import { useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';

const faqs = [
  {
    question: 'Cara Membeli Tiket Lomba di CuiTix',
    answer: (
      <ul>
        <li>Buka situs CuiTix dan cari lomba melalui kolom pencarian atau halaman Jelajah.</li>
        <li>Pilih lomba, tanggal, lokasi, serta kelas burung yang ingin diikuti.</li>
        <li>Masukkan data peserta dan nomor gantangan jika tersedia.</li>
        <li>Tinjau ringkasan pesanan, lalu pilih metode pembayaran.</li>
        <li>Selesaikan pembayaran sebelum batas waktu reservasi habis.</li>
      </ul>
    )
  },
  {
    question: 'Informasi Email Konfirmasi',
    answer: <p>Setelah pembayaran berhasil diverifikasi, notifikasi dan E-Ticket dikirim ke email atau nomor WhatsApp yang terdaftar pada akun Anda. Pesan dapat masuk ke folder spam atau promosi, jadi periksa juga folder tersebut.</p>
  },
  {
    question: 'Kebijakan Pembatalan dan Pengembalian Dana',
    answer: <p>Tiket yang telah dibeli tidak dapat dibatalkan atau dikembalikan kecuali lomba dibatalkan oleh penyelenggara atau terjadi kegagalan teknis yang memenuhi syarat refund. Ketentuan pembatalan mengikuti kebijakan Panitia dan informasi pada halaman lomba.</p>
  },
  {
    question: 'Batas Waktu Pembayaran',
    answer: <p>Pembayaran harus dilakukan sebelum reservasi berakhir. Umumnya reservasi akan dibatalkan otomatis ketika batas waktu terlampaui, dan kuota atau nomor gantangan akan dikembalikan agar dapat dibeli peserta lain.</p>
  },
  {
    question: 'Penukaran E-Ticket',
    answer: <p>Simpan E-Ticket asli pada perangkat Anda dan bawa identitas yang sesuai. Saat registrasi atau penukaran gantangan, tunjukkan QR Code kepada petugas agar status kehadiran dapat divalidasi dan tidak dipakai dua kali.</p>
  },
  {
    question: 'Metode Pembayaran yang Tersedia',
    answer: (
      <ul>
        <li>Transfer bank melalui Virtual Account.</li>
        <li>QRIS untuk aplikasi dompet digital dan mobile banking.</li>
        <li>Dompet digital seperti e-wallet yang tersedia pada metode checkout.</li>
      </ul>
    )
  },
  {
    question: 'Informasi Harga Tiket',
    answer: <p>Harga tiket dapat dilihat pada halaman lomba dan pilihan kelas. Nominal yang harus dibayarkan merupakan gabungan harga kelas, jumlah peserta, serta biaya layanan jika ditampilkan sebelum pembayaran.</p>
  },
  {
    question: 'Apakah Data Pesanan Bisa Diubah?',
    answer: <p>Nama atau data peserta dapat diperbaiki sebelum pembayaran selesai melalui ringkasan pesanan. Setelah E-Ticket terbit, perubahan hanya dapat diajukan kepada Panitia melalui Customer Service sesuai kebijakan lomba.</p>
  },
  {
    question: 'Informasi Jadwal dan Lokasi Acara',
    answer: <p>Jadwal, lokasi, rundown, batas registrasi, dan perubahan venue tersedia pada halaman detail lomba serta notifikasi resmi Panitia. Peserta disarankan memeriksa kembali informasi sebelum berangkat.</p>
  }
];

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Beranda" />
      <main>
        <section className="bg-white px-4 pb-10 pt-14 text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 md:text-5xl">Frequently Asked Questions</h1>
          <p className="mt-4 text-sm text-gray-900 md:text-base">Temukan jawaban cepat untuk pertanyaan umum tentang layanan CuiTix.</p>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16">
          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <article key={faq.question} className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between px-5 py-5 text-left md:px-8"
                  >
                    <h2 className="pr-4 text-base font-extrabold text-gray-900 md:text-xl">{faq.question}</h2>
                    <ChevronUp size={20} className={`shrink-0 text-gray-700 transition-transform duration-300 ${isOpen ? 'rotate-0' : 'rotate-180'}`} />
                  </button>

                  <div className={`faq-answer-grid transition-[grid-template-rows] duration-500 ease-in-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className="overflow-hidden">
                      <div className="faq-answer border-t border-gray-100 px-5 py-5 text-sm leading-7 text-gray-600 md:px-8 md:text-base">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

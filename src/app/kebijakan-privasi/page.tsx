'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';

const sections = [
  'Apa Itu Kebijakan Privasi CuiTix?',
  'Informasi Pribadi yang Kami Kumpulkan',
  'Penggunaan Informasi Pribadi Anda',
  'Berbagi Informasi Pribadi yang Kumpulkan',
  'Akses, Koreksi & Penghapusan Informasi Pribadi',
  'Keamanan Data Pribadi Anda',
  'Perubahan pada Kebijakan Privasi Ini',
  'Persetujuan',
  'Periklanan',
  'Bagaimana Cara Menghubungi Kami?',
  'Hukum yang Berlaku',
  'Penggunaan Website'
] as const;

type SectionName = typeof sections[number];

const content: Record<SectionName, React.ReactNode> = {
  'Apa Itu Kebijakan Privasi CuiTix?': (
    <>
      <h2>Apa Itu Kebijakan Privasi CuiTix?</h2>
      <p>Kebijakan ini menjelaskan cara CuiTix mengumpulkan, memakai, menyimpan, membagikan, dan melindungi data Pengguna saat mengakses situs atau membeli tiket lomba burung. Kebijakan ini juga menjelaskan hak pengguna atas informasi yang diberikan kepada kami.</p>
      <p>Dengan memakai layanan, Pengguna dianggap telah membaca kebijakan ini dan memberikan persetujuan yang diperlukan sesuai ketentuan hukum yang berlaku.</p>
      <p>Kebijakan ini dapat diperbarui apabila layanan, metode pembayaran, standar keamanan, atau kewajiban hukum mengalami perubahan. Tanggal pembaruan akan ditampilkan pada halaman ini.</p>
    </>
  ),
  'Informasi Pribadi yang Kami Kumpulkan': (
    <>
      <h2>Informasi Pribadi yang Kami Kumpulkan</h2>
      <ol>
        <li>Nama lengkap, nomor telepon, alamat email, kata sandi akun, dan foto profil jika pengguna menambahkan data tersebut.</li>
        <li>Informasi peserta lomba, nama burung, kelas lomba, nomor gantangan, ukuran sangkar, dan data pendaftaran lain yang diperlukan Panitia.</li>
        <li>Riwayat pembelian, invoice, status reservasi, kode E-Ticket, QR Code, metode pembayaran, dan catatan transaksi.</li>
        <li>Alamat, kota, provinsi, dan lokasi yang digunakan saat pencarian lomba atau pemesanan.</li>
        <li>Alamat IP, tipe perangkat, browser, sistem operasi, cookie, data sesi, waktu kunjungan, dan interaksi pengguna di situs.</li>
        <li>Informasi yang diberikan melalui formulir kontak, bantuan, media sosial, atau komunikasi pelanggan.</li>
      </ol>
      <p>Data sensitif tidak perlu dikirimkan melalui kanal yang tidak aman. Jangan membagikan kata sandi, kode OTP, atau detail pembayaran kepada pihak yang mengaku sebagai petugas CuiTix.</p>
    </>
  ),
  'Penggunaan Informasi Pribadi Anda': (
    <>
      <h2>Penggunaan Informasi Pribadi Anda</h2>
      <p>CuiTix menggunakan data untuk menyediakan layanan lomba secara aman dan berfungsi sebagaimana mestinya.</p>
      <ol>
        <li>Memproses pendaftaran akun, verifikasi identitas, reservasi kelas, pembayaran, dan penerbitan E-Ticket.</li>
        <li>Memastikan jumlah peserta, nomor gantangan, dan kuota tidak digunakan secara ganda.</li>
        <li>Mengirim pemberitahuan transaksi, perubahan jadwal, tiket digital, hasil lomba, atau informasi penting lainnya.</li>
        <li>Memberikan dukungan kepada peserta dan Panitia serta menanggapi pertanyaan melalui email atau WhatsApp.</li>
        <li>Mencegah penipuan, pengambilalihan akun, pemalsuan QR Code, penyalahgunaan kuota, dan serangan keamanan.</li>
        <li>Melakukan analisis statistik untuk meningkatkan pencarian lomba, performa situs, dan pengalaman pengguna.</li>
        <li>Menjalankan kewajiban pembukuan, kepatuhan hukum, penyelesaian sengketa, dan permintaan otoritas yang sah.</li>
      </ol>
    </>
  ),
  'Berbagi Informasi Pribadi yang Kumpulkan': (
    <>
      <h2>Berbagi Informasi Pribadi yang Kumpulkan</h2>
      <ol>
        <li>Data peserta dibagikan kepada Panitia lomba yang bersangkutan untuk registrasi, gantangan, check-in, dan pengumuman hasil.</li>
        <li>Nama, nomor telepon, atau email dapat diproses oleh penyedia pembayaran agar transaksi dapat dikonfirmasi.</li>
        <li>Layanan cloud, penyimpanan data, analitik, pengiriman pesan, dan dukungan pelanggan dapat mengakses data terbatas untuk menjalankan sistem.</li>
        <li>CuiTix dapat membagikan data jika diwajibkan oleh perintah pengadilan, aparatur hukum, atau prosedur regulasi yang sah.</li>
        <li>Dalam transaksi korporasi, informasi dapat dipindahkan kepada pihak penerus atau mitra resmi dengan perlindungan yang setara.</li>
      </ol>
      <p>CuiTix tidak menjual data pribadi pengguna kepada pihak yang tidak berkepentingan.</p>
    </>
  ),
  'Akses, Koreksi & Penghapusan Informasi Pribadi': (
    <>
      <h2>Akses, Koreksi & Penghapusan Informasi Pribadi</h2>
      <p>Pengguna dapat mengakses atau memperbarui informasi profil melalui akun. Untuk permintaan koreksi atau penghapusan data tertentu, pengguna dapat menghubungi Customer Service setelah melakukan verifikasi identitas.</p>
      <ol>
        <li>Minta salinan data yang tercatat pada akun.</li>
        <li>Perbaiki nama, nomor telepon, alamat email, atau detail profil yang tidak akurat.</li>
        <li>Minta penghapusan data yang tidak lagi diperlukan, sepanjang tidak bertentangan dengan kewajiban pencatatan transaksi.</li>
        <li>Batalkan komunikasi pemasaran, jika tersedia pada pengaturan akun atau tautan berhenti berlangganan.</li>
        <li>Sampaikan keberatan atas penggunaan data tertentu sesuai ketentuan yang berlaku.</li>
      </ol>
    </>
  ),
  'Keamanan Data Pribadi Anda': (
    <>
      <h2>Keamanan Data Pribadi Anda</h2>
      <p>CuiTix menerapkan pembatasan akses, koneksi terenkripsi, kontrol akun, pemantauan log, dan prosedur cadangan untuk meminimalkan risiko kebocoran. Namun, tidak ada sistem internet yang sepenuhnya bebas risiko.</p>
      <ol>
        <li>Gunakan kata sandi unik dan aktifkan lapisan keamanan yang disediakan.</li>
        <li>Jangan membagikan kode OTP, QR Code pribadi, atau kredensial kepada siapa pun.</li>
        <li>Laporkan aktivitas mencurigakan atau akun yang tidak dikenali secepatnya melalui cuitix@gmail.com.</li>
        <li>CuiTix tidak akan meminta kata sandi melalui telepon atau pesan pribadi tanpa kanal verifikasi resmi.</li>
      </ol>
    </>
  ),
  'Perubahan pada Kebijakan Privasi Ini': (
    <>
      <h2>Perubahan pada Kebijakan Privasi Ini</h2>
      <p>Kebijakan dapat direvisi untuk mengikuti perkembangan teknologi, layanan pembayaran, kebutuhan Panitia, atau ketentuan hukum. Versi paling baru akan selalu ditampilkan pada halaman ini beserta tanggal pembaruan.</p>
      <p>Untuk perubahan materi, CuiTix dapat memberikan pemberitahuan melalui situs, email, atau aplikasi sebelum perubahan berlaku jika diminta oleh ketentuan hukum.</p>
    </>
  ),
  'Persetujuan': (
    <>
      <h2>Persetujuan</h2>
      <p>Dengan membuat akun, melakukan pembelian, mengirimkan formulir, atau menggunakan fitur CuiTix, Pengguna menyatakan telah membaca dan menyetujui Kebijakan Privasi ini.</p>
      <p>Pengguna dapat berhenti menggunakan layanan kapan saja. Namun, data tertentu mungkin tetap diproses apabila penyimpanan tersebut diwajibkan untuk penyelesaian transaksi, pencegahan penipuan, atau kepatuhan hukum.</p>
    </>
  ),
  'Periklanan': (
    <>
      <h2>Periklanan</h2>
      <p>CuiTix dapat menampilkan lomba, penawaran Panitia, atau materi promosi yang relevan berdasarkan aktivitas pencarian, lokasi perkiraan, kelas burung, dan preferensi yang tersedia.</p>
      <p>Pengguna dapat menonaktifkan cookie iklan atau mengatur preferensi browser. Pengguna tetap akan menerima pemberitahuan transaksi dan keamanan meskipun preferensi pemasaran dipilih tidak aktif.</p>
    </>
  ),
  'Bagaimana Cara Menghubungi Kami?': (
    <>
      <h2>Bagaimana Cara Menghubungi Kami?</h2>
      <p>Untuk pertanyaan atau permintaan terkait data pribadi, silakan hubungi:</p>
      <ul>
        <li>Email: cuitix@gmail.com</li>
        <li>WhatsApp: +62 857-2165-0006</li>
        <li>Alamat: Jl. Raya Cikoneng No. 144, Kec. Cikoneng, Kab. Ciamis 46261</li>
      </ul>
      <p>Waktu respons dapat berbeda bergantung jenis permintaan dan proses verifikasi identitas yang diperlukan.</p>
    </>
  ),
  'Hukum yang Berlaku': (
    <>
      <h2>Hukum yang Berlaku</h2>
      <p>Kebijakan ini diproses berdasarkan hukum dan peraturan yang berlaku di Republik Indonesia. Ketentuan perlindungan data yang berlaku dapat disesuaikan dengan lokasi Pengguna dan kewajiban penyedia layanan.</p>
      <p>Apabila terjadi konflik, sengketa akan diselesaikan sesuai mekanisme penyelesaian yang tercantum pada Syarat dan Ketentuan serta ketentuan hukum yang sah.</p>
    </>
  ),
  'Penggunaan Website': (
    <>
      <h2>Penggunaan Website</h2>
      <p>Situs dan perangkat lunak dapat menggunakan cookie atau teknologi serupa untuk menjaga sesi login, menyimpan preferensi, mengukur performa, serta mengingat lomba yang pernah dilihat.</p>
      <p>Pengguna dapat mengelola cookie melalui pengaturan browser. Menonaktifkan cookie tertentu dapat membuat pencarian, masuk akun, keranjang, atau proses pembayaran tidak berfungsi dengan optimal.</p>
    </>
  )
};

export default function KebijakanPrivasiPage() {
  const [active, setActive] = useState<SectionName>('Apa Itu Kebijakan Privasi CuiTix?');

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Beranda" />
      <main>
        <section className="bg-[#0E2F73] py-12 text-white">
          <div className="mx-auto max-w-7xl px-4">
            <p className="text-xl font-extrabold md:text-2xl">Kebijakan Privasi</p>

          </div>
        </section>

        <section className="bg-gradient-to-br from-[#F8FBFF] via-[#EEF5FD] to-[#E7F1FB] py-10">
          <div className="mx-auto grid max-w-7xl items-start gap-6 px-4 md:grid-cols-[280px_1fr]">
            <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-2 shadow-sm md:sticky md:top-24">
              <nav className="space-y-1">
                {sections.map((section) => (
                  <button
                    key={section}
                    type="button"
                    onClick={() => setActive(section)}
                    className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-left text-[13px] leading-5 transition ${active === section ? 'bg-[#1687E5] font-bold text-white' : 'text-gray-700 hover:bg-sky-50'}`}
                  >
                    <span>{section}</span>
                    {active === section && <ChevronRight size={15} />}
                  </button>
                ))}
              </nav>
            </aside>

            <article className="privacy-content rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
              {content[active]}
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

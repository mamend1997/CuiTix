'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';

const sections = [
  'Definisi',
  'Ketentuan Umum',
  'Pembelian, Pembayaran & E-Tiket',
  'Tanggung Jawab',
  'Hak Kekayaan Intelektual',
  'Materi Pemasaran',
  'Penyelesaian Sengketa',
  'Lain - Lain'
] as const;

type SectionName = typeof sections[number];

const content: Record<SectionName, React.ReactNode> = {
  'Definisi': (
    <>
      <h2>Definisi</h2>
      <p><strong>CuiTix</strong> adalah platform digital yang mempermudah pencarian, pemesanan, pembayaran, serta pengelolaan tiket lomba kicau burung. Masyarakat dapat menjelajahi acara, memilih kelas lomba, dan memperoleh E-Ticket melalui sistem yang terintegrasi.</p>
      <p><strong>Pengguna</strong> mencakup setiap orang yang mengakses situs, membuat akun, mengikuti lomba, maupun menggunakan fitur layanan lainnya.</p>
      <p><strong>Peserta</strong> adalah pengguna yang mendaftar dan berhak mengikuti lomba melalui tiket atau nomor gantangan yang telah dibeli dan dikonfirmasi.</p>
      <p><strong>Panitia atau EO</strong> adalah penyelenggara lomba yang bertanggung jawab atas jadwal, lokasi, kelas, peraturan, penilaian, dan pengumuman hasil lomba.</p>
      <p><strong>E-Ticket</strong> adalah bukti pendaftaran elektronik yang memuat QR Code unik, identitas pemilik, kelas lomba, nomor gantangan, dan status pembayaran.</p>
    </>
  ),
  'Ketentuan Umum': (
    <>
      <h2>Ketentuan Umum</h2>
      <ol>
        <li>Pengguna menyatakan bahwa seluruh data yang diberikan saat pendaftaran, pembayaran, atau pembelian tiket adalah benar dan dapat dipertanggungjawabkan.</li>
        <li>Akun bersifat pribadi. Pengguna wajib menjaga kerahasiaan kata sandi dan segera melaporkan penggunaan yang tidak sah kepada layanan dukungan.</li>
        <li>CuiTix dapat melakukan pembaruan fitur, antarmuka, kebijakan, jadwal pemeliharaan, atau ketentuan tanpa mengurangi hak Pengguna yang telah sah.</li>
        <li>Informasi lomba dapat berubah berdasarkan keputusan Panitia atau EO. Perubahan penting akan ditampilkan pada situs atau dikirim melalui kanal komunikasi resmi.</li>
        <li>Pengguna dilarang menyalahgunakan situs untuk penipuan, manipulasi transaksi, bot otomatis, peretasan, pemalsuan tiket, atau gangguan terhadap sistem.</li>
        <li>CuiTix berhak meninjau, menangguhkan, atau menutup akun serta transaksi yang terindikasi melanggar ketentuan, hukum, atau integritas lomba.</li>
      </ol>
      <p>Ketentuan ini berlaku untuk penggunaan situs maupun pembelian tiket yang dilakukan dari perangkat, aplikasi, atau kanal resmi CuiTix.</p>
    </>
  ),
  'Pembelian, Pembayaran & E-Tiket': (
    <>
      <h2>Pembelian, Pembayaran & E-Tiket</h2>
      <p>Pemesanan dianggap berhasil setelah pembayaran terverifikasi oleh sistem. Kuota kelas, nomor gantangan, dan harga dapat berubah sesuai kebijakan Panitia sampai transaksi dikonfirmasi.</p>
      <ol>
        <li>Peserta wajib memeriksa nama lomba, lokasi, jadwal, kelas burung, jumlah peserta, dan total pembayaran sebelum menyelesaikan transaksi.</li>
        <li>Pemesanan yang belum dibayar dalam masa reservasi dapat dibatalkan secara otomatis dan kuota akan dikembalikan.</li>
        <li>Pembayaran dapat melalui QRIS, Virtual Account, dompet digital, atau metode lain yang tersedia pada saat transaksi.</li>
        <li>Bukti transfer tidak selalu dianggap sah sebelum status pembayaran tercatat sebagai berhasil pada CuiTix.</li>
        <li>Setelah pembayaran sukses, E-Ticket dan QR Code diterbitkan pada akun serta dikirim melalui kanal yang terdaftar.</li>
        <li>QR Code bersifat unik untuk satu tiket. Penggunaan ulang, pembelian kembali, atau pemalsuan dapat dinyatakan tidak sah.</li>
        <li>Permintaan pembatalan, refund, atau penggantian jadwal mengikuti kebijakan setiap Panitia dan ketentuan acara yang dipublikasikan.</li>
      </ol>
      <p>Panitia tetap bertanggung jawab atas pelaksanaan lomba, penilaian, pengumuman juara, dan bantuan langsung di lokasi acara.</p>
    </>
  ),
  'Tanggung Jawab': (
    <>
      <h2>Tanggung Jawab Pengguna dan Penyelenggara</h2>
      <ol>
        <li>Peserta wajib mematuhi aturan kelas lomba, jadwal check-in, tata tertib venue, dan keputusan juri atau Panitia yang sah.</li>
        <li>Peserta bertanggung jawab atas kesehatan burung, identitas pemilik, perlengkapan lomba, dan kepatuhan terhadap peraturan hewan peliharaan setempat.</li>
        <li>Panitia wajib menyampaikan informasi lomba yang akurat, termasuk kuota, lokasi, jadwal, fasilitas, biaya, dan mekanisme penilaian.</li>
        <li>CuiTix berusaha menjaga ketersediaan dan keamanan platform, tetapi gangguan jaringan, pemeliharaan, atau layanan pihak ketiga dapat terjadi di luar kendali kami.</li>
        <li>Keterlambatan, pembatalan lomba, perubahan venue, atau keputusan teknis menjadi kewenangan Panitia sesuai kebijakan yang diumumkan.</li>
        <li>CuiTix tidak menjamin hasil lomba tertentu dan tidak bertanggung jawab atas perselisihan penilaian yang sepenuhnya berada pada kewenangan juri.</li>
      </ol>
    </>
  ),
  'Hak Kekayaan Intelektual': (
    <>
      <h2>Hak Kekayaan Intelektual</h2>
      <ol>
        <li>Desain, logo, nama, tulisan, antarmuka, algoritme, data sistem, dan materi visual pada CuiTix merupakan aset yang dilindungi hukum.</li>
        <li>Pengguna tidak boleh menyalin, mengubah, menjual, mendistribusikan, atau memanfaatkan aset CuiTix untuk kepentingan komersial tanpa izin tertulis.</li>
        <li>Nama merek, logo burung, foto, poster, dan dokumentasi lomba milik Panitia tetap menjadi hak masing-masing pemilik.</li>
        <li>Dengan mengunggah konten, Panitia menyatakan memiliki hak penggunaan atas konten tersebut atau telah memperoleh izin dari pemilik sah.</li>
        <li>CuiTix dapat meninjau atau menghapus konten yang diduga melanggar hak cipta, merek dagang, privasi, atau peraturan perundang-undangan.</li>
      </ol>
    </>
  ),
  'Materi Pemasaran': (
    <>
      <h2>Materi Pemasaran</h2>
      <p>CuiTix dapat menampilkan lomba atau penawaran khusus melalui email, notifikasi aplikasi, pesan singkat, media sosial, atau fitur promosi di situs. Panitia yang menggunakan promosi harus menyampaikan data lomba secara benar.</p>
      <ol>
        <li>Informasi promosi tidak boleh menyesatkan, memuat klaim tidak berdasar, atau menyiratkan dukungan resmi dari pihak yang tidak terlibat.</li>
        <li>Foto, video, atau testimoni yang digunakan untuk promosi wajib memiliki izin pemilik atau pihak terkait.</li>
        <li>Pengguna dapat mengatur preferensi komunikasi yang tersedia atau berhenti menerima pesan pemasaran non-transaksional.</li>
        <li>Pemberitahuan penting mengenai pembayaran, pembatalan, perubahan jadwal, atau keamanan akun tetap dapat dikirim meskipun pengguna menonaktifkan promosi.</li>
      </ol>
    </>
  ),
  'Penyelesaian Sengketa': (
    <>
      <h2>Penyelesaian Sengketa</h2>
      <p>Apabila terjadi kendala atau perselisihan, pengguna disarankan menghubungi tim CuiTix atau Panitia terlebih dahulu agar masalah dapat ditinjau secara cepat melalui bukti transaksi dan komunikasi tercatat.</p>
      <ol>
        <li>Pengaduan harus disampaikan melalui kanal resmi dengan menyertakan kode pendaftaran, bukti pembayaran, dan kronologi singkat.</li>
        <li>CuiTix akan melakukan pemeriksaan awal pada data platform dan meneruskan masalah operasional kepada pihak yang berwenang.</li>
        <li>Penyelesaian terbaik dilakukan melalui musyawarah. Apabila tidak tercapai kesepakatan, sengketa dapat diselesaikan menurut hukum Republik Indonesia.</li>
        <li>Pengguna setuju memakai alamat domisili atau pilihan forum yang sah sesuai ketentuan hukum yang berlaku di Indonesia.</li>
      </ol>
    </>
  ),
  'Lain - Lain': (
    <>
      <h2>Lain - Lain</h2>
      <ol>
        <li>Ketentuan ini berlaku dalam bahasa Indonesia. Versi terjemahan dapat disediakan untuk kemudahan, tetapi versi Indonesia menjadi acuan utama.</li>
        <li>CuiTix dapat memperbarui Ketentuan ini sewaktu-waktu. Versi terbaru akan menampilkan tanggal pembaruan yang dapat dilihat pengguna.</li>
        <li>Jika sebagian ketentuan dianggap tidak berlaku, ketentuan lain tetap berlaku sepenuhnya sepanjang dapat dilaksanakan.</li>
        <li>Kegagalan menerapkan satu ketentuan tidak selalu berarti pengabaian hak atau ketentuan lain.</li>
        <li>Pertanyaan mengenai ketentuan dapat dikirim melalui halaman Hubungi Kami atau email resmi CuiTix.</li>
      </ol>
      <p>Dengan melanjutkan penggunaan situs atau menyelesaikan pembelian, pengguna menyatakan telah membaca dan memahami Ketentuan Penggunaan CuiTix.</p>
    </>
  )
};

export default function SyaratKetentuanPage() {
  const [active, setActive] = useState<SectionName>('Definisi');

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Beranda" />
      <main>
        <section className="bg-[#0E2F73] py-12 text-white">
          <div className="mx-auto max-w-7xl px-4">
            <div>
              <p className="text-xl font-extrabold md:text-2xl">Syarat dan Ketentuan</p>

            </div>
          </div>
        </section>

        <section className="bg-gradient-to-br from-[#F8FBFF] via-[#EEF5FD] to-[#E7F1FB] py-10">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-[260px_1fr]">
              <aside className="h-fit rounded-xl border border-gray-200 p-2 md:sticky md:top-24">
                <nav className="space-y-1">
                  {sections.map((section) => (
                    <button
                      key={section}
                      type="button"
                      onClick={() => setActive(section)}
                      className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-left text-sm transition ${active === section ? 'bg-[#1687E5] font-bold text-white' : 'text-gray-700 hover:bg-sky-50'}`}
                    >
                      <span>{section}</span>
                      {active === section && <ChevronRight size={16} />}
                    </button>
                  ))}
                </nav>
              </aside>

              <article className="terms-content min-h-[480px] rounded-xl border border-gray-200 p-6 md:p-8">
                {content[active]}
              </article>
            </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

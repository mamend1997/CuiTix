import { PrismaClient, EventStatus, GantanganMode } from '@prisma/client';
import { hashPassword } from '../src/lib/password';

const prisma = new PrismaClient();

const eventDefaults = [
  { title: 'Piala Murai Batu Nasional 2026', slug: 'piala-murai-batu-nasional-2026', category: 'Nasional', birdType: 'Murai Batu', city: 'Jakarta', venue: 'Lapangan Banteng', starts: '2026-12-28T07:00:00+07:00', image: 'https://placehold.co/1200x675/0038A8/FFFFFF?text=Piala+Murai+Batu', price: 500000 },
  { title: 'Kejuaraan Cucak Ijo Jawa Barat', slug: 'kejuaraan-cucak-ijo-jabar', category: 'Regional', birdType: 'Cucak Ijo', city: 'Bandung', venue: 'GOR Pajajaran', starts: '2026-12-19T06:30:00+07:00', image: 'https://placehold.co/1200x675/126E52/FFFFFF?text=Cucak+Ijo+Jabar', price: 200000 },
  { title: 'Festival Lovebird Surabaya', slug: 'festival-lovebird-surabaya', category: 'Latpres', birdType: 'Lovebird', city: 'Surabaya', venue: 'Gelanggang Olahraga', starts: '2027-01-10T06:00:00+07:00', image: 'https://placehold.co/1200x675/C2415D/FFFFFF?text=Lovebird+Surabaya', price: 150000 },
  { title: 'Latber Kacer Istimewa Yogyakarta', slug: 'latber-kacer-istimewa-yogyakarta', category: 'Latber', birdType: 'Kacer', city: 'Yogyakarta', venue: 'Jogja Expo Center', starts: '2027-02-14T07:30:00+07:00', image: 'https://placehold.co/1200x675/BB6A13/FFFFFF?text=Kacer+Yogyakarta', price: 75000 }
];

async function main() {
  const requestedAdminPassword = process.env.ADMIN_INITIAL_PASSWORD;
  const passwordForNewAdmin = await hashPassword(requestedAdminPassword || 'admin123');
  await prisma.user.upsert({
    where: { email: 'admin@cuitix.id' },
    update: { role: 'ADMIN', ...(requestedAdminPassword ? { passwordHash: passwordForNewAdmin } : {}) },
    create: { fullName: 'Admin CuiTix', phone: '6281111111111', email: 'admin@cuitix.id', passwordHash: passwordForNewAdmin, role: 'ADMIN' }
  });
  const requestedEoPassword = process.env.EO_INITIAL_PASSWORD;
  const passwordForEo = await hashPassword(requestedEoPassword || 'cuitix-eo123');
  const eoUser = await prisma.user.upsert({
    where: { email: 'eo@cuitix.id' },
    update: { role: 'EO', ...(requestedEoPassword ? { passwordHash: passwordForEo } : {}) },
    create: { fullName: 'Panitia Kicau Nusantara', email: 'eo@cuitix.id', phone: '6281234567890', passwordHash: passwordForEo, role: 'EO' }
  });
  const organizer = await prisma.eventOrganizer.upsert({
    where: { userId: eoUser.id },
    update: { organizationName: 'Kicau Nusantara', contactName: 'Panitia Kicau Nusantara', phone: eoUser.phone ?? '6281234567890', city: 'Jakarta', status: 'APPROVED' },
    create: { userId: eoUser.id, organizationName: 'Kicau Nusantara', contactName: 'Panitia Kicau Nusantara', phone: eoUser.phone ?? '6281234567890', city: 'Jakarta', status: 'APPROVED' }
  });

  await prisma.siteSettings.upsert({
    where: { id: 'main' },
    update: {},
    create: {
      id: 'main', brandName: 'CuiTix', tagline: 'Tiket lomba kicau burung terpercaya',
      primaryColor: '#0038A8', aboutDescription: 'CuiTix membantu kicaumania menemukan lomba, mengamankan tiket, dan berkumpul dalam satu platform.',
      contactEmail: 'halo@cuitix.id', contactWhatsapp: '6281234567890', address: 'Indonesia',
      copyrightText: 'Copyright © 2026 CuiTix. Hak cipta dilindungi.',
      metaDescription: 'Temukan dan beli tiket lomba kicau burung di CuiTix.',
      socialLinks: { instagram: 'https://instagram.com/', tiktok: 'https://tiktok.com/', youtube: 'https://youtube.com/', facebook: 'https://facebook.com/' },
      appStoreLinks: { googlePlay: '', appStore: '' },
      announcementLinks: [{ label: 'Bantuan', href: '/faq' }], popularCities: ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta']
    }
  });

  const banners = [
    { title: 'Piala Murai Batu Nasional', imageUrl: 'https://placehold.co/1680x720/0038A8/FFFFFF?text=Piala+Murai+Batu+Nasional', targetUrl: '/events/piala-murai-batu-nasional-2026', order: 1 },
    { title: 'Festival Kicau Nusantara', imageUrl: 'https://placehold.co/1680x720/126E52/FFFFFF?text=Festival+Kicau+Nusantara', targetUrl: '/jelajah', order: 2 }
  ];
  for (const banner of banners) {
    const existing = await prisma.promoBanner.findFirst({ where: { title: banner.title } });
    if (existing) await prisma.promoBanner.update({ where: { id: existing.id }, data: banner });
    else await prisma.promoBanner.create({ data: banner });
  }

  const categoryNames = ['Latber', 'Latpres', 'Regional', 'Nasional', 'Spesial Murai'];
  for (const name of categoryNames) {
    const slug = name.toLowerCase().replaceAll(' ', '-');
    await prisma.eventCategory.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  }

  for (const item of eventDefaults) {
    const eventCategory = await prisma.eventCategory.findUniqueOrThrow({ where: { slug: item.category.toLowerCase() } });
    const startAt = new Date(item.starts);
    const eventData = {
      title: item.title, slug: item.slug,
      description: `Lomba ${item.birdType} terbuka untuk kicaumania. Hadiah dan peraturan lengkap tersedia di lokasi acara.`,
      category: item.birdType, city: item.city, venue: item.venue, address: `${item.venue}, ${item.city}`,
      posterUrl: item.image, bannerUrl: item.image, startAt,
      endAt: new Date(startAt.getTime() + 4 * 60 * 60 * 1000), eventDate: startAt,
      startTime: startAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), venueName: item.venue,
      status: EventStatus.PUBLISHED, eventCategoryId: eventCategory.id, organizerId: organizer.id
    };
    const event = await prisma.event.upsert({ where: { slug: item.slug }, update: eventData, create: eventData });
    const classSpecs = [
      { className: `Kelas Utama ${item.birdType}`, price: item.price, quota: 36, mode: GantanganMode.SELECT_NUMBER },
      { className: `Kelas VIP ${item.birdType}`, price: Math.round(item.price * 0.6), quota: 60, mode: GantanganMode.AUTO_RANDOM },
      { className: `Kelas Bintang ${item.birdType}`, price: Math.round(item.price * 0.3), quota: 80, mode: GantanganMode.AUTO_RANDOM }
    ];
    for (const spec of classSpecs) {
      const category = await prisma.ticketCategory.findFirst({ where: { eventId: event.id, name: spec.className } });
      const categoryData = { birdType: item.birdType, price: spec.price, quota: spec.quota, totalQuota: spec.quota, maxPerBooking: 4, maxPerUser: 4, gantanganMode: spec.mode, saleStartsAt: new Date(), saleEndsAt: startAt };
      const savedCategory = category
        ? await prisma.ticketCategory.update({ where: { id: category.id }, data: categoryData })
        : await prisma.ticketCategory.create({ data: { eventId: event.id, name: spec.className, ...categoryData } });
      const existingClass = await prisma.ticketClass.findFirst({ where: { eventId: event.id, className: spec.className } });
      const classData = { ticketCategoryId: savedCategory.id, birdType: item.birdType, price: spec.price, totalQuota: spec.quota, maxPerUser: 4, gantanganMode: spec.mode };
      if (existingClass) await prisma.ticketClass.update({ where: { id: existingClass.id }, data: classData });
      else await prisma.ticketClass.create({ data: { eventId: event.id, className: spec.className, ...classData } });
    }
  }

  const pages = [
    { slug: 'tentang-kami', title: 'Tentang CuiTix', content: '<h2>Tempat kicaumania bertemu</h2><p>CuiTix adalah platform tiket dan informasi lomba kicau burung yang menghubungkan penyelenggara dengan komunitas kicaumania.</p>' },
    { slug: 'cara-beli', title: 'Cara Beli Tiket', content: '<h2>Pesan tiket lomba</h2><ol><li>Pilih event dan kelas lomba.</li><li>Isi data peserta dengan benar.</li><li>Selesaikan pembayaran sebelum batas waktu.</li><li>Tunjukkan QR e-ticket saat check-in.</li></ol>' },
    { slug: 'cara-buat-event', title: 'Cara Buat Event', content: '<h2>Publikasikan lomba Anda</h2><p>Siapkan informasi acara, kelas, kuota, dan jadwal. Hubungi tim CuiTix untuk membantu penyelenggaraan.</p>' },
    { slug: 'biaya', title: 'Biaya Layanan', content: '<h2>Biaya layanan</h2><p>Biaya layanan ditampilkan secara transparan sebelum pembayaran.</p>' },
    { slug: 'syarat-ketentuan', title: 'Syarat & Ketentuan', content: '<h2>Syarat dan ketentuan</h2><p>Pemesanan tiket mengikuti aturan event dan kebijakan pembayaran yang berlaku.</p>' },
    { slug: 'kebijakan-privasi', title: 'Kebijakan Privasi', content: '<h2>Privasi Anda</h2><p>Data peserta digunakan untuk pemesanan, pembayaran, dan kebutuhan penyelenggaraan acara.</p>' },
    { slug: 'faq', title: 'Pertanyaan Umum', content: '<h2>FAQ</h2><h3>Bagaimana cara check-in?</h3><p>Tunjukkan QR e-ticket yang dikirim setelah pembayaran berhasil.</p>' }
  ];
  for (const page of pages) {
    await prisma.staticPage.upsert({ where: { slug: page.slug }, update: {}, create: page });
  }
}

main().finally(() => prisma.$disconnect());

import { Facebook, Instagram, Youtube, Music2 } from 'lucide-react';

type FooterSettings = { brandName?: string | null; aboutDescription?: string | null; contactEmail?: string | null; contactWhatsapp?: string | null; copyrightText?: string | null; socialLinks?: unknown; popularCities?: unknown };

export function Footer({ settings }: { settings?: FooterSettings | null }) {
  const partners = ['MERPATI', 'GACOAN', 'BIRD CLUB', 'NUSANTARA', 'KICAU HQ', 'AVIAN'];
  const aboutLinks = ['Tentang Cuitix', 'Kebijakan Privasi', 'Syarat & Ketentuan', 'Hubungi Kami', 'FAQ', 'Daftar sebagai EO'];
  const links = settings?.socialLinks && typeof settings.socialLinks === 'object' && !Array.isArray(settings.socialLinks) ? settings.socialLinks as Record<string, string> : {};
  const cities = Array.isArray(settings?.popularCities) ? settings.popularCities.filter((city): city is string => typeof city === 'string') : [];
  return (
    <footer className="border-t border-white/10 bg-gradient-to-r from-[#0E2F73] via-[#12539A] to-[#1687E5] pb-6 pt-12 text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 md:grid-cols-[0.8fr_1.7fr_0.8fr]">
        <div>
          <h3 className="mb-3 text-sm font-bold text-white">Tentang {settings?.brandName || 'Kami'}</h3>
          {settings?.aboutDescription && <p className="mb-3 max-w-xs text-xs leading-5 text-white/75">{settings.aboutDescription}</p>}
          <ul className="space-y-2">{aboutLinks.map((link) => <li key={link}><a href={link === 'Tentang Cuitix' ? '/page/tentang-kami' : link === 'Kebijakan Privasi' ? '/page/kebijakan-privasi' : link === 'Syarat & Ketentuan' ? '/page/syarat-ketentuan' : link === 'Hubungi Kami' ? '/hubungi-kami' : link === 'FAQ' ? '/page/faq' : link === 'Daftar sebagai EO' ? '/eo/register' : '#'} className="text-xs text-white/75 hover:text-white">{link}</a></li>)}</ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold text-white">Partnership</h3>
          <div className="grid grid-cols-3 gap-2">
            {partners.map((partner, index) => (
              <div key={partner} className="flex h-12 items-center justify-center rounded-lg border border-white/20 bg-white/10 px-2 text-[10px] font-extrabold tracking-wide text-white" aria-label={`Partner ${partner}`}>
                <span className={`mr-1.5 h-5 w-5 rounded-full ${index % 3 === 0 ? 'bg-[#1687E5]' : index % 3 === 1 ? 'bg-emerald-500' : 'bg-gray-800'}`} />
                {partner}
              </div>
            ))}
          </div>
          {cities.length > 0 && <p className="mt-4 text-xs leading-5 text-white/75">Kota populer: {cities.join(' · ')}</p>}
        </div>
        <div><h3 className="mb-3 text-sm font-bold text-white">Ikuti Kami</h3>
          <div className="flex gap-2"><a href={links.instagram || '#'} aria-label="Instagram" className="rounded-md bg-pink-600 p-2 text-white"><Instagram size={16} /></a><a href={links.tiktok || '#'} aria-label="TikTok" className="rounded-md bg-gray-900 p-2 text-white"><Music2 size={16} /></a><a href={links.youtube || '#'} aria-label="YouTube" className="rounded-md bg-red-600 p-2 text-white"><Youtube size={16} /></a><a href={links.facebook || '#'} aria-label="Facebook" className="rounded-md bg-blue-700 p-2 text-white"><Facebook size={16} /></a></div>
          {settings?.contactEmail && <a className="mt-3 block text-xs text-white/75" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
          {settings?.contactWhatsapp && <a className="mt-1 block text-xs text-white/75" href={`https://wa.me/${settings.contactWhatsapp}`}>WhatsApp CS</a>}
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-7xl border-t border-white/20 px-4 pt-5 text-center text-xs text-white/70">{settings?.copyrightText || 'Copyright © 2026 CuiTix. Hak cipta dilindungi.'}</div>
    </footer>
  );
}

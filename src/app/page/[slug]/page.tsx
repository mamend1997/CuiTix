import { notFound } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { prisma } from '@/lib/prisma';
import sanitizeHtml from 'sanitize-html';
export const dynamic = 'force-dynamic';

export default async function StaticContentPage({ params }: { params: { slug: string } }) {
  const [page, settings] = await Promise.all([
    prisma.staticPage.findUnique({ where: { slug: params.slug } }),
    prisma.siteSettings.findUnique({ where: { id: 'main' } })
  ]);
  if (!page) notFound();
  const safeContent = sanitizeHtml(page.content, {
    allowedTags: ['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'blockquote', 'br', 'hr', 'code', 'pre'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) }
  });
  return <><Navbar settings={settings}/><main className="mx-auto min-h-[65vh] max-w-4xl px-4 py-12"><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">CuiTix</p><h1 className="mt-2 text-3xl font-extrabold text-slate-950">{page.title}</h1><article className="static-page-content mt-8 max-w-none" dangerouslySetInnerHTML={{ __html: safeContent }}/><p className="mt-10 border-t pt-4 text-xs text-slate-500">Diperbarui {page.updatedAt.toLocaleDateString('id-ID')}</p></main><Footer settings={settings}/></>;
}

'use client';

import { useState } from 'react';
type Organizer = { id: string; organizationName: string; contactName: string; phone: string; city: string; status: string; createdAt: string | Date; user: { email: string | null }; _count: { events: number } };
export function OrganizerReviewPanel({ initial }: { initial: Organizer[] }) {
  const [organizers, setOrganizers] = useState(initial);
  const [message, setMessage] = useState('');
  async function setStatus(id: string, status: 'APPROVED' | 'SUSPENDED' | 'PENDING_VERIFICATION') {
    const response = await fetch('/api/admin/organizers', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || 'Perubahan gagal.'); return; }
    setOrganizers(organizers.map((organizer) => organizer.id === id ? { ...organizer, status } : organizer));
    setMessage('Status EO diperbarui.');
  }
  return <section className="space-y-5"><header><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Super Admin</p><h1 className="mt-1 text-2xl font-extrabold">Verifikasi Event Organizer</h1></header>{message && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-3 text-sm">{message}</p>}<div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Organisasi</th><th>Penanggung jawab</th><th>Kontak</th><th>Event</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{organizers.map((organizer) => <tr key={organizer.id} className="border-t"><td className="p-4 font-bold">{organizer.organizationName}<small className="block font-normal text-slate-500">{organizer.user.email || organizer.phone}</small><small className="block font-normal text-slate-500">{organizer.city} · {new Date(organizer.createdAt).toLocaleDateString('id-ID')}</small></td><td>{organizer.contactName}</td><td>{organizer.phone}</td><td>{organizer._count.events}</td><td className="font-bold">{organizer.status}</td><td><div className="flex gap-2">{organizer.status !== 'APPROVED' && <button onClick={() => setStatus(organizer.id, 'APPROVED')} className="rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Setujui</button>}{organizer.status !== 'SUSPENDED' && <button onClick={() => setStatus(organizer.id, 'SUSPENDED')} className="rounded border border-red-300 px-3 py-2 text-xs font-bold text-red-700">Tangguhkan</button>}{organizer.status !== 'PENDING_VERIFICATION' && <button onClick={() => setStatus(organizer.id, 'PENDING_VERIFICATION')} className="text-xs font-bold text-slate-600">Reset</button>}</div></td></tr>)}{!organizers.length && <tr><td colSpan={6} className="p-8 text-center text-slate-500">Belum ada pendaftaran EO.</td></tr>}</tbody></table></div></section>;
}

'use client';

import { Printer } from 'lucide-react';
export function PrintButton() { return <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 print:hidden"><Printer size={16}/> Cetak / PDF</button>; }

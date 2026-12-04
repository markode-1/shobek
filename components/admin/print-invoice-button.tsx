'use client';

import { Printer } from 'lucide-react';

export function PrintInvoiceButton() {
  return <button type="button" onClick={() => window.print()} className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white print:hidden"><Printer size={16} className="me-2 inline"/>طباعة الفاتورة</button>;
}

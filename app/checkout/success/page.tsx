import Link from 'next/link';
import { CheckCircle2, PackageCheck } from 'lucide-react';

export const metadata = { title: 'تم استلام الطلب', robots: { index: false, follow: false } };

export default async function Success({ searchParams }: { searchParams: Promise<{ number?: string; total?: string; method?: string }> }) {
  const params = await searchParams;
  return <main className="container grid min-h-screen place-items-center py-12">
    <section className="w-full max-w-xl rounded-3xl border p-8 text-center shadow-sm">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 size={34}/></span>
      <h1 className="mt-5 text-2xl font-extrabold">استلمنا طلبك</h1>
      <p className="mt-3 text-sm leading-7 text-slate-600">شكرًا لطلبك من شبيك لبيك. تم التحقق من الأسعار والمخزون عند تسجيل الطلب.</p>
      {params.number && <div className="mt-6 rounded-xl bg-slate-50 p-4"><span className="text-xs text-slate-500">رقم الطلب</span><b dir="ltr" className="mt-1 block font-mono text-lg">{params.number}</b>{params.total && <p className="mt-2 text-sm">الإجمالي المحسوب: {Number(params.total).toLocaleString('ar-EG')} ج.م</p>}</div>}
      {params.method === 'cash_on_delivery'
        ? <p className="mt-4 text-xs text-slate-500">الدفع نقدًا عند الاستلام. تبقى حالة الدفع غير مدفوع حتى تحصيل المبلغ.</p>
        : <p className="mt-4 rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-900">وصلنا إثبات التحويل الذي رفعته أثناء اختيار وسيلة الدفع. سيبقى قيد مراجعة الإدارة.</p>}
      <Link href="/products" className="gold-button mt-6 inline-flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-bold"><PackageCheck size={17}/> متابعة التسوق</Link>
    </section>
  </main>;
}

import Link from 'next/link';
import { FileText, ReceiptText } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { formatPrice } from '@/lib/money';
import { OrderStatus } from '@/components/admin/order-status';
import { CodCollect } from '@/components/admin/cod-collect';
import { paymentMethodLabel, paymentStatusLabel } from '@/lib/order-labels';

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const params = await searchParams;
  const db = await createClient();
  if (!db) return <p className="rounded-xl bg-amber-50 p-5 text-sm text-amber-900">اتصال المتجر غير مهيأ.</p>;

  let query = db.from('orders').select('id,order_number,customer_name,phone,total,payment_method,payment_status,status,created_at').order('created_at', { ascending: false }).limit(100);
  if (params.status) query = query.eq('status', params.status);
  const { data, error } = await query;

  const orderIds = (data || []).map(order => order.id);
  const receiptUrls = new Map<string, string>();
  if (orderIds.length) {
    const { data: proofs } = await db.from('payment_proofs').select('order_id,storage_path,created_at').in('order_id', orderIds).order('created_at', { ascending: false });
    for (const proof of proofs || []) {
      if (receiptUrls.has(proof.order_id)) continue;
      const { data: signed } = await db.storage.from('payment-proofs').createSignedUrl(proof.storage_path, 300);
      if (signed?.signedUrl) receiptUrls.set(proof.order_id, signed.signedUrl);
    }
  }

  return <>
    <div className="mb-6"><span className="section-kicker">معالجة الطلبات</span><h1 className="section-title mt-1">الطلبات</h1></div>
    {error ? <div className="rounded-xl bg-amber-50 p-5 text-sm text-amber-900">تعذر قراءة الطلبات. تحقق من صلاحية orders.read.</div> : <div className="grid gap-3">
      {(data || []).map(order => <article key={order.id} className="rounded-2xl border bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><b dir="ltr" className="font-mono">{order.order_number}</b><p className="mt-2 text-sm">{order.customer_name} · <span dir="ltr">{order.phone}</span></p><p className="mt-1 text-xs text-slate-500">{new Date(order.created_at).toLocaleString('ar-EG')} · {paymentMethodLabel(order.payment_method)}</p></div>
          <div className="text-left"><b>{formatPrice(Number(order.total))}</b><p className="mt-1 text-xs text-amber-800">{paymentStatusLabel(order.payment_status)}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4">
          <OrderStatus id={order.id} status={order.status}/>
          <Link href={`/admin/orders/${order.id}/invoice`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border border-blue-200 px-3 text-xs font-semibold text-blue-800 hover:bg-blue-50"><FileText size={15}/>عرض الفاتورة</Link>
          {receiptUrls.get(order.id) && <a href={receiptUrls.get(order.id)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-200 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"><ReceiptText size={15}/>عرض الإيصال</a>}
          {order.payment_method === 'cash_on_delivery' && order.payment_status === 'unpaid' && ['delivered', 'completed'].includes(order.status) && <CodCollect id={order.id}/>}
        </div>
      </article>)}
      {!data?.length && <p className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">لا توجد طلبات مطابقة.</p>}
    </div>}
  </>;
}

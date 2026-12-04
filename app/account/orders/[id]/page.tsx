import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { formatPrice } from '@/lib/money';
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from '@/lib/order-labels';

export const metadata = { title: 'تفاصيل الطلب', robots: { index: false, follow: false } };

export default async function OrderDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound();
  const db = await createClient();
  if (!db) return notFound();
  const { data: order } = await db.from('orders').select('id,order_number,status,payment_status,payment_method,customer_name,phone,shipping_address,subtotal,shipping_fee,discount,total,created_at').eq('id', id).maybeSingle();
  if (!order) return notFound();
  const [{ data: items }, { data: history }] = await Promise.all([
    db.from('order_items').select('product_name,product_sku,product_image,unit_price,quantity,line_total').eq('order_id', id),
    db.from('order_status_history').select('old_status,new_status,note,created_at').eq('order_id', id).order('created_at'),
  ]);
  const address = order.shipping_address as { governorate?: string; city?: string; district?: string; address_line?: string; notes?: string };

  return <main className="container max-w-3xl py-10">
    <Link href="/account/orders" className="text-xs text-slate-500">طلباتي / تفاصيل الطلب</Link>
    <div className="mt-5 flex flex-wrap justify-between gap-3"><div><h1 className="text-xl font-extrabold">طلب {order.order_number}</h1><p className="mt-2 text-sm text-slate-500">{new Date(order.created_at).toLocaleString('ar-EG')}</p></div><span className="h-fit rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800">{orderStatusLabel(order.status)}</span></div>
    <section className="mt-6 rounded-2xl border bg-white p-5"><h2 className="font-bold">المنتجات</h2><div className="mt-4 grid gap-3">{(items || []).map((item, index) => <div key={index} className="flex justify-between gap-4 border-b pb-3 text-sm"><span>{item.product_name} × {item.quantity}</span><b>{formatPrice(Number(item.line_total))}</b></div>)}</div><div className="mt-4 flex justify-between text-sm"><span>المنتجات</span><span>{formatPrice(Number(order.subtotal))}</span></div><div className="mt-2 flex justify-between text-sm"><span>الشحن</span><span>{formatPrice(Number(order.shipping_fee))}</span></div>{Number(order.discount)>0&&<div className="mt-2 flex justify-between text-sm text-emerald-700"><span>الخصم</span><span>-{formatPrice(Number(order.discount))}</span></div>}<div className="mt-4 flex justify-between border-t pt-4 font-bold"><span>الإجمالي</span><span>{formatPrice(Number(order.total))}</span></div></section>
    <section className="mt-5 rounded-2xl border bg-white p-5"><h2 className="font-bold">التوصيل والدفع</h2><p className="mt-3 text-sm text-slate-600">{[address.governorate, address.city, address.district, address.address_line].filter(Boolean).join(' · ')}</p><p className="mt-2 text-sm">{paymentMethodLabel(order.payment_method)} · {paymentStatusLabel(order.payment_status)}</p></section>
    <section className="mt-5 rounded-2xl border bg-white p-5"><h2 className="font-bold">تحديثات الطلب</h2><div className="mt-4 grid gap-4">{(history || []).map((entry, index) => <div key={index} className="border-r-2 border-blue-500 pr-4"><b className="text-sm">{orderStatusLabel(entry.new_status)}</b><p className="mt-1 text-xs text-slate-500">{new Date(entry.created_at).toLocaleString('ar-EG')}{entry.note ? ' · ' + entry.note : ''}</p></div>)}</div></section>
  </main>;
}

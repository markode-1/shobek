import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { formatPrice } from '@/lib/money';
import { PrintInvoiceButton } from '@/components/admin/print-invoice-button';
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from '@/lib/order-labels';

export const metadata = { title: 'فاتورة الطلب', robots: { index: false, follow: false } };

export default async function OrderInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await createClient();
  if (!db) notFound();
  const [{ data: order }, { data: items }] = await Promise.all([
    db.from('orders').select('id,order_number,customer_name,email,phone,shipping_address,subtotal,shipping_fee,discount,total,payment_method,payment_status,status,created_at').eq('id', id).maybeSingle(),
    db.from('order_items').select('product_name,product_sku,unit_price,quantity,line_total').eq('order_id', id),
  ]);
  if (!order) notFound();
  const address = order.shipping_address as { governorate?: string; city?: string; district?: string; address_line?: string; notes?: string };

  return <main className="mx-auto min-h-screen max-w-4xl bg-white p-5 text-slate-900 sm:p-10 print:max-w-none print:p-0">
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><p className="text-sm font-bold text-blue-700">شبيك لبيك</p><h1 className="mt-2 text-3xl font-extrabold">فاتورة طلب</h1><p className="mt-2 text-sm text-slate-500">رقم الفاتورة: <b dir="ltr">{order.order_number}</b></p></div>
      <PrintInvoiceButton/>
    </div>
    <div className="grid gap-6 sm:grid-cols-2">
      <section><h2 className="font-bold">بيانات العميل</h2><p className="mt-2 text-sm">{order.customer_name}</p><p dir="ltr" className="mt-1 text-right text-sm">{order.phone}</p>{order.email&&<p dir="ltr" className="mt-1 text-right text-sm">{order.email}</p>}</section>
      <section><h2 className="font-bold">عنوان التوصيل</h2><p className="mt-2 text-sm leading-6">{[address.governorate,address.city,address.district,address.address_line].filter(Boolean).join('، ')||'—'}</p></section>
      <section><h2 className="font-bold">تفاصيل الطلب</h2><p className="mt-2 text-sm">التاريخ: {new Date(order.created_at).toLocaleDateString('ar-EG')}</p><p className="mt-1 text-sm">الحالة: {orderStatusLabel(order.status)}</p></section>
      <section><h2 className="font-bold">الدفع</h2><p className="mt-2 text-sm">{paymentMethodLabel(order.payment_method)}</p><p className="mt-1 text-sm">{paymentStatusLabel(order.payment_status)}</p></section>
    </div>
    <div className="mt-8 overflow-x-auto rounded-xl border"><table className="w-full min-w-[550px] text-right text-sm"><thead className="bg-blue-50"><tr><th className="p-3">المنتج</th><th className="p-3">SKU</th><th className="p-3">السعر</th><th className="p-3">الكمية</th><th className="p-3">الإجمالي</th></tr></thead><tbody>{(items||[]).map((item,index)=><tr key={index} className="border-t"><td className="p-3 font-semibold">{item.product_name}</td><td dir="ltr" className="p-3 text-right">{item.product_sku||'—'}</td><td className="p-3">{formatPrice(Number(item.unit_price))}</td><td className="p-3">{item.quantity}</td><td className="p-3">{formatPrice(Number(item.line_total))}</td></tr>)}</tbody></table></div>
    <div className="ms-auto mt-6 grid max-w-sm gap-3 text-sm"><div className="flex justify-between"><span>قيمة المنتجات</span><b>{formatPrice(Number(order.subtotal))}</b></div><div className="flex justify-between"><span>الشحن</span><b>{formatPrice(Number(order.shipping_fee))}</b></div>{Number(order.discount)>0&&<div className="flex justify-between"><span>الخصم</span><b>-{formatPrice(Number(order.discount))}</b></div>}<div className="flex justify-between border-t pt-3 text-lg"><span className="font-bold">الإجمالي</span><b>{formatPrice(Number(order.total))}</b></div></div>
    {address.notes&&<p className="mt-8 border-t pt-4 text-sm text-slate-600">ملاحظات التوصيل: {address.notes}</p>}
    <p className="mt-10 border-t pt-4 text-center text-xs text-slate-500">شكرًا لتسوقك من شبيك لبيك.</p>
  </main>;
}

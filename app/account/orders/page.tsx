import Link from 'next/link';
import { Brand } from '@/components/brand';
import { AuthForm } from '@/components/auth-form';
import { Footer } from '@/components/footer';
import { createClient } from '@/lib/supabase/server';
import { formatPrice } from '@/lib/money';
import { orderStatusLabel, paymentStatusLabel } from '@/lib/order-labels';

export const metadata = { title: 'طلباتي وتتبع الطلبات', robots: { index: false, follow: false } };

export default async function MyOrders() {
  const db = await createClient();
  const { data: { user } } = await db?.auth.getUser() || { data: { user: null } };

  if (!user) return <>
    <main className="container grid min-h-[70vh] place-items-center py-12">
      <section className="w-full max-w-[460px] rounded-3xl border border-slate-100 p-7 shadow-[0_15px_60px_#1725540b] sm:p-10">
        <Brand />
        <h1 className="mt-8 text-2xl font-extrabold">تتبع طلباتك</h1>
        <p className="mt-2 text-sm text-slate-500">سجّل الدخول لعرض طلباتك ومتابعة حالة كل طلب.</p>
        <AuthForm mode="signin" nextPath="/account/orders" />
      </section>
    </main>
    <Footer />
  </>;

  const { data: customer } = await db!.from('customers').select('id').eq('user_id', user.id).maybeSingle();
  const { data: orders, error } = customer
    ? await db!.from('orders').select('id,order_number,total,status,payment_status,created_at').eq('customer_id', customer.id).order('created_at', { ascending: false }).limit(50)
    : { data: [], error: null };

  return <>
    <main className="container min-h-[65vh] py-10">
      <div className="mb-7 flex items-center justify-between">
        <div><Link href="/account" className="text-xs text-slate-500">حسابي</Link><span className="section-kicker mt-3 block">متابعة المشتريات</span><h1 className="section-title mt-1">طلباتي وتتبع الطلبات</h1></div>
        <Brand compact />
      </div>
      {error
        ? <p className="rounded-xl bg-rose-50 p-5 text-sm text-rose-700">تعذر تحميل الطلبات. أعد المحاولة لاحقًا.</p>
        : orders?.length
          ? <div className="grid gap-3">{orders.map(order => <Link key={order.id} href={`/account/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/30">
            <div><b dir="ltr" className="font-mono text-sm">{order.order_number}</b><p className="mt-1 text-xs text-slate-500">{new Date(order.created_at).toLocaleDateString('ar-EG')}</p></div>
            <div className="flex flex-wrap items-center gap-3"><span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">{orderStatusLabel(order.status)}</span><span className="text-xs text-slate-500">{paymentStatusLabel(order.payment_status)}</span><b className="text-sm">{formatPrice(Number(order.total))}</b></div>
          </Link>)}</div>
          : <section className="rounded-2xl border bg-white p-8 text-center"><p className="font-bold">لا توجد طلبات مرتبطة بالحساب حتى الآن.</p><Link href="/products" className="mt-4 inline-flex h-11 items-center rounded-xl bg-blue-700 px-5 text-sm font-bold text-white">ابدأ التسوق</Link></section>}
    </main>
    <Footer />
  </>;
}

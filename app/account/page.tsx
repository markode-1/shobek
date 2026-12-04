import Link from 'next/link';
import { Brand } from '@/components/brand';
import { AuthForm } from '@/components/auth-form';
import { Footer } from '@/components/footer';
import { createClient } from '@/lib/supabase/server';
import { AccountPanel } from '@/components/account-panel';
import { LayoutDashboard, ClipboardList } from 'lucide-react';
import { hasDashboardAccess } from '@/lib/admin-access';

export const metadata = { title: 'حسابي', robots: { index: false, follow: false } };

export default async function Account({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  const params = await searchParams;
  const db = await createClient();
  const { data: { user } } = await db?.auth.getUser() || { data: { user: null } };

  if (!user) return <>
    <main className="container grid min-h-[70vh] place-items-center py-12">
      <section className="w-full max-w-[460px] rounded-3xl border border-slate-100 p-7 shadow-[0_15px_60px_#1725540b] sm:p-10">
        <Brand />
        <h1 className="mt-8 text-2xl font-extrabold">أهلًا بعودتك</h1>
        <p className="mt-2 text-sm text-slate-500">سجّل الدخول لإدارة حسابك ومعلوماتك.</p>
        {params.auth === 'google-error' && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">تعذر تسجيل الدخول عبر Google. تأكد من إعداد مزود Google في Supabase ثم حاول مجددًا.</p>}
        <AuthForm mode="signin" />
        <div className="mt-6 border-t pt-5 text-center"><Link href="/" className="text-sm text-slate-500">العودة للتسوق</Link></div>
      </section>
    </main>
    <Footer />
  </>;

  const [{ data: profile }] = await Promise.all([
    db!.from('profiles').select('full_name,phone').eq('id', user.id).maybeSingle(),
  ]);
  const canSeeDashboard = await hasDashboardAccess(db!, user.id);

  return <>
    <main className="container min-h-[65vh] py-10">
      <div className="mb-7 flex items-center justify-between">
        <div><span className="section-kicker">مساحتك</span><h1 className="section-title mt-1">حسابي</h1></div>
        <Brand compact />
      </div>
      {canSeeDashboard && <Link href="/admin" className="gold-button mb-4 flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-bold"><LayoutDashboard size={18} />لوحة التحكم</Link>}
      <Link href="/account/orders" className="mb-6 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 font-bold text-blue-800 transition hover:bg-blue-100"><ClipboardList size={18} />طلباتي وتتبع الطلبات</Link>
      <AccountPanel name={profile?.full_name || String(user.user_metadata?.full_name || '')} phone={profile?.phone || ''} />
    </main>
    <Footer />
  </>;
}

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AdminLogout } from '@/components/admin/logout';
import { AdminNavigation } from '@/components/admin/admin-navigation';
import type { NavigationItem } from '@/components/admin/admin-navigation';
import { hasDashboardAccess } from '@/lib/admin-access';

export const metadata = { title: 'إدارة المتجر', robots: { index: false, follow: false } };

const navItems: (NavigationItem & { permission?: string })[] = [
  { icon: 'dashboard', label: 'الرئيسية', href: '/admin' },
  { icon: 'products', label: 'المنتجات', href: '/admin/products', permission: 'products.read' },
  { icon: 'categories', label: 'الأقسام', href: '/admin/categories', permission: 'content.manage' },
  { icon: 'banners', label: 'البنرات', href: '/admin/banners', permission: 'content.manage' },
  { icon: 'coupons', label: 'الخصومات والأكواد', href: '/admin/coupons', permission: 'settings.manage' },
  { icon: 'orders', label: 'الطلبات', href: '/admin/orders', permission: 'orders.read' },
  { icon: 'payments', label: 'المدفوعات', href: '/admin/payments', permission: 'payments.review' },
  { icon: 'inventory', label: 'المخزون', href: '/admin/inventory', permission: 'inventory.manage' },
  { icon: 'staff', label: 'الموظفون', href: '/admin/staff', permission: 'staff.manage' },
  { icon: 'settings', label: 'الإعدادات', href: '/admin/settings', permission: 'settings.manage' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const db = await createClient();
  if (!db) redirect('/account');
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/account');
  if (!(await hasDashboardAccess(db, user.id))) redirect('/');

  const checks = await Promise.all(navItems.map(item =>
    item.permission
      ? db.rpc('has_permission', { permission_code: item.permission })
      : Promise.resolve({ data: true, error: null }),
  ));
  const visibleItems = navItems
    .filter((item, index) => !item.permission || (!checks[index].error && checks[index].data === true))
    .map(({ icon, label, href }) => ({ icon, label, href }));

  return (
    <div dir="rtl" className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b bg-white">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link href="/admin" className="font-extrabold text-blue-800">
            شبيك لبيك <span className="ms-2 text-xs font-normal text-slate-500">إدارة المتجر</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden max-w-56 truncate text-xs text-slate-500 sm:inline">{user.email}</span>
            <AdminLogout />
          </div>
        </div>
      </header>
      <div className="container grid gap-4 py-5 md:grid-cols-[210px_minmax(0,1fr)] md:gap-6">
        <AdminNavigation items={visibleItems} />
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

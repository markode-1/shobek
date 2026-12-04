'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Boxes, Image, LayoutDashboard, Menu, Package, Settings, ShoppingCart, Store, Tags, TicketPercent, Users, Wallet, X } from 'lucide-react';

const icons = { dashboard: LayoutDashboard, products: Package, categories: Tags, banners: Image, coupons: TicketPercent, orders: ShoppingCart, payments: Wallet, inventory: Boxes, staff: Users, settings: Settings };
type IconName = keyof typeof icons;
export type NavigationItem = { icon: IconName; label: string; href: string };

export function AdminNavigation({ items }: { items: NavigationItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isActive(href: string) {
    return href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  }

  const links = items.map(({ icon, label, href }) => {
    const Icon = icons[icon];
    return (
    <Link
      key={href}
      href={href}
      aria-current={isActive(href) ? 'page' : undefined}
      onClick={() => setOpen(false)}
      className={`flex min-h-11 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${isActive(href) ? 'bg-blue-700 text-white shadow-sm' : 'bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-800'}`}
    >
      <Icon size={18} />
      <span>{label}</span>
    </Link>
    );
  });

  return <div className="min-w-0 md:sticky md:top-5 md:max-h-[calc(100vh-2.5rem)] md:self-start">
    <div className="mb-2 flex items-center justify-between rounded-xl border border-blue-100 bg-white px-4 py-3 md:hidden">
      <span className="text-sm font-bold text-blue-900">قائمة لوحة التحكم</span>
      <button type="button" aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'} aria-expanded={open} aria-controls="admin-navigation-links" onClick={() => setOpen(value => !value)} className="grid size-10 place-items-center rounded-lg text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-700">
        {open ? <X size={21} /> : <Menu size={22} />}
      </button>
    </div>
    <nav id="admin-navigation-links" aria-label="قائمة لوحة التحكم" className={`${open ? 'grid' : 'hidden'} content-start gap-2 rounded-2xl border border-blue-100 bg-blue-50/70 p-3 md:grid md:max-h-[calc(100vh-2.5rem)] md:overflow-y-auto`}>
      {links}
      <Link href="/" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm font-semibold text-blue-800 transition hover:bg-blue-50">
        <Store size={18} />
        <span>العودة إلى المتجر</span>
      </Link>
    </nav>
  </div>;
}

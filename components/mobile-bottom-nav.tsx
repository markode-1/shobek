'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, House, LayoutGrid, Search, ClipboardList } from 'lucide-react';

const links = [
  { href: '/', label: 'الرئيسية', icon: House },
  { href: '/categories', label: 'الأقسام', icon: LayoutGrid },
  { href: '/search', label: 'البحث', icon: Search },
  { href: '/account/orders', label: 'تتبع الطلبات', icon: ClipboardList },
  { href: '/wishlist', label: 'المفضلة', icon: Heart },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="التنقل الرئيسي للهاتف" className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-blue-100 bg-white/95 px-1 pt-2 shadow-[0_-8px_24px_#1e3a8a12] backdrop-blur md:hidden">
      {links.map(({ href, label, icon: Icon }) => {
        const active = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`flex min-w-0 flex-col items-center gap-1 pb-[calc(env(safe-area-inset-bottom)+0.35rem)] text-[10px] font-semibold ${active ? 'text-blue-700' : 'text-slate-500'}`}>
          <Icon size={20} strokeWidth={active ? 2.5 : 1.8}/>
          <span className="max-w-full truncate">{label}</span>
        </Link>;
      })}
    </nav>
  );
}

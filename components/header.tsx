'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Search, UserRound, Heart, ShoppingBag, Menu, X } from 'lucide-react';
import { Brand } from '@/components/brand';
import type { Category } from '@/types/store';
import { useCart } from '@/hooks/use-cart';

const storePages = [
  { href: '/categories', label: 'كل الأقسام' },
  { href: '/search', label: 'البحث عن منتج' },
  { href: '/account/orders', label: 'تتبع الطلبات' },
  { href: '/wishlist', label: 'المفضلة' },
  { href: '/cart', label: 'سلة المشتريات' },
  { href: '/about', label: 'من نحن' },
  { href: '/contact', label: 'اتصل بنا' },
  { href: '/faq', label: 'الأسئلة الشائعة' },
  { href: '/shipping', label: 'الشحن والاسترجاع' },
  { href: '/terms', label: 'الشروط والأحكام' },
  { href: '/privacy', label: 'سياسة الخصوصية' },
  { href: '/account', label: 'حسابي' },
];

export function Header({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const cart = useCart();
  const closeMenu = () => setOpen(false);

  return <>
    <div className="top-strip"><div className="container flex h-9 items-center justify-center gap-2"><span className="text-[#3b82f6]">✦</span><span>كل ما تحتاجه لهاتفك في مكان واحد</span><span className="hidden text-white/50 sm:inline">—</span><span className="hidden text-white/75 sm:inline">تسوق براحة، وشبيك لبيك</span><span className="text-[#3b82f6]">✦</span></div></div>
    <header className="header-main">
      <div className="container flex min-h-[86px] items-center gap-5">
        <button type="button" onClick={() => setOpen(value => !value)} aria-label={open ? 'إغلاق القائمة' : 'فتح قائمة المتجر'} aria-expanded={open} aria-controls="store-mobile-menu" className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 md:hidden">{open ? <X size={20} /> : <Menu size={20} />}</button>
        <Brand />
        <form action="/search" className="search-shell mx-auto hidden h-12 max-w-[540px] flex-1 items-center gap-3 px-4 md:flex"><Search size={19} className="text-slate-400" /><input name="q" placeholder="بتدور على إيه؟ موبايل، سماعة، شاحن..." className="w-full bg-transparent text-sm outline-none" /><button className="rounded-lg bg-[#1e40af] px-4 py-2 text-xs font-bold text-white">ابحث</button></form>
        <div className="header-actions ms-auto flex items-center gap-4 text-[#1e40af]"><Link href="/account" className="hidden items-center gap-2 sm:flex"><UserRound size={21} /><span className="hidden text-xs md:block">حسابي</span></Link><Link href="/wishlist" aria-label="المفضلة"><Heart size={21} /></Link><Link href="/cart" aria-label="السلة" className="relative"><ShoppingBag size={22} /><span className="absolute -right-2 -top-2 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#3b82f6] px-1 text-[10px] font-bold">{cart.count}</span></Link></div>
      </div>
      <div className="container pb-3 md:hidden"><form action="/search" className="search-shell flex h-11 items-center gap-3 px-3"><Search size={18} className="text-slate-400" /><input name="q" placeholder="ابحث عن منتج..." className="w-full bg-transparent text-sm outline-none" /></form></div>
    </header>
    <nav aria-label="الأقسام الرئيسية" className="category-nav hidden md:block"><div className="container flex h-[50px] items-center gap-8 text-[13px] font-semibold"><Link href="/products" className="text-[#2563eb]">كل المنتجات</Link>{categories.slice(0, 7).map(category => <Link key={category.id} href={'/category/' + category.slug} className="transition hover:text-[#2563eb]">{category.name}</Link>)}<Link href="/about" className="ms-auto text-slate-500">عن شبيك لبيك</Link></div></nav>
    {open && <>
      <button type="button" aria-label="إغلاق قائمة المتجر" onClick={closeMenu} className="fixed inset-0 z-30 bg-slate-950/30 md:hidden" />
      <nav id="store-mobile-menu" aria-label="قائمة صفحات المتجر" className="absolute inset-x-0 z-40 max-h-[calc(100dvh-8rem)] overflow-y-auto border-b bg-white p-5 shadow-xl md:hidden">
        <Link href="/products" onClick={closeMenu} className="mb-5 block rounded-xl bg-blue-700 px-4 py-3 text-center font-bold text-white">كل المنتجات</Link>
        <h2 className="mb-2 text-xs font-bold text-slate-400">الأقسام</h2>
        <div className="grid gap-1">{categories.map(category => <Link key={category.id} href={'/category/' + category.slug} onClick={closeMenu} className="rounded-lg border-b py-3 text-sm hover:bg-blue-50">{category.name}</Link>)}</div>
        <h2 className="mb-2 mt-5 text-xs font-bold text-slate-400">صفحات المتجر</h2>
        <div className="grid grid-cols-2 gap-2">{storePages.map(page => <Link key={page.href} href={page.href} onClick={closeMenu} className="flex min-h-11 items-center rounded-lg bg-slate-50 px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-800">{page.label}</Link>)}</div>
      </nav>
    </>}
  </>;
}

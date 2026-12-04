import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { PackageOpen } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import type { Category } from '@/types/store';

export const metadata: Metadata = { title: 'أقسام المتجر' };

export default async function CategoriesPage() {
  const db = await createClient();
  let data: Category[] = [];
  let navigation: Category[] = [];
  if (db) {
    const [categoriesResult, navigationResult] = await Promise.all([
      db.from('categories').select('id,name,slug,description,image_url,parent_id,sort_order,is_active').eq('is_active', true).order('sort_order').limit(100),
      db.from('categories').select('id,name,slug,description,image_url,parent_id,sort_order,is_active').eq('is_active', true).is('parent_id', null).order('sort_order').limit(10),
    ]);
    data = (categoriesResult.data || []) as Category[];
    navigation = (navigationResult.data || []) as Category[];
  }

  return <><Header categories={navigation}/><main className="container min-h-[55vh] py-10">
    <span className="section-kicker">تصفح حسب احتياجك</span>
    <h1 className="section-title mt-1">أقسام المتجر</h1>
    {data?.length ? <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {data.map(category => <Link key={category.id} href={'/category/'+category.slug} className="group overflow-hidden rounded-2xl border border-blue-100 bg-white transition hover:-translate-y-1 hover:shadow-lg">
        <div className="relative aspect-[4/3] bg-blue-50">{category.image_url ? <Image src={category.image_url} alt={category.name} fill sizes="(max-width:640px) 50vw, 240px" className="object-cover transition group-hover:scale-105"/> : <div className="grid h-full place-items-center text-blue-300"><PackageOpen size={38}/></div>}</div>
        <div className="p-4"><h2 className="font-bold text-blue-950">{category.name}</h2>{category.description&&<p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{category.description}</p>}</div>
      </Link>)}
    </div> : <div className="mt-7 rounded-2xl border border-dashed p-10 text-center text-sm text-slate-500">لا توجد أقسام متاحة حاليًا.</div>}
  </main><Footer/></>;
}

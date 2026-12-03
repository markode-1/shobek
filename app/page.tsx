import {getStoreData} from '@/lib/store';
import {Header} from '@/components/header';
import {Footer} from '@/components/footer';
import {Storefront} from '@/components/storefront';
import {AlertCircle} from 'lucide-react';import {BannerCarousel} from '@/components/banner-carousel';
export const revalidate=60;
export default async function Home(){const {categories,products,banners,connected}=await getStoreData();return <><Header categories={categories}/>{connected&&<BannerCarousel banners={banners}/>}{!connected&&<div role="status" className="border-b border-amber-200 bg-amber-50"><div className="container flex items-center gap-2 py-2.5 text-xs text-amber-900"><AlertCircle size={15}/>قاعدة بيانات المتجر غير مهيأة بعد. هذه الواجهة لا تعرض بيانات منتجات غير حقيقية.</div></div>}<Storefront categories={categories} products={products}/><Footer/></>}

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Banner = { id:string; title:string; image_url:string; mobile_image_url:string|null; target_url:string|null };

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const [index,setIndex]=useState(0);
  if(!banners.length)return null;
  const banner=banners[index];
  const body=<div className="relative aspect-[2.35/1] overflow-hidden rounded-[26px] bg-slate-100 sm:aspect-[3.4/1]">
    <Image src={banner.image_url} alt={banner.title} fill priority sizes="100vw" className="hidden object-cover sm:block"/>
    <Image src={banner.mobile_image_url||banner.image_url} alt={banner.title} fill priority sizes="100vw" className="object-cover sm:hidden"/>
    {banners.length>1&&<><button aria-label="البنر السابق" onClick={()=>setIndex((index-1+banners.length)%banners.length)} className="absolute start-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow"><ChevronRight size={20}/></button><button aria-label="البنر التالي" onClick={()=>setIndex((index+1)%banners.length)} className="absolute end-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow"><ChevronLeft size={20}/></button><div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">{banners.map((item,i)=><button key={item.id} onClick={()=>setIndex(i)} aria-label={`البنر ${i+1}`} className={`h-2 rounded-full ${i===index?'w-6 bg-amber-500':'w-2 bg-white/80'}`}/>)}</div></>}
  </div>;
  return <section className="container mt-6" aria-label="عروض المتجر">{banner.target_url?<Link href={banner.target_url}>{body}</Link>:body}</section>;
}

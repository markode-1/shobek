'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Trash2, Upload } from 'lucide-react';

type Banner = { id: string; title: string; image_url: string; mobile_image_url: string | null; target_url: string | null; placement: string; sort_order: number; is_active: boolean };
const input = 'h-11 w-full rounded-xl border px-3 text-sm';

export function BannerManager({ initial }: { initial: Banner[] }) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function upload(file: File, name: string) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 6 * 1024 * 1024) throw new Error('صورة JPG أو PNG أو WebP بحد أقصى 6 ميجابايت.');
    const db = createClient();
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `campaigns/${crypto.randomUUID()}-${name}.${ext}`;
    const { error } = await db.storage.from('banners').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error('تعذر رفع الصورة. تحقق من صلاحية إدارة المحتوى.');
    return { db, path, url: db.storage.from('banners').getPublicUrl(path).data.publicUrl };
  }

  async function create(form: FormData) {
    setBusy(true); setError('');
    let desktopPath = ''; let mobilePath = '';
    try {
      const desktopFile = form.get('desktop') as File;
      if (!desktopFile?.size) throw new Error('ارفع صورة البنر أولًا.');
      const desktop = await upload(desktopFile, 'desktop'); desktopPath = desktop.path;
      const mobileFile = form.get('mobile') as File;
      let mobileUrl: string | null = null;
      if (mobileFile?.size) { const mobile = await upload(mobileFile, 'mobile'); mobileUrl = mobile.url; mobilePath = mobile.path; }
      const db = createClient();
      const { error } = await db.from('banners').insert({ title: String(form.get('title') || '').trim(), image_url: desktop.url, mobile_image_url: mobileUrl, target_url: String(form.get('target_url') || '').trim() || null, placement: String(form.get('placement') || 'hero'), sort_order: Number(form.get('sort_order') || 0), is_active: form.get('is_active') === 'on' });
      if (error) throw new Error('تعذر حفظ البنر. تحقق من البيانات والصلاحيات.');
      (document.getElementById('banner-form') as HTMLFormElement)?.reset();
      router.refresh();
    } catch (e) {
      const db = createClient();
      if (desktopPath) await db.storage.from('banners').remove([desktopPath]);
      if (mobilePath) await db.storage.from('banners').remove([mobilePath]);
      setError(e instanceof Error ? e.message : 'تعذر حفظ البنر.');
    } finally { setBusy(false); }
  }

  async function toggle(banner: Banner) {
    setBusy(true); const db = createClient();
    const { error } = await db.from('banners').update({ is_active: !banner.is_active }).eq('id', banner.id);
    if (error) setError('تعذر تحديث حالة البنر.'); else { setItems(items.map(item => item.id === banner.id ? { ...item, is_active: !item.is_active } : item)); router.refresh(); }
    setBusy(false);
  }

  async function remove(banner: Banner) {
    if (!confirm('حذف هذا البنر؟')) return;
    setBusy(true); const db = createClient();
    const { error } = await db.from('banners').delete().eq('id', banner.id);
    if (error) setError('تعذر حذف البنر.'); else {
      const paths = [banner.image_url, banner.mobile_image_url].filter(Boolean).map(url => { try { return new URL(url!).pathname.split('/banners/')[1]; } catch { return null; } }).filter((p): p is string => !!p);
      if (paths.length) await db.storage.from('banners').remove(paths);
      setItems(items.filter(item => item.id !== banner.id)); router.refresh();
    }
    setBusy(false);
  }

  return <div className="grid gap-6">
    <form id="banner-form" action={create} className="grid gap-3 rounded-2xl border bg-white p-5 md:grid-cols-2">
      <h2 className="font-bold md:col-span-2">إضافة بنر</h2>
      <input name="title" required minLength={2} maxLength={160} placeholder="عنوان البنر" className={input}/>
      <input name="target_url" placeholder="رابط الوجهة (اختياري)" className={input} dir="ltr"/>
      <label className="grid gap-1 text-xs">صورة سطح المكتب (حتى 6 ميجابايت)<input name="desktop" required type="file" accept="image/jpeg,image/png,image/webp" className={input}/></label>
      <label className="grid gap-1 text-xs">صورة الهاتف (اختياري)<input name="mobile" type="file" accept="image/jpeg,image/png,image/webp" className={input}/></label>
      <select name="placement" className={input}><option value="hero">الرئيسية</option><option value="promo">عرض ترويجي</option><option value="category">قسم</option></select>
      <div className="flex items-center gap-4"><input name="sort_order" type="number" min="0" defaultValue="0" className={input}/><label className="flex shrink-0 items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked/>مفعل</label></div>
      {error && <p role="alert" className="text-sm text-rose-700 md:col-span-2">{error}</p>}
      <button disabled={busy} className="gold-button flex h-11 items-center justify-center gap-2 rounded-xl font-bold md:col-span-2"><Upload size={16}/>{busy ? 'جارٍ الحفظ...' : 'رفع وحفظ البنر'}</button>
    </form>
    <div className="grid gap-3">{items.map(banner => <article key={banner.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4"><div className="relative h-20 w-32 overflow-hidden rounded-xl bg-slate-50"><Image src={banner.image_url} alt={banner.title} fill sizes="128px" className="object-cover"/></div><div className="min-w-40 flex-1"><b>{banner.title}</b><p className="mt-1 text-xs text-slate-500">{banner.placement} · ترتيب {banner.sort_order} · {banner.is_active ? 'مفعل' : 'متوقف'}</p>{banner.mobile_image_url&&<p className="text-xs text-slate-500">يتضمن صورة هاتف</p>}</div><button disabled={busy} onClick={()=>toggle(banner)} className="rounded-lg border px-3 py-2 text-xs">{banner.is_active?'إيقاف':'تفعيل'}</button><button disabled={busy} onClick={()=>remove(banner)} aria-label="حذف البنر" className="p-2 text-rose-700"><Trash2 size={17}/></button></article>)}{!items.length&&<p className="rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">لا توجد بنرات بعد.</p>}</div>
  </div>;
}

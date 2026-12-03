'use client';

import Image from 'next/image';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ImagePlus } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function CategoryImage({ id, imageUrl }: { id: string; imageUrl: string | null }) {
  const [url, setUrl] = useState(imageUrl);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setError('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('اختر صورة JPG أو PNG أو WebP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('الحد الأقصى لحجم الصورة 3 ميجابايت.');
      return;
    }

    setBusy(true);
    const db = createClient();
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await db.storage.from('categories').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      setError('تعذر رفع الصورة. تحقق من صلاحية إدارة المحتوى.');
      setBusy(false);
      return;
    }
    const { data } = db.storage.from('categories').getPublicUrl(path);
    const { error: updateError } = await db.from('categories').update({ image_url: data.publicUrl }).eq('id', id);
    if (updateError) {
      await db.storage.from('categories').remove([path]);
      setError('تعذر حفظ صورة القسم.');
      setBusy(false);
      return;
    }
    setUrl(data.publicUrl);
    setBusy(false);
    router.refresh();
  }

  return <div className="flex items-center gap-2">
    {url && <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-slate-50"><Image src={url} alt="" fill sizes="48px" className="object-cover"/></div>}
    <label className="flex h-9 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-semibold">
      <ImagePlus size={15}/>{busy ? 'جارٍ الرفع' : url ? 'تغيير الصورة' : 'رفع صورة'}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy} className="sr-only"/>
    </label>
    {error && <span role="alert" className="text-xs text-rose-700">{error}</span>}
  </div>;
}

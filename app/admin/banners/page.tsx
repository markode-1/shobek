import { createClient } from '@/lib/supabase/server';
import { BannerManager } from '@/components/admin/banner-manager';

export default async function AdminBanners() {
  const db = await createClient();
  const { data, error } = await db!.from('banners').select('id,title,image_url,mobile_image_url,target_url,placement,sort_order,is_active').order('sort_order');
  return <><div className="mb-6"><span className="section-kicker">محتوى المتجر</span><h1 className="section-title mt-1">البنرات</h1><p className="mt-2 text-sm text-slate-500">أضف صور الحملات وحدد مكان ظهورها في الصفحة الرئيسية.</p></div>{error?<p className="rounded-xl bg-rose-50 p-5 text-sm text-rose-700">تعذر تحميل البنرات. تحقق من صلاحية إدارة المحتوى.</p>:<BannerManager initial={data||[]}/>}</>;
}

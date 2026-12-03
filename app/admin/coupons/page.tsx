import { createClient } from '@/lib/supabase/server';
import { CouponManager } from '@/components/admin/coupon-manager';

export default async function AdminCoupons() {
  const db = await createClient();
  const { data, error } = await db!.from('coupons').select('id,code,discount_type,discount_value,minimum_order,maximum_discount,starts_at,expires_at,usage_limit,usage_count,is_active').order('code');
  return <><div className="mb-6"><span className="section-kicker">عروض المتجر</span><h1 className="section-title mt-1">الخصومات والأكواد</h1><p className="mt-2 text-sm text-slate-500">أنشئ أكواد خصم بنسبة أو مبلغ وحدد حدود الاستخدام والصلاحية.</p></div>{error?<p className="rounded-xl bg-rose-50 p-5 text-sm text-rose-700">تعذر تحميل الأكواد. تحقق من صلاحية إدارة إعدادات المتجر.</p>:<CouponManager initial={(data||[]) as never[]}/>}</>;
}

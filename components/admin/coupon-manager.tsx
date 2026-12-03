'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Trash2 } from 'lucide-react';

type Coupon = { id: string; code: string; discount_type: 'percent'|'fixed'; discount_value: number; minimum_order: number; maximum_discount: number|null; starts_at: string|null; expires_at: string|null; usage_limit: number|null; usage_count: number; is_active: boolean };
const input = 'h-11 w-full rounded-xl border px-3 text-sm';
const localDate = (value: string|null) => value ? new Date(value).toLocaleDateString('ar-EG') : 'بدون';

export function CouponManager({ initial }: { initial: Coupon[] }) {
  const [items,setItems]=useState(initial); const [error,setError]=useState(''); const [busy,setBusy]=useState(false); const router=useRouter();
  async function create(form: FormData) {
    setBusy(true);setError('');
    const code=String(form.get('code')||'').trim().toUpperCase();
    const type=String(form.get('discount_type')||'percent');
    const value=Number(form.get('discount_value'));
    if(!/^[A-Z0-9_-]{3,40}$/.test(code)||!Number.isFinite(value)||value<=0||(type==='percent'&&value>100)){setError('تحقق من الكود وقيمة الخصم.');setBusy(false);return}
    const row={code,discount_type:type,discount_value:value,minimum_order:Number(form.get('minimum_order')||0),maximum_discount:form.get('maximum_discount')?Number(form.get('maximum_discount')):null,starts_at:form.get('starts_at')?new Date(String(form.get('starts_at'))).toISOString():null,expires_at:form.get('expires_at')?new Date(String(form.get('expires_at'))).toISOString():null,usage_limit:form.get('usage_limit')?Number(form.get('usage_limit')):null,per_customer_limit:Number(form.get('per_customer_limit')||1),is_active:form.get('is_active')==='on'};
    const db=createClient();const {data,error}=await db.from('coupons').insert(row).select('id,code,discount_type,discount_value,minimum_order,maximum_discount,starts_at,expires_at,usage_limit,usage_count,is_active').single();
    if(error)setError(error.code==='23505'?'هذا الكود مستخدم بالفعل.':'تعذر حفظ الكود. راجع البيانات والصلاحيات.');else{setItems([data as Coupon,...items]);(document.getElementById('coupon-form') as HTMLFormElement)?.reset();router.refresh()}
    setBusy(false);
  }
  async function toggle(coupon:Coupon){setBusy(true);const db=createClient();const {error}=await db.from('coupons').update({is_active:!coupon.is_active}).eq('id',coupon.id);if(error)setError('تعذر تحديث الكود.');else{setItems(items.map(item=>item.id===coupon.id?{...item,is_active:!item.is_active}:item));router.refresh()}setBusy(false)}
  async function remove(coupon:Coupon){if(!confirm('حذف كود الخصم؟'))return;setBusy(true);const db=createClient();const {error}=await db.from('coupons').delete().eq('id',coupon.id);if(error)setError('تعذر حذف الكود؛ قد يكون مستخدمًا في طلب سابق.');else{setItems(items.filter(item=>item.id!==coupon.id));router.refresh()}setBusy(false)}
  return <div className="grid gap-6">
    <form id="coupon-form" action={create} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
      <h2 className="font-bold sm:col-span-2 lg:col-span-3">إضافة كود خصم</h2>
      <label className="grid gap-1 text-xs">الكود<input name="code" required minLength={3} maxLength={40} placeholder="WELCOME10" dir="ltr" className={input}/></label>
      <label className="grid gap-1 text-xs">نوع الخصم<select name="discount_type" className={input}><option value="percent">نسبة مئوية</option><option value="fixed">مبلغ ثابت بالجنيه</option></select></label>
      <label className="grid gap-1 text-xs">قيمة الخصم<input name="discount_value" type="number" min="0.01" step="0.01" required className={input}/></label>
      <label className="grid gap-1 text-xs">الحد الأدنى للطلب<input name="minimum_order" type="number" min="0" defaultValue="0" className={input}/></label>
      <label className="grid gap-1 text-xs">أقصى خصم (اختياري)<input name="maximum_discount" type="number" min="0.01" step="0.01" className={input}/></label>
      <label className="grid gap-1 text-xs">عدد الاستخدامات<input name="usage_limit" type="number" min="1" placeholder="غير محدود" className={input}/></label>
      <label className="grid gap-1 text-xs">الاستخدام لكل عميل<input name="per_customer_limit" type="number" min="1" defaultValue="1" className={input}/></label>
      <label className="grid gap-1 text-xs">يبدأ في<input name="starts_at" type="datetime-local" className={input}/></label>
      <label className="grid gap-1 text-xs">ينتهي في<input name="expires_at" type="datetime-local" className={input}/></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked/>مفعل</label>
      {error&&<p role="alert" className="text-sm text-rose-700 sm:col-span-2 lg:col-span-3">{error}</p>}
      <button disabled={busy} className="gold-button h-11 rounded-xl text-sm font-bold sm:col-span-2 lg:col-span-3">{busy?'جارٍ الحفظ...':'حفظ كود الخصم'}</button>
    </form>
    <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full min-w-[800px] text-right text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-4">الكود</th><th className="p-4">الخصم</th><th className="p-4">الاستخدام</th><th className="p-4">الصلاحية حتى</th><th className="p-4">الحالة</th><th className="p-4">إجراءات</th></tr></thead><tbody>{items.map(c=><tr key={c.id} className="border-t"><td dir="ltr" className="p-4 text-right font-mono font-bold">{c.code}</td><td className="p-4">{c.discount_type==='percent'?`${c.discount_value}%`:`${c.discount_value} ج.م`}</td><td className="p-4">{c.usage_count}{c.usage_limit?` / ${c.usage_limit}`:' / ∞'}</td><td className="p-4">{localDate(c.expires_at)}</td><td className="p-4">{c.is_active?'مفعل':'متوقف'}</td><td className="flex gap-3 p-4"><button disabled={busy} onClick={()=>toggle(c)} className="text-xs underline">{c.is_active?'إيقاف':'تفعيل'}</button><button disabled={busy} onClick={()=>remove(c)} aria-label="حذف الكود" className="text-rose-700"><Trash2 size={16}/></button></td></tr>)}</tbody></table>{!items.length&&<p className="p-8 text-center text-sm text-slate-500">لا توجد أكواد خصم.</p>}</div>
  </div>;
}

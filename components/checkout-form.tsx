'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useCart } from '@/hooks/use-cart';
import { formatPrice } from '@/lib/money';
import { paymentMethodLabel } from '@/lib/order-labels';
import { AlertCircle, CheckCircle2, FileImage, LoaderCircle } from 'lucide-react';

type Zone = { id: string; governorate: string; city: string | null; fee: number; free_shipping_minimum: number | null };
type Payment = { code: string; label: string; instructions: string | null; account_details: string | null };
const transferMethods = ['vodafone_cash', 'instapay'];
const acceptedProofTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export function CheckoutForm({ methods }: { methods: Payment[] }) {
  const cart = useCart();
  const router = useRouter();
  const [zones, setZones] = useState<Zone[]>([]);
  const [zone, setZone] = useState('');
  const [payment, setPayment] = useState(methods[0]?.code || '');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; subtotal: number } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMessage, setCouponMessage] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const db = createClient();
        const { data, error } = await db.from('shipping_zones').select('id,governorate,city,fee,free_shipping_minimum').eq('is_active', true).order('governorate');
        if (error) throw error;
        if (live) setZones(data || []);
      } catch {
        if (live) setError('تعذر تحميل مناطق الشحن. أعد تحميل الصفحة أو تواصل مع المتجر.');
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => { live = false; };
  }, []);

  const selected = zones.find(item => item.id === zone);
  const shipping = selected
    ? selected.free_shipping_minimum !== null && cart.subtotal >= selected.free_shipping_minimum ? 0 : Number(selected.fee)
    : 0;
  const transferSelected = transferMethods.includes(payment);
  const normalizedCouponCode = couponCode.trim().toUpperCase();
  const activeCoupon = appliedCoupon?.code === normalizedCouponCode && appliedCoupon.subtotal === cart.subtotal
    ? appliedCoupon
    : null;
  const discount = activeCoupon?.discount || 0;

  async function applyCoupon() {
    setCouponMessage('');
    setAppliedCoupon(null);
    if (!normalizedCouponCode) {
      setCouponMessage('أدخل كود الخصم أولًا.');
      return;
    }
    setCouponBusy(true);
    try {
      const db = createClient();
      const { data, error } = await db.rpc('validate_coupon', {
        p_code: normalizedCouponCode,
        p_subtotal: cart.subtotal,
      });
      if (error) throw error;
      const result = data as { valid?: boolean; code?: string; discount?: number; message?: string };
      if (!result.valid || !result.code) {
        setCouponMessage(result.message || 'تعذر تطبيق كود الخصم.');
        return;
      }
      setAppliedCoupon({ code: result.code, discount: Number(result.discount || 0), subtotal: cart.subtotal });
      setCouponMessage(result.message || 'تم تطبيق كود الخصم.');
    } catch {
      setCouponMessage('تعذر التحقق من الكود الآن. حاول مرة أخرى.');
    } finally {
      setCouponBusy(false);
    }
  }

  function selectPayment(code: string) {
    setPayment(code);
    if (!transferMethods.includes(code)) setProofFile(null);
  }

  function chooseProof(file: File | undefined) {
    setError('');
    if (!file) { setProofFile(null); return; }
    if (!acceptedProofTypes.includes(file.type)) {
      setProofFile(null);
      setError('اختر صورة JPG أو PNG أو WebP أو ملف PDF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProofFile(null);
      setError('الحد الأقصى لحجم إثبات الدفع 5 ميجابايت.');
      return;
    }
    setProofFile(file);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!cart.lines.length) { setError('السلة فارغة.'); return; }
    if (!zone) { setError('اختر منطقة الشحن.'); return; }
    if (normalizedCouponCode && !activeCoupon) { setError('اضغط «تطبيق» للتحقق من كود الخصم مع السلة الحالية.'); return; }
    if (transferSelected && !proofFile) { setError('ارفع صورة إثبات التحويل ضمن وسيلة الدفع قبل تأكيد الطلب.'); return; }

    setBusy(true);
    try {
      const form = new FormData(event.currentTarget);
      const name = String(form.get('name') || '').trim();
      const phone = String(form.get('phone') || '').replace(/[^+\d]/g, '');
      if (name.length < 2) throw new Error('أدخل اسم العميل.');
      if (!/^(?:\+?20)?0?1[0125]\d{8}$/.test(phone.replace(/^\+20/, '0'))) throw new Error('أدخل رقم هاتف مصري صحيح.');

      const db = createClient();
      const idempotencyKey = sessionStorage.getItem('swl_checkout_key') || crypto.randomUUID();
      sessionStorage.setItem('swl_checkout_key', idempotencyKey);
      const items = cart.lines.map(line => ({ product_id: line.productId, quantity: line.quantity, variant_id: line.variantId || null }));
      const { data, error: orderError } = await db.rpc('create_order', {
        p_idempotency_key: idempotencyKey,
        p_name: name,
        p_email: String(form.get('email') || '').trim() || null,
        p_phone: phone,
        p_address: {
          governorate: selected?.governorate,
          city: selected?.city || '',
          district: String(form.get('district') || '').trim(),
          address_line: String(form.get('address') || '').trim(),
          notes: String(form.get('notes') || '').trim(),
        },
        p_zone: zone,
        p_payment_method: payment,
        p_items: items,
        p_coupon_code: activeCoupon?.code || null,
      });
      if (orderError) throw orderError;

      const order = data as { id: string; order_number: string; total: number; proof_token: string };
      if (transferSelected && proofFile) {
        const extension = proofFile.type === 'application/pdf' ? 'pdf' : proofFile.type === 'image/png' ? 'png' : proofFile.type === 'image/webp' ? 'webp' : 'jpg';
        const path = `${order.id}/${order.proof_token}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await db.storage.from('payment-proofs').upload(path, proofFile, { contentType: proofFile.type, upsert: false });
        if (uploadError) throw new Error('تعذر رفع الإثبات. طلبك محفوظ، أعد المحاولة وسيتم استكماله دون إنشاء طلب مكرر.');

        const { error: proofError } = await db.rpc('submit_payment_proof', {
          p_order_number: order.order_number,
          p_access_token: order.proof_token,
          p_storage_path: path,
        });
        if (proofError) {
          await db.storage.from('payment-proofs').remove([path]);
          throw new Error('تعذر إرسال الإثبات للمراجعة. طلبك محفوظ، أعد المحاولة لرفع الإثبات.');
        }
      }

      cart.clear();
      sessionStorage.removeItem('swl_checkout_key');
      router.push('/checkout/success?number=' + encodeURIComponent(order.order_number) + '&total=' + encodeURIComponent(String(order.total)) + '&method=' + encodeURIComponent(payment));
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر إرسال الطلب. بياناتك ما زالت محفوظة؛ راجعها وحاول مجددًا.');
    } finally {
      setBusy(false);
    }
  }

  if (!cart.ready) return <p className="py-10 text-center text-slate-500">جارٍ تجهيز السلة...</p>;
  if (!cart.lines.length) return <div className="rounded-2xl border p-8 text-center"><p className="font-bold">سلتك فارغة</p><a href="/products" className="mt-4 inline-block text-sm text-blue-700">تصفح المنتجات</a></div>;

  return <div className="grid gap-7 lg:grid-cols-[1fr_350px]">
    <form onSubmit={submit} className="grid gap-5">
      <section className="rounded-2xl border p-5 sm:p-6">
        <h2 className="font-bold">١. بيانات التوصيل</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="الاسم الكامل" name="name" required/>
          <Field label="رقم الهاتف" name="phone" required type="tel"/>
          <Field label="البريد الإلكتروني (اختياري)" name="email" type="email"/>
          <label className="grid gap-2 text-sm font-semibold">المحافظة / المنطقة
            <select value={zone} onChange={event => setZone(event.target.value)} required disabled={loading} className="h-12 rounded-xl border bg-white px-3 font-normal">
              <option value="">{loading ? 'جارٍ تحميل المناطق...' : zones.length ? 'اختر المنطقة' : 'لا توجد مناطق شحن مفعلة'}</option>
              {zones.map(item => <option key={item.id} value={item.id}>{item.governorate}{item.city ? ' — ' + item.city : ''} · {formatPrice(Number(item.fee))}</option>)}
            </select>
          </label>
          <Field label="الحي أو المنطقة" name="district" required/>
          <Field label="العنوان بالتفصيل" name="address" required/>
          <label className="grid gap-2 text-sm font-semibold sm:col-span-2">ملاحظات التوصيل<textarea name="notes" rows={3} maxLength={500} className="rounded-xl border p-3 font-normal outline-none focus:border-blue-600"/></label>
        </div>
      </section>

      <section className="rounded-2xl border p-5 sm:p-6">
        <h2 className="font-bold">٢. وسيلة الدفع</h2>
        <div className="mt-4 grid gap-3">
          {methods.map(method => <label key={method.code} className={'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 ' + (payment === method.code ? 'border-blue-700 bg-blue-50/50' : 'border-slate-200')}>
            <input type="radio" name="payment" value={method.code} checked={payment === method.code} onChange={() => selectPayment(method.code)} className="mt-1 accent-blue-700"/>
            <span><b className="text-sm">{paymentMethodLabel(method.code, method.label)}</b>{method.account_details && <span className="mt-1 block text-sm font-bold">{method.account_details}</span>}{method.instructions && <span className="mt-1 block text-xs leading-5 text-slate-500">{method.instructions}</span>}</span>
          </label>)}
        </div>
        {transferSelected && <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
          <label className="grid cursor-pointer gap-2 text-sm font-semibold">
            <span className="flex items-center gap-2"><FileImage size={18} className="text-blue-700"/>إثبات التحويل مطلوب قبل تأكيد الطلب</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={event => chooseProof(event.target.files?.[0])} disabled={busy} className="block w-full rounded-lg border border-blue-200 bg-white p-2 text-xs file:me-3 file:rounded-md file:border-0 file:bg-blue-100 file:px-3 file:py-2 file:font-semibold file:text-blue-800"/>
          </label>
          <p className="mt-2 text-xs leading-5 text-slate-600">صورة JPG أو PNG أو WebP أو PDF، بحد أقصى 5 ميجابايت. يُرسل الإثبات للمراجعة بعد تأكيد الطلب.</p>
          {proofFile && <p className="mt-2 truncate text-xs font-semibold text-blue-800">تم اختيار: {proofFile.name}</p>}
        </div>}
        <p className="mt-3 text-xs text-slate-500">إثبات التحويل يبقى قيد المراجعة حتى اعتماده من الإدارة.</p>
      </section>

      <section className="rounded-2xl border p-5 sm:p-6">
        <h2 className="font-bold">كود الخصم</h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input value={couponCode} onChange={event => { setCouponCode(event.target.value); setCouponMessage(''); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void applyCoupon(); } }} maxLength={40} dir="ltr" autoCapitalize="characters" placeholder="أدخل كود الخصم" className="h-11 min-w-0 flex-1 rounded-xl border px-3 text-left text-sm uppercase outline-none focus:border-blue-600" />
          <button type="button" onClick={() => void applyCoupon()} disabled={couponBusy || !cart.subtotal} className="h-11 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white disabled:opacity-50">{couponBusy ? 'جارٍ التحقق...' : activeCoupon ? 'إعادة التطبيق' : 'تطبيق'}</button>
        </div>
        {couponMessage && <p role="status" className={`mt-2 text-xs ${activeCoupon ? 'text-emerald-700' : 'text-slate-500'}`}>{couponMessage}</p>}
        {appliedCoupon && !activeCoupon && <p className="mt-2 text-xs text-amber-700">تغيرت قيمة السلة؛ أعد تطبيق الكود لحساب الخصم من جديد.</p>}
      </section>

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={18} className="mt-0.5 shrink-0"/>{error}</p>}
      <button disabled={busy || loading || !zones.length} className="gold-button flex h-13 items-center justify-center gap-2 rounded-xl text-sm font-extrabold disabled:opacity-50">
        {busy ? <><LoaderCircle size={17} className="animate-spin"/> جارٍ تأكيد الطلب وإرسال الإثبات...</> : <><CheckCircle2 size={18}/> تأكيد الطلب</>}
      </button>
    </form>

    <aside className="h-fit rounded-2xl border p-5"><h2 className="font-bold">ملخص الطلب</h2>
      <div className="mt-4 grid gap-3">{cart.lines.map(line => <div key={line.productId} className="flex justify-between gap-2 text-sm"><span className="line-clamp-2 text-slate-600">{line.name} × {line.quantity}</span><span className="shrink-0 font-semibold">{formatPrice(line.price * line.quantity)}</span></div>)}</div>
      <div className="mt-5 flex justify-between border-t pt-4 text-sm text-slate-500"><span>المنتجات</span><span>{formatPrice(cart.subtotal)}</span></div>
      {discount > 0 && <div className="mt-3 flex justify-between text-sm text-emerald-700"><span>خصم الكود {activeCoupon?.code}</span><span>-{formatPrice(discount)}</span></div>}
      <div className="mt-3 flex justify-between text-sm text-slate-500"><span>الشحن</span><span>{selected ? formatPrice(shipping) : 'اختر منطقتك'}</span></div>
      <div className="mt-4 flex justify-between border-t pt-4 font-extrabold"><span>الإجمالي</span><span>{formatPrice(Math.max(0, cart.subtotal - discount) + shipping)}</span></div>
      <p className="mt-4 text-xs leading-6 text-slate-500">يُعاد التحقق من الأسعار والمخزون وحساب إجمالي الطلب داخل قاعدة البيانات عند التأكيد.</p>
    </aside>
  </div>;
}

function Field({ label, name, required, type = 'text' }: { label: string; name: string; required?: boolean; type?: string }) {
  return <label className="grid gap-2 text-sm font-semibold">{label}<input name={name} type={type} required={required} maxLength={type === 'text' ? 160 : undefined} className="h-12 rounded-xl border px-3 font-normal outline-none focus:border-blue-600"/></label>;
}

'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {createClient} from '@/lib/supabase/client';
export function AuthForm({mode}:{mode:'signin'|'signup'|'reset'}){
 const [busy,setBusy]=useState(false); const [message,setMessage]=useState(''); const [error,setError]=useState(''); const router=useRouter();
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError('');setMessage('');const data=new FormData(e.currentTarget);const email=String(data.get('email')||'').trim();const password=String(data.get('password')||'');
  if(!/^\S+@\S+\.\S+$/.test(email)){setError('أدخل بريدًا إلكترونيًا صحيحًا.');setBusy(false);return} if(mode!=='reset'&&password.length<8){setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل.');setBusy(false);return}
  try{const db=createClient();let errorResult:Error|null=null;if(mode==='signin'){const r=await db.auth.signInWithPassword({email,password});errorResult=r.error}else if(mode==='signup'){const r=await db.auth.signUp({email,password,options:{data:{full_name:String(data.get('name')||'').trim()}}});errorResult=r.error}else{const r=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/account/reset-password'});errorResult=r.error}if(errorResult)throw errorResult;
   if(mode==='signup')setMessage('تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده إذا كان التحقق مفعّلًا.');else if(mode==='reset')setMessage('إذا كان البريد مسجلًا، فسيصلك رابط استعادة كلمة المرور.');else{router.push('/account');router.refresh()}
  }catch(err){setError(err instanceof Error?err.message:'تعذر إكمال العملية. حاول مرة أخرى.')}finally{setBusy(false)}
 }
 const title=mode==='signin'?'أهلًا بعودتك':mode==='signup'?'حساب جديد':'استعادة كلمة المرور';
 return <form onSubmit={submit} className="mt-7 grid gap-4">
  {mode==='signup'&&<label className="grid gap-2 text-sm font-semibold">الاسم الكامل<input name="name" required minLength={2} className="h-12 rounded-xl border px-4 font-normal outline-none focus:border-[#16284b]"/></label>}
  <label className="grid gap-2 text-sm font-semibold">البريد الإلكتروني<input name="email" type="email" required autoComplete="email" className="h-12 rounded-xl border px-4 font-normal outline-none focus:border-[#16284b]"/></label>
  {mode!=='reset'&&<label className="grid gap-2 text-sm font-semibold">كلمة المرور<input name="password" type="password" required minLength={8} autoComplete={mode==='signin'?'current-password':'new-password'} className="h-12 rounded-xl border px-4 font-normal outline-none focus:border-[#16284b]"/></label>}
  {error&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
  <button disabled={busy} className="gold-button mt-2 h-12 rounded-xl font-bold disabled:opacity-50">{busy?'جارٍ التنفيذ...':title}</button>
  <div className="text-center text-sm text-slate-500">{mode==='signin'?<><Link href="/account/forgot-password" className="text-[#16284b]">نسيت كلمة المرور؟</Link><p className="mt-3">ليس لديك حساب؟ <Link href="/account/signup" className="font-bold text-[#16284b]">أنشئ حسابًا</Link></p></>:mode==='signup'?<p>لديك حساب؟ <Link href="/account" className="font-bold text-[#16284b]">سجل الدخول</Link></p>:<Link href="/account" className="font-bold text-[#16284b]">العودة لتسجيل الدخول</Link>}</div>
 </form>
}

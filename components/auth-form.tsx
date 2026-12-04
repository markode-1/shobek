'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {createClient} from '@/lib/supabase/client';
export function AuthForm({mode,nextPath='/account'}:{mode:'signin'|'signup'|'reset';nextPath?:string}){
 const [busy,setBusy]=useState(false); const [googleBusy,setGoogleBusy]=useState(false); const [message,setMessage]=useState(''); const [error,setError]=useState(''); const router=useRouter();
 async function signInWithGoogle(){setGoogleBusy(true);setError('');try{const db=createClient();const redirectTo=new URL('/auth/callback?next='+encodeURIComponent(nextPath),location.origin).toString();const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo,queryParams:{access_type:'offline',prompt:'select_account'}}});if(error)throw error}catch(err){setError(err instanceof Error?err.message:'تعذر بدء تسجيل الدخول عبر Google. حاول مرة أخرى.');setGoogleBusy(false)}}
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError('');setMessage('');const data=new FormData(e.currentTarget);const email=String(data.get('email')||'').trim();const password=String(data.get('password')||'');
  if(!/^\S+@\S+\.\S+$/.test(email)){setError('أدخل بريدًا إلكترونيًا صحيحًا.');setBusy(false);return} if(mode!=='reset'&&password.length<8){setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل.');setBusy(false);return}
  try{const db=createClient();let errorResult:Error|null=null;if(mode==='signin'){const r=await db.auth.signInWithPassword({email,password});errorResult=r.error}else if(mode==='signup'){const r=await db.auth.signUp({email,password,options:{data:{full_name:String(data.get('name')||'').trim()}}});errorResult=r.error}else{const r=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/account/reset-password'});errorResult=r.error}if(errorResult)throw errorResult;
   if(mode==='signup')setMessage('تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده إذا كان التحقق مفعّلًا.');else if(mode==='reset')setMessage('إذا كان البريد مسجلًا، فسيصلك رابط استعادة كلمة المرور.');else{router.push(nextPath);router.refresh()}
  }catch(err){setError(err instanceof Error?err.message:'تعذر إكمال العملية. حاول مرة أخرى.')}finally{setBusy(false)}
 }
 const title=mode==='signin'?'أهلًا بعودتك':mode==='signup'?'حساب جديد':'استعادة كلمة المرور';
 return <form onSubmit={submit} className="mt-7 grid gap-4">
  {mode!=='reset'&&<><button type="button" onClick={signInWithGoogle} disabled={googleBusy||busy} className="flex h-12 items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white font-semibold text-[#172554] transition hover:bg-blue-50 disabled:opacity-50"><GoogleIcon/>{googleBusy?'جارٍ التحويل إلى Google...':mode==='signup'?'التسجيل باستخدام Google':'الدخول باستخدام Google'}</button><div className="flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200"/><span>أو باستخدام البريد الإلكتروني</span><span className="h-px flex-1 bg-slate-200"/></div></>}
  {mode==='signup'&&<label className="grid gap-2 text-sm font-semibold">الاسم الكامل<input name="name" required minLength={2} className="h-12 rounded-xl border px-4 font-normal outline-none focus:border-[#16284b]"/></label>}
  <label className="grid gap-2 text-sm font-semibold">البريد الإلكتروني<input name="email" type="email" required autoComplete="email" className="h-12 rounded-xl border px-4 font-normal outline-none focus:border-[#16284b]"/></label>
  {mode!=='reset'&&<label className="grid gap-2 text-sm font-semibold">كلمة المرور<input name="password" type="password" required minLength={8} autoComplete={mode==='signin'?'current-password':'new-password'} className="h-12 rounded-xl border px-4 font-normal outline-none focus:border-[#16284b]"/></label>}
  {error&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
  <button disabled={busy} className="gold-button mt-2 h-12 rounded-xl font-bold disabled:opacity-50">{busy?'جارٍ التنفيذ...':title}</button>
  <div className="text-center text-sm text-slate-500">{mode==='signin'?<><Link href="/account/forgot-password" className="text-[#16284b]">نسيت كلمة المرور؟</Link><p className="mt-3">ليس لديك حساب؟ <Link href="/account/signup" className="font-bold text-[#16284b]">أنشئ حسابًا</Link></p></>:mode==='signup'?<p>لديك حساب؟ <Link href="/account" className="font-bold text-[#16284b]">سجل الدخول</Link></p>:<Link href="/account" className="font-bold text-[#16284b]">العودة لتسجيل الدخول</Link>}</div>
 </form>
}
function GoogleIcon(){return <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.8 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18Z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 6 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.2c1.6-4.7 6-8.1 11.2-8.1Z"/></svg>}

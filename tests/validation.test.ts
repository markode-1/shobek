import {describe,it,expect} from 'vitest';
import {productSchema,signInSchema} from '../lib/validators';
import {formatPrice} from '../lib/money';
const product={name:'هاتف للاختبار',slug:'sample-phone',price:12999,stock_quantity:4,status:'active' as const};
describe('تحقق البيانات',()=>{it('يقبل منتجًا بقيم سليمة',()=>{expect(productSchema.safeParse(product).success).toBe(true)});it('يرفض المخزون السالب',()=>{expect(productSchema.safeParse({...product,stock_quantity:-1}).success).toBe(false)});it('يرفض slug غير آمن',()=>{expect(productSchema.safeParse({...product,slug:'عنوان عربي /'}).success).toBe(false)});it('يرفض السعر الصفري',()=>{expect(productSchema.safeParse({...product,price:0}).success).toBe(false)});it('يرفض بيانات تسجيل الدخول غير الصحيحة',()=>{expect(signInSchema.safeParse({email:'not-an-email',password:'short'}).success).toBe(false)})});
describe('تنسيق الأسعار',()=>{it('يعرض العملة المصرية',()=>{expect(formatPrice(1250)).toContain('ج.م')});it('يعرض أرقام الأسعار بصيغة عربية مصرية',()=>{expect(formatPrice(1250)).toMatch(/[٠-٩]/)})});

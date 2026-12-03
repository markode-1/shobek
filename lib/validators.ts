import { z } from 'zod';
export const signInSchema=z.object({email:z.email('أدخل بريدًا إلكترونيًا صحيحًا'),password:z.string().min(8,'كلمة المرور 8 أحرف على الأقل')});
export const productSchema=z.object({name:z.string().min(2).max(180),slug:z.string().min(2).max(180).regex(/^[a-z0-9-]+$/),price:z.number().positive(),stock_quantity:z.number().int().min(0),status:z.enum(['draft','active','archived'])});

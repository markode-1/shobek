'use client';
import {ShoppingBag} from 'lucide-react';
import {useCart} from '@/hooks/use-cart';
export function CartButton({product}:{product:{id:string;name:string;slug:string;price:number;primary_image:string|null;sku:string|null}}){const cart=useCart();return <button onClick={()=>cart.add({productId:product.id,name:product.name,slug:product.slug,price:product.price,image:product.primary_image,sku:product.sku,quantity:1})} className="gold-button inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"><ShoppingBag size={18}/> أضف للسلة</button>}

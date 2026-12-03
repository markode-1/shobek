'use client';
import {ShoppingBag} from 'lucide-react';
import {useCart} from '@/hooks/use-cart';
import type {Product} from '@/types/store';
export function QuickAddButton({product}:{product:Product}){const cart=useCart();return <button onClick={()=>cart.add({productId:product.id,name:product.name,slug:product.slug,price:product.price,image:product.primary_image,sku:product.sku,quantity:1})} disabled={!product.stock_quantity} aria-label="أضف للسلة" className="absolute bottom-3 left-3 grid h-9 w-9 translate-y-2 place-items-center rounded-full bg-white text-[#172442] opacity-0 shadow-sm transition hover:text-amber-700 disabled:opacity-40 group-hover:translate-y-0 group-hover:opacity-100"><ShoppingBag size={17}/></button>}

import type { Metadata } from 'next';
import './globals.css';
import {CartProvider} from '@/hooks/use-cart';
export const metadata:Metadata={metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000'),title:{default:'شبيك لوبيك | عالم الموبايلات والإكسسوارات',template:'%s | شبيك لوبيك'},description:'وجهتك لاكتشاف أحدث الهواتف المحمولة وإكسسواراتها. تسوق بثقة مع شبيك لوبيك.',openGraph:{type:'website',locale:'ar_EG',siteName:'شبيك لوبيك'},icons:{icon:'/favicon.svg',shortcut:'/favicon.svg'},robots:{index:true,follow:true}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body><CartProvider>{children}</CartProvider></body></html>}

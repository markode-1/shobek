export const formatPrice=(value:number)=>new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2}).format(value)+' ج.م';

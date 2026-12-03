export const formatPrice=(value:number)=>new Intl.NumberFormat('ar-EG',{maximumFractionDigits:0}).format(value)+' ج.م';

const orderStatuses: Record<string, string> = {
  new: 'جديد',
  awaiting_confirmation: 'بانتظار التأكيد',
  confirmed: 'تم التأكيد',
  preparing: 'قيد التجهيز',
  ready_to_ship: 'جاهز للشحن',
  shipped: 'تم الشحن',
  delivered: 'تم التوصيل',
  completed: 'مكتمل',
  cancelled: 'ملغي',
  returned: 'مرتجع',
};

const paymentStatuses: Record<string, string> = {
  awaiting_transfer: 'بانتظار التحويل',
  proof_uploaded: 'تم رفع الإيصال',
  under_review: 'قيد المراجعة',
  paid: 'مدفوع',
  proof_rejected: 'رُفض إثبات الدفع',
  refunded: 'تم رد المبلغ',
  unpaid: 'غير مدفوع',
};

const paymentMethods: Record<string, string> = {
  cash_on_delivery: 'نقدًا عند الاستلام',
  vodafone_cash: 'فودافون كاش',
  instapay: 'إنستا باي',
};

const proofStatuses: Record<string, string> = {
  pending: 'بانتظار المراجعة',
  approved: 'تم الاعتماد',
  rejected: 'مرفوض',
};

export const orderStatusLabel = (value: string) => orderStatuses[value] || 'غير معروف';
export const paymentStatusLabel = (value: string) => paymentStatuses[value] || 'غير معروف';
export const paymentMethodLabel = (value: string, fallback?: string) => paymentMethods[value] || fallback || 'وسيلة دفع أخرى';
export const proofStatusLabel = (value: string) => proofStatuses[value] || 'غير معروف';

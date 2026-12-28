import type {
  DeliveryStatus,
  FulfillmentStatus,
  MediaUploadStatus,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
} from './types';

export function formatMoney(amountMinorUnits: number, currency = 'AOA'): string {
  const value = amountMinorUnits / 100;
  try {
    return new Intl.NumberFormat('pt-AO', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export const PRODUCT_STATUS_META: Record<ProductStatus, { label: string; className: string }> = {
  AVAILABLE: { label: 'Disponível', className: 'bg-forest-100 text-forest-900 border-forest-200' },
  UNAVAILABLE: { label: 'Indisponível', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  ARCHIVED: { label: 'Arquivado', className: 'bg-stone-100 text-stone-600 border-stone-200' },
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pendente', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  CONFIRMED: { label: 'Confirmado', className: 'bg-forest-100 text-forest-900 border-forest-200' },
  CANCELLED: { label: 'Cancelado', className: 'bg-stone-100 text-stone-600 border-stone-200' },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pendente', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  CONFIRMED: { label: 'Confirmado', className: 'bg-forest-100 text-forest-900 border-forest-200' },
  REJECTED: { label: 'Recusado', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const DELIVERY_STATUS_META: Record<DeliveryStatus, { label: string; className: string }> = {
  NOT_DELIVERED: { label: 'Por entregar', className: 'bg-surface-muted text-ink-secondary border-border-subtle' },
  DELIVERED: { label: 'Entregue', className: 'bg-forest-600 text-white border-forest-600' },
};

export const FULFILLMENT_STATUS_META: Record<
  FulfillmentStatus,
  { label: string; className: string }
> = {
  PENDING: { label: 'Pendente', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  SUBMITTED: { label: 'Submetida', className: 'bg-sky-50 text-sky-800 border-sky-200' },
  SHIPPED: { label: 'Enviada', className: 'bg-forest-100 text-forest-900 border-forest-200' },
  DELIVERED: { label: 'Entregue', className: 'bg-forest-600 text-white border-forest-600' },
  CANCELLED: { label: 'Cancelada', className: 'bg-stone-100 text-stone-600 border-stone-200' },
};

export const FULFILLMENT_NEXT_TRANSITIONS: Record<FulfillmentStatus, FulfillmentStatus[]> = {
  PENDING: ['SUBMITTED', 'CANCELLED'],
  SUBMITTED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export const UPLOAD_STATUS_META: Record<MediaUploadStatus, { label: string; className: string }> = {
  PENDING: { label: 'A processar', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  READY: { label: 'Publicada', className: 'bg-forest-100 text-forest-900 border-forest-200' },
  FAILED: { label: 'Falhou', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  DELETED: { label: 'Removida', className: 'bg-stone-100 text-stone-600 border-stone-200' },
};

export function getProductCoverUrl(
  images?: Array<{ url: string; sortOrder: number }>,
): string | null {
  if (!images || images.length === 0) return null;
  return [...images].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? null;
}

export function getErrorMessage(error: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

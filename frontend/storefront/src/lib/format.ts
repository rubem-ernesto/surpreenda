import type { DeliveryStatus, FulfillmentStatus, OrderStatus, PaymentStatus } from './types';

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

export function formatDateShort(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return formatDate(isoDate);
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: {
    label: 'Pendente',
    className: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  CONFIRMED: {
    label: 'Confirmado',
    className: 'bg-forest-100 text-forest-900 border-forest-200',
  },
  CANCELLED: {
    label: 'Cancelado',
    className: 'bg-stone-100 text-stone-600 border-stone-200',
  },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; className: string }> = {
  PENDING: {
    label: 'Pagamento pendente',
    className: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  CONFIRMED: {
    label: 'Pago',
    className: 'bg-forest-100 text-forest-900 border-forest-200',
  },
  REJECTED: {
    label: 'Pagamento recusado',
    className: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
};

export const DELIVERY_STATUS_META: Record<DeliveryStatus, { label: string; className: string }> = {
  NOT_DELIVERED: {
    label: 'Por entregar',
    className: 'bg-surface-muted text-ink-secondary border-border-subtle',
  },
  DELIVERED: {
    label: 'Entregue',
    className: 'bg-forest-900 text-white border-forest-900',
  },
};

export const FULFILLMENT_STATUS_META: Record<
  FulfillmentStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Em preparação',
    className: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  SUBMITTED: {
    label: 'Encaminhado à loja',
    className: 'bg-sky-50 text-sky-800 border-sky-200/80',
  },
  SHIPPED: {
    label: 'Enviado',
    className: 'bg-forest-100 text-forest-900 border-forest-200',
  },
  DELIVERED: {
    label: 'Entregue',
    className: 'bg-forest-900 text-white border-forest-900',
  },
  CANCELLED: {
    label: 'Cancelado',
    className: 'bg-stone-100 text-stone-600 border-stone-200',
  },
};

export function getProductCoverUrl(
  images?: Array<{ url: string; sortOrder: number }>,
): string | null {
  if (!images || images.length === 0) return null;
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  return sorted[0]?.url ?? null;
}

export function getShippingRangeText(
  handlingDays: number,
  shippingMinDays: number,
  shippingMaxDays: number,
): string {
  const min = handlingDays + shippingMinDays;
  const max = handlingDays + shippingMaxDays;
  if (min === max) return `${min} dia${min === 1 ? '' : 's'} útil${min === 1 ? '' : 'eis'}`;
  return `${min} a ${max} dias úteis`;
}

export function getErrorMessage(error: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

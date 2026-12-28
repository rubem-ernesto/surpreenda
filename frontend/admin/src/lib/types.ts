export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type AdminRole = 'SUPER_ADMIN' | 'OPERATOR';
export type AdminStatus = 'ACTIVE' | 'SUSPENDED';

export interface AdminSummary {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: string;
}

export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AdminAuthResponse {
  admin: AdminSummary;
  tokens: AuthTokens;
}

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ProductImage {
  id: string;
  cloudinaryPublicId: string | null;
  url: string;
  altText: string | null;
  sortOrder: number;
}

export type ProductStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'ARCHIVED';

export interface Product {
  id: string;
  storeId: string;
  categoryId: string;
  name: string;
  description: string;
  priceAmount: number;
  priceCurrency: string;
  status: ProductStatus;
  isIndividuallySellable: boolean;
  images: ProductImage[];
  createdAt: string;
}

export interface AdminStore {
  id: string;
  name: string;
  contact: string | null;
  isActive: boolean;
  ownerUserId: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { offers: number };
}

export interface SupplierOffer {
  productId: string;
  supplierId: string;
  supplierSku: string;
  costAmount: number;
  currency: string;
  handlingDays: number;
  shippingMinDays: number;
  shippingMaxDays: number;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';
export type DeliveryStatus = 'NOT_DELIVERED' | 'DELIVERED';
export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';
export type FulfillmentStatus = 'PENDING' | 'SUBMITTED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  deliveryStatus: DeliveryStatus;
  scheduledDeliveryDate: string;
  deliveredAt: string | null;
  deliveryLocation: {
    fullName: string;
    phone: string;
    addressLine: string;
    municipality: string;
    province: string;
    deliveryNotes: string | null;
  };
  totalAmount: number;
  currency: string;
  items: Array<{
    id: string;
    itemType: string;
    titleSnapshot: string;
    unitPriceAmount: number;
    currency: string;
    quantity: number;
    lineTotalAmount: number;
  }>;
  payment: {
    id: string;
    methodDescription: string;
    externalReference: string | null;
    amount: number;
    currency: string;
    status: PaymentStatus;
    notes: string | null;
  };
  placedAt: string;
}

export interface Fulfillment {
  id: string;
  supplierId: string;
  supplierSku: string;
  unitCostAmount: number;
  currency: string;
  quantity: number;
  status: FulfillmentStatus;
  supplierOrderRef: string | null;
  trackingCode: string | null;
  trackingUrl: string | null;
  createdAt: string;
  supplier?: { id: string; name: string };
  component: {
    productNameSnapshot: string;
    orderItem: {
      order: {
        id: string;
        orderNumber: string;
        status: string;
        recipientFullName: string;
        recipientPhone: string;
        recipientAddressLine: string;
        recipientMunicipality: string;
        recipientProvince: string;
      };
    };
  };
}

export type MediaUploadStatus = 'PENDING' | 'READY' | 'FAILED' | 'DELETED';

export interface MediaUpload {
  id: string;
  productId: string | null;
  status: MediaUploadStatus;
  fileName: string;
  asset: { url: string } | null;
  failureReason: string | null;
}

export interface AuthorizeMediaUploadResponse extends MediaUpload {
  upload: {
    method: string;
    url: string;
    fileFieldName: string;
    fields: Record<string, string>;
  };
}

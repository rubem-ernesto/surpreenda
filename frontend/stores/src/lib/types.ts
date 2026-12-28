export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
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
  updatedAt?: string;
}

export interface MyStore {
  id: string;
  name: string;
  contact: string | null;
  isActive: boolean;
  ownerUserId: string | null;
  createdAt: string;
  updatedAt: string;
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
  updatedAt?: string;
}

export type FulfillmentStatus = 'PENDING' | 'SUBMITTED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface Fulfillment {
  id: string;
  componentId: string;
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
  updatedAt: string;
  component: {
    id: string;
    productNameSnapshot: string;
    unitPriceAmount: number;
    currency: string;
    quantity: number;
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
        recipientDeliveryNotes: string | null;
      };
    };
  };
}

export type MediaUploadStatus = 'PENDING' | 'READY' | 'FAILED' | 'DELETED';

export interface MediaUpload {
  id: string;
  productId: string | null;
  storeId: string | null;
  purpose: 'PRODUCT_IMAGE' | 'READY_GIFT_COVER';
  status: MediaUploadStatus;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  actualSizeBytes: number | null;
  altText: string | null;
  sortOrder: number;
  asset: {
    url: string;
    width: number | null;
    height: number | null;
    format: string | null;
  } | null;
  failureReason: string | null;
  expiresAt: string;
  isExpired: boolean;
  createdAt: string;
}

export interface AuthorizeMediaUploadResponse extends MediaUpload {
  upload: {
    method: string;
    url: string;
    fileFieldName: string;
    fields: Record<string, string>;
  };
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

export interface AuthResponse {
  user: UserSummary;
  tokens: AuthTokens;
}

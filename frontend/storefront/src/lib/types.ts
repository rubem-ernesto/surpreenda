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

export type ReadyGiftStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface ReadyGift {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceAmount: number;
  priceCurrency: string;
  coverImagePublicId: string | null;
  coverImageUrl: string;
  status: ReadyGiftStatus;
  items: Array<{ productId: string; quantity: number }>;
  createdAt: string;
}

export interface LetterTemplate {
  id: string;
  title: string;
  occasion: string;
  body: string;
  isActive: boolean;
  createdAt: string;
}

export interface PublicStore {
  id: string;
  name: string;
}

export interface ShippingEstimate {
  handlingDays: number;
  shippingMinDays: number;
  shippingMaxDays: number;
}

export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: UserStatus;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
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

export type CartItemType = 'PRODUCT' | 'READY_GIFT' | 'CUSTOM_GIFT';

export interface CartCustomGiftItem {
  productId: string;
  productName: string;
  unitPriceAmount: number;
  unitPriceCurrency: string;
  quantity: number;
  isAvailable: boolean;
}

export interface CartItem {
  id: string;
  itemType: CartItemType;
  quantity: number;
  unitPriceAmount: number;
  lineTotalAmount: number;
  currency: string;
  isAvailable: boolean;
  product?: { id: string; name: string; imageUrl: string | null };
  readyGift?: { id: string; name: string; coverImageUrl: string };
  customGift?: { id: string; name: string | null; items: CartCustomGiftItem[] };
  letterTemplateId: string | null;
  customMessage: string | null;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  totalAmount: number;
  currency: string;
  updatedAt: string;
}

export interface Recipient {
  id: string;
  userId?: string;
  fullName: string;
  phone: string;
  addressLine: string;
  municipality: string;
  province: string;
  deliveryNotes: string | null;
  createdAt: string;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';
export type DeliveryStatus = 'NOT_DELIVERED' | 'DELIVERED';
export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';
export type FulfillmentStatus = 'PENDING' | 'SUBMITTED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItemComponent {
  id: string;
  sourceProductId: string;
  productNameSnapshot: string;
  unitPriceAmount: number;
  currency: string;
  quantity: number;
}

export interface OrderItem {
  id: string;
  itemType: CartItemType;
  sourceReadyGiftId: string | null;
  sourceCustomGiftId: string | null;
  titleSnapshot: string;
  unitPriceAmount: number;
  currency: string;
  quantity: number;
  lineTotalAmount: number;
  letterTemplateId: string | null;
  letterTitleSnapshot: string | null;
  letterBodySnapshot: string | null;
  customMessage: string | null;
  components: OrderItemComponent[];
}

export interface OrderPayment {
  id: string;
  methodDescription: string;
  externalReference: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  confirmedByAdminId: string | null;
  confirmedAt: string | null;
  notes: string | null;
}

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
  items: OrderItem[];
  payment: OrderPayment;
  placedAt: string;
  updatedAt: string;
}

export interface TrackingRecord {
  id: string;
  status: FulfillmentStatus;
  trackingCode: string | null;
  trackingUrl: string | null;
  quantity: number;
  component: {
    productNameSnapshot: string;
  };
}

export interface OrderAvailabilityDay {
  date: string;
  limit: number;
  used: number;
  remaining: number;
  available: boolean;
}

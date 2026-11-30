import type { Product, ProductVariant } from './electronics';

export interface DeliveryAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface SavedAddress extends DeliveryAddress {
  id: string;
  isDefault: boolean;
}

export interface OrderHistoryItem {
  id: string;
  productName: string;
  sku: string | null;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
}

export interface OrderHistoryEntry {
  id: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  createdAt: string;
  items: OrderHistoryItem[];
}

export interface WishlistEntry {
  productId: string;
  createdAt: string;
  product?: Product;
}

export interface ProductReview {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: string;
}

export interface CartProductLine {
  product: Product;
  variant?: ProductVariant;
  quantity: number;
}

export interface PlaceOrderRequest {
  items: Array<{ productId: string; variantId?: string; quantity: number }>;
  shippingAddress: DeliveryAddress;
  paymentMethod: 'UPI' | 'CARD' | 'SHOWROOM';
  idempotencyKey: string;
}

export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

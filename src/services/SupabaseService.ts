import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { productsApi } from './electronicsApi';
import type {
  CartProductLine,
  DeliveryAddress,
  OrderHistoryEntry,
  PlaceOrderRequest,
  ProductReview,
  SavedAddress,
  ServiceResult,
  WishlistEntry,
} from '../types/commerce';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The commerce request could not be completed.';
}

function requireConfiguration<T>(): ServiceResult<T> | null {
  return isSupabaseConfigured()
    ? null
    : { success: false, error: 'Supabase is not configured. Add the public project URL and anon key.' };
}

export class SupabaseService {
  async getAddresses(userId: string): Promise<ServiceResult<SavedAddress[]>> {
    const unavailable = requireConfiguration<SavedAddress[]>();
    if (unavailable) return unavailable;
    try {
      const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) return { success: false, error: error.message };
      return {
        success: true,
        data: (data ?? []).map((row: any) => ({
          id: row.id,
          fullName: row.full_name,
          phone: row.phone,
          addressLine1: row.address_line_1,
          addressLine2: row.address_line_2 ?? undefined,
          city: row.city,
          state: row.state,
          postalCode: row.postal_code,
          country: row.country,
          isDefault: row.is_default,
        })),
      };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async saveAddress(userId: string, address: DeliveryAddress): Promise<ServiceResult<SavedAddress>> {
    const unavailable = requireConfiguration<SavedAddress>();
    if (unavailable) return unavailable;
    try {
      const { data, error } = await supabase
        .from('addresses')
        .insert({
          user_id: userId,
          full_name: address.fullName,
          phone: address.phone,
          address_line_1: address.addressLine1,
          address_line_2: address.addressLine2 || null,
          city: address.city,
          state: address.state,
          postal_code: address.postalCode,
          country: address.country,
        })
        .select('*')
        .single();
      if (error) return { success: false, error: error.message };
      return {
        success: true,
        data: {
          id: data.id,
          fullName: data.full_name,
          phone: data.phone,
          addressLine1: data.address_line_1,
          addressLine2: data.address_line_2 ?? undefined,
          city: data.city,
          state: data.state,
          postalCode: data.postal_code,
          country: data.country,
          isDefault: data.is_default,
        },
      };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async getOrders(userId: string): Promise<ServiceResult<OrderHistoryEntry[]>> {
    const unavailable = requireConfiguration<OrderHistoryEntry[]>();
    if (unavailable) return unavailable;
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, status, payment_method, payment_status, subtotal, created_at, items:order_items(id, product_name, sku, variant_name, unit_price, quantity)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) return { success: false, error: error.message };
      return {
        success: true,
        data: (data ?? []).map((order: any) => ({
          id: order.id,
          status: order.status,
          paymentMethod: order.payment_method,
          paymentStatus: order.payment_status,
          subtotal: Number(order.subtotal),
          createdAt: order.created_at,
          items: (order.items ?? []).map((item: any) => ({
            id: item.id,
            productName: item.product_name,
            sku: item.sku,
            variantName: item.variant_name,
            unitPrice: Number(item.unit_price),
            quantity: item.quantity,
          })),
        })),
      };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async getWishlist(userId: string): Promise<ServiceResult<WishlistEntry[]>> {
    const unavailable = requireConfiguration<WishlistEntry[]>();
    if (unavailable) return unavailable;
    try {
      const { data, error } = await supabase
        .from('wishlists')
        .select('product_id, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) return { success: false, error: error.message };
      const rows = data ?? [];
      const productsResult = await productsApi.getByIds(rows.map((row: any) => row.product_id));
      if (!productsResult.success) return { success: false, error: productsResult.error };
      const productsById = new Map((productsResult.data ?? []).map((product) => [product.id, product]));
      return {
        success: true,
        data: rows.map((row: any) => ({
          productId: row.product_id,
          createdAt: row.created_at,
          product: productsById.get(row.product_id),
        })),
      };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async getProductReviews(productId: string): Promise<ServiceResult<ProductReview[]>> {
    const unavailable = requireConfiguration<ProductReview[]>();
    if (unavailable) return unavailable;
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('id, rating, title, body, created_at')
        .eq('product_id', productId)
        .eq('status', 'APPROVED')
        .order('created_at', { ascending: false });
      if (error) return { success: false, error: error.message };
      return {
        success: true,
        data: (data ?? []).map((review: any) => ({
          id: review.id,
          rating: review.rating,
          title: review.title,
          body: review.body,
          createdAt: review.created_at,
        })),
      };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async submitReview(
    userId: string,
    productId: string,
    review: Pick<ProductReview, 'rating' | 'title' | 'body'>,
  ): Promise<ServiceResult<void>> {
    const unavailable = requireConfiguration<void>();
    if (unavailable) return unavailable;
    try {
      const { error } = await supabase.from('reviews').insert({
        user_id: userId,
        product_id: productId,
        rating: review.rating,
        title: review.title,
        body: review.body,
        status: 'PENDING',
      });
      return error ? { success: false, error: error.message } : { success: true };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async addToWishlist(userId: string, productId: string): Promise<ServiceResult<void>> {
    const unavailable = requireConfiguration<void>();
    if (unavailable) return unavailable;
    try {
      const { error } = await supabase.from('wishlists').upsert(
        { user_id: userId, product_id: productId },
        { onConflict: 'user_id,product_id', ignoreDuplicates: true },
      );
      return error ? { success: false, error: error.message } : { success: true };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async removeFromWishlist(userId: string, productId: string): Promise<ServiceResult<void>> {
    const unavailable = requireConfiguration<void>();
    if (unavailable) return unavailable;
    try {
      const { error } = await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);
      return error ? { success: false, error: error.message } : { success: true };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async mergeGuestCart(userId: string, guestItems: CartProductLine[]): Promise<ServiceResult<CartProductLine[]>> {
    const unavailable = requireConfiguration<CartProductLine[]>();
    if (unavailable) return unavailable;
    try {
      void userId;
      const { error } = await supabase.rpc('sync_cart', {
        p_items: guestItems.map(({ product, variant, quantity }) => ({
          productId: product.id,
          variantId: variant?.id ?? null,
          quantity,
        })),
        p_merge: true,
      });
      if (error) return { success: false, error: error.message };
      return this.getCart(userId);
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async getCart(userId: string): Promise<ServiceResult<CartProductLine[]>> {
    const unavailable = requireConfiguration<CartProductLine[]>();
    if (unavailable) return unavailable;
    try {
      const { data: cart, error: cartError } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      if (cartError) return { success: false, error: cartError.message };
      if (!cart) return { success: true, data: [] };

      const { data: items, error: itemsError } = await supabase
        .from('cart_items')
        .select('product_id, variant_id, quantity')
        .eq('cart_id', cart.id);
      if (itemsError) return { success: false, error: itemsError.message };
      const availableItems = items ?? [];
      const productsResult = await productsApi.getByIds(availableItems.map((item: any) => item.product_id));
      if (!productsResult.success) return { success: false, error: productsResult.error };
      const productsById = new Map((productsResult.data ?? []).map((product) => [product.id, product]));
      return {
        success: true,
        data: availableItems.flatMap((item: any) => {
          const product = productsById.get(item.product_id);
          const variant = item.variant_id
            ? product?.variants?.find((candidate) => candidate.id === item.variant_id)
            : undefined;
          return product && (!item.variant_id || variant) ? [{ product, variant, quantity: item.quantity }] : [];
        }),
      };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async saveCart(userId: string, items: CartProductLine[]): Promise<ServiceResult<void>> {
    const unavailable = requireConfiguration<void>();
    if (unavailable) return unavailable;
    try {
      void userId;
      const { error } = await supabase.rpc('sync_cart', {
        p_items: items.map(({ product, variant, quantity }) => ({
          productId: product.id,
          variantId: variant?.id ?? null,
          quantity,
        })),
        p_merge: false,
      });
      return error ? { success: false, error: error.message } : { success: true };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }

  async placeOrder(request: PlaceOrderRequest): Promise<ServiceResult<string>> {
    const unavailable = requireConfiguration<string>();
    if (unavailable) return unavailable;
    try {
      const { data, error } = await supabase.rpc('place_order', {
        p_items: request.items,
        p_shipping_address: request.shippingAddress,
        p_payment_method: request.paymentMethod,
        p_idempotency_key: request.idempotencyKey,
      });
      if (error) return { success: false, error: error.message };
      if (typeof data !== 'string') return { success: false, error: 'The order service returned an invalid response.' };
      return { success: true, data };
    } catch (error) {
      return { success: false, error: getErrorMessage(error) };
    }
  }
}

export const supabaseService = new SupabaseService();

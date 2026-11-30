import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Product, ProductVariant } from '../types/electronics';
import { useAuth } from './AuthContext';
import { supabaseService } from '../services/SupabaseService';

export interface CartLine {
  product: Product;
  variant?: ProductVariant;
  quantity: number;
}

interface CartContextValue {
  items: CartLine[];
  itemCount: number;
  drawerOpen: boolean;
  syncError: string | null;
  retrySync: () => void;
  add: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  setQuantity: (productId: string, quantity: number, variantId?: string) => void;
  remove: (productId: string, variantId?: string) => void;
  clear: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const GUEST_CART_KEY = 'shivam-guest-cart';

function readGuestCart(): CartLine[] {
  try {
    const saved = window.localStorage.getItem(GUEST_CART_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line): line is CartLine =>
      typeof line?.product?.id === 'string'
      && typeof line.product.name === 'string'
      && typeof line.quantity === 'number'
      && Number.isInteger(line.quantity)
      && line.quantity > 0
      && (line.variant === undefined || typeof line.variant.id === 'string'),
    );
  } catch (error) {
    console.error('Unable to restore the saved shopping bag.', error);
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartLine[]>(readGuestCart);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const [retryPhase, setRetryPhase] = useState<'merge' | 'save' | null>(null);
  const [mergeAttempt, setMergeAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Unable to save the shopping bag on this device.', error);
    }
  }, [items]);

  useEffect(() => {
    if (!user) {
      setSyncedUserId(null);
      setSyncError(null);
      setRetryPhase(null);
      return;
    }

    let cancelled = false;
    setSyncError(null);
    void supabaseService.mergeGuestCart(user.id, items).then((result) => {
      if (cancelled) return;
      if (result.success && result.data) {
        setItems(result.data);
        setSyncedUserId(user.id);
        setRetryPhase(null);
      } else {
        setSyncError(result.error ?? 'Unable to merge your shopping bag.');
        setRetryPhase('merge');
      }
    });
    return () => { cancelled = true; };
  }, [user?.id, mergeAttempt]);

  useEffect(() => {
    if (!user || syncedUserId !== user.id) return;
    let cancelled = false;
    void supabaseService.saveCart(user.id, items).then((result) => {
      if (!cancelled && !result.success) {
        setSyncError(result.error ?? 'Unable to save your shopping bag.');
        setRetryPhase('save');
      } else if (!cancelled) {
        setSyncError(null);
        setRetryPhase(null);
      }
    });
    return () => { cancelled = true; };
  }, [items, syncedUserId, user?.id, saveAttempt]);

  const retrySync = () => {
    if (retryPhase === 'save') setSaveAttempt((attempt) => attempt + 1);
    else setMergeAttempt((attempt) => attempt + 1);
  };

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    drawerOpen,
    syncError,
    retrySync,
    add: (product, quantity = 1, variant) => {
      setItems((current) => {
        const existing = current.find((item) => item.product.id === product.id && item.variant?.id === variant?.id);
        const maximum = Math.min(product.stockQuantity, variant?.stockQuantity ?? product.stockQuantity);
        return existing
          ? current.map((item) => item.product.id === product.id
            && item.variant?.id === variant?.id
            ? { ...item, quantity: Math.min(maximum, item.quantity + quantity) }
            : item)
          : [...current, { product, variant, quantity: Math.min(maximum, quantity) }];
      });
      setDrawerOpen(true);
    },
    setQuantity: (productId, quantity, variantId) => {
      setItems((current) => current.map((item) => {
        if (item.product.id !== productId || item.variant?.id !== variantId) return item;
        const maximum = Math.min(item.product.stockQuantity, item.variant?.stockQuantity ?? item.product.stockQuantity);
        return { ...item, quantity: Math.min(maximum, Math.max(1, quantity)) };
      }));
    },
    remove: (productId, variantId) => setItems((current) => current.filter((item) =>
      item.product.id !== productId || item.variant?.id !== variantId,
    )),
    clear: () => setItems([]),
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
  }), [items, drawerOpen, syncError, retrySync]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}

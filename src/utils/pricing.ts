import type { Product, ProductVariant } from '../types/electronics';

export function getProductPricing(product: Product, variant?: ProductVariant) {
  const amount = variant?.price ?? product.offerPrice ?? product.sellingPrice;
  const compareAt = variant?.price !== undefined
    ? product.mrp ?? product.sellingPrice
    : product.offerPrice !== undefined && product.sellingPrice !== undefined
      ? product.sellingPrice
      : product.mrp;

  return {
    amount,
    compareAt: amount !== undefined && compareAt !== undefined && compareAt > amount
      ? compareAt
      : undefined,
  };
}

export function canPurchaseProduct(product: Product, variant?: ProductVariant) {
  const activeVariants = product.variants?.filter((item) => item.isActive) ?? [];
  if (activeVariants.length && !variant) return false;
  return product.priceDisplayMode === 'SHOW_PRICE'
    && getProductPricing(product, variant).amount !== undefined
    && product.availability === 'IN_STOCK'
    && product.stockQuantity > 0
    && (!variant || (variant.isActive && variant.stockQuantity > 0));
}

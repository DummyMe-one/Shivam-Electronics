import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';
import type { Product } from '../types/electronics';
import { Badge, Price, Rating } from './ui';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const primaryImage = product.images?.find((image) => image.isPrimary)?.imageUrl
    || product.images?.[0]?.imageUrl;
  const variantPrices = (product.variants ?? []).flatMap((variant) =>
    variant.isActive && variant.price !== undefined ? [variant.price] : [],
  );
  const amount = product.offerPrice ?? product.sellingPrice ?? (variantPrices.length ? Math.min(...variantPrices) : undefined);
  const compareAt = product.offerPrice !== undefined && product.sellingPrice !== undefined
    ? product.sellingPrice
    : product.mrp;
  const discountedPrice = amount !== undefined && compareAt !== undefined && amount < compareAt;
  const stockTone = product.availability === 'IN_STOCK'
    ? 'success'
    : product.availability === 'COMING_SOON'
      ? 'brand'
      : product.availability === 'ON_REQUEST'
        ? 'warning'
        : 'danger';
  const stockLabel = product.availability === 'IN_STOCK'
    ? 'In stock'
    : product.availability === 'COMING_SOON'
      ? 'Coming soon'
      : product.availability === 'ON_REQUEST'
        ? 'Available on request'
        : 'Out of stock';

  return (
    <article className="ds-product-card store-product-card">
      <div className="ds-product-card__media">
        <Link to={`/products/${product.slug}`} className="store-product-card__image-link" aria-label={`View ${product.name}`}>
          {primaryImage
            ? <img src={primaryImage} alt={product.images?.find((image) => image.isPrimary)?.altText || product.name} loading="lazy" />
            : <ImageOff className="ds-product-card__placeholder" aria-hidden="true" />}
        </Link>
        <div className="store-product-card__badges">
          {product.newArrival && <Badge tone="brand">New</Badge>}
          {product.popular && <Badge tone="warning">Popular</Badge>}
          {discountedPrice && <Badge tone="danger">Special price</Badge>}
        </div>
      </div>
      <div className="ds-product-card__content">
        {product.brand?.name && <p className="ds-product-card__brand">{product.brand.name}</p>}
        <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
        {product.rating > 0 && <Rating value={product.rating} />}
        {product.priceDisplayMode === 'SHOW_PRICE' && amount !== undefined
          ? <>{product.sellingPrice === undefined && variantPrices.length > 0 && <span className="store-product-card__from">From</span>}<Price amount={amount} compareAt={compareAt} /></>
          : <p className="store-product-card__contact">Contact for price</p>}
        <div className="store-product-card__availability">
          <Badge tone={stockTone}>{stockLabel}</Badge>
        </div>
      </div>
    </article>
  );
}

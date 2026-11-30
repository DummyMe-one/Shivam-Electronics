import { ArrowUpRight, Heart, Image as ImageIcon } from 'lucide-react';
import { Badge } from './Badge';
import { Price } from './Price';
import { Rating } from './Rating';
import { Skeleton } from './Skeleton';

interface ProductCardBaseProps {
  imageUrl?: string;
  brand?: string;
  compareAt?: number;
  rating?: number;
  reviewCount?: number;
  stock?: 'in-stock' | 'low-stock' | 'out-of-stock';
  onWishlist?: () => void;
  href?: string;
}

export type ProductCardProps = ProductCardBaseProps & (
  | { preview: true; name?: never; amount?: never }
  | { preview?: false; name: string; amount: number }
);

export function ProductCard({
  preview,
  name,
  imageUrl,
  brand,
  amount,
  compareAt,
  rating,
  reviewCount,
  stock = 'in-stock',
  onWishlist,
  href,
}: ProductCardProps) {
  return (
    <article className={`ds-product-card${preview ? ' ds-product-card--preview' : ''}`}>
      <div className="ds-product-card__media">
        {imageUrl
          ? <img src={imageUrl} alt={preview ? '' : name} loading="lazy" />
          : <ImageIcon className="ds-product-card__placeholder" aria-hidden="true" />}
        {!preview && (
          <Badge tone={stock === 'in-stock' ? 'success' : stock === 'low-stock' ? 'warning' : 'danger'}>
            {stock === 'in-stock' ? 'In stock' : stock === 'low-stock' ? 'Low stock' : 'Out of stock'}
          </Badge>
        )}
        {onWishlist && (
          <button type="button" className="ds-product-card__wishlist" aria-label="Add to wishlist" onClick={onWishlist}>
            <Heart aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="ds-product-card__content">
        {brand && <p className="ds-product-card__brand">{brand}</p>}
        {preview ? (
          <>
            <Skeleton />
            <Skeleton className="ds-product-card__preview-short" />
            <Skeleton className="ds-product-card__preview-price" />
          </>
        ) : (
          <>
            <h3>{href ? <a href={href}>{name}</a> : name}</h3>
            {rating !== undefined && <Rating value={rating} count={reviewCount} />}
            <Price amount={amount} compareAt={compareAt} />
            <span className="ds-product-card__link">View details <ArrowUpRight aria-hidden="true" /></span>
          </>
        )}
      </div>
    </article>
  );
}

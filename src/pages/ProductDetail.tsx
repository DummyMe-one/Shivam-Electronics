import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Heart, ImageOff, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useProducts } from '../hooks/useElectronicsData';
import EnquiryModal from '../components/EnquiryModal';
import ProductCard from '../components/ProductCard';
import { Badge, Breadcrumb, Button, Card, EmptyState, Input, Price, Rating, Skeleton } from '../components/ui';
import { useCart } from '../contexts/CartContext';
import { canPurchaseProduct, getProductPricing } from '../utils/pricing';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { supabaseService } from '../services/SupabaseService';
import type { ProductReview } from '../types/commerce';

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { products, loading, error } = useProducts();
  const { add } = useCart();
  const { settings } = useSiteSettings();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeImage, setActiveImage] = useState(0);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [wishlistError, setWishlistError] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewError, setReviewError] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' });

  const product = products.find((item) => item.slug === slug);
  const activeVariants = product?.variants?.filter((variant) => variant.isActive) ?? [];
  const selectedVariant = activeVariants.find((variant) => variant.id === selectedVariantId);
  useEffect(() => {
    setSelectedVariantId(activeVariants.find((variant) => variant.stockQuantity > 0)?.id ?? '');
  }, [product?.id]);

  useEffect(() => {
    if (!user || !product) {
      setIsSaved(false);
      return;
    }
    let cancelled = false;
    void supabaseService.getWishlist(user.id).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setIsSaved(result.data?.some((entry) => entry.productId === product.id) ?? false);
        setWishlistError('');
      } else {
        setWishlistError(result.error ?? 'Unable to load your wishlist.');
      }
    });
    return () => { cancelled = true; };
  }, [user?.id, product?.id]);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    void supabaseService.getProductReviews(product.id).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setReviews(result.data ?? []);
        setReviewError('');
      } else {
        setReviewError(result.error ?? 'Unable to load reviews.');
      }
    });
    return () => { cancelled = true; };
  }, [product?.id]);

  const toggleWishlist = async () => {
    if (!product) return;
    if (!user) {
      navigate(`/auth?returnTo=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    setWishlistError('');
    const result = isSaved
      ? await supabaseService.removeFromWishlist(user.id, product.id)
      : await supabaseService.addToWishlist(user.id, product.id);
    if (!result.success) {
      setWishlistError(result.error ?? 'Unable to update your wishlist.');
      return;
    }
    setIsSaved(!isSaved);
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!product || !user || reviewBusy) return;
    setReviewError('');
    setReviewNotice('');
    setReviewBusy(true);
    try {
      const result = await supabaseService.submitReview(user.id, product.id, {
        rating: reviewForm.rating,
        title: reviewForm.title.trim() || null,
        body: reviewForm.body.trim() || null,
      });
      if (!result.success) {
        setReviewError(result.error ?? 'Unable to submit your review.');
      } else {
        setReviewNotice('Thanks for sharing. Your review will appear after moderation.');
        setReviewForm({ rating: 5, title: '', body: '' });
      }
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : 'Unable to submit your review.');
    } finally {
      setReviewBusy(false);
    }
  };
  const relatedProducts = useMemo(() => product
    ? products.filter((item) => item.id !== product.id && item.categoryId === product.categoryId).slice(0, 4)
    : [], [products, product]);

  if (loading) {
    return (
      <main className="commerce-page product-detail-page">
        <div className="commerce-shell product-detail-loading" aria-label="Loading product">
          <Skeleton shape="block" />
          <div><Skeleton /><Skeleton /><Skeleton /></div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="commerce-page product-detail-page">
        <div className="commerce-shell product-detail-message">
          <EmptyState title="Product details are unavailable" description={error} />
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="commerce-page product-detail-page">
        <div className="commerce-shell product-detail-message">
          <EmptyState title="We couldn't find that product" description="It may have moved or is no longer available in the collection." action={<Link className="home-primary-link" to="/products">Browse the collection <ArrowRight aria-hidden="true" /></Link>} />
        </div>
      </main>
    );
  }

  const images = product.images ?? [];
  const activeImageUrl = images[activeImage]?.imageUrl;
  const pricing = getProductPricing(product, selectedVariant);
  const purchasable = canPurchaseProduct(product, selectedVariant);
  const hasOnlinePrice = product.priceDisplayMode === 'SHOW_PRICE' && pricing.amount !== undefined;
  const canShowAddButton = hasOnlinePrice && product.availability === 'IN_STOCK' && product.stockQuantity > 0;
  const stockTone = product.availability === 'IN_STOCK'
    ? 'success'
    : product.availability === 'COMING_SOON'
      ? 'brand'
      : product.availability === 'ON_REQUEST'
        ? 'warning'
        : 'danger';
  const stockLabel = product.availability === 'IN_STOCK'
    ? product.stockQuantity > 0 ? 'In stock and ready to ship' : 'Check availability'
    : product.availability === 'COMING_SOON'
      ? 'Coming soon'
      : product.availability === 'ON_REQUEST'
        ? 'Available on request'
        : 'Currently unavailable';

  return (
    <main className="commerce-page product-detail-page">
      <div className="commerce-shell">
        <Breadcrumb items={[
          { label: 'Shop', href: '/products' },
          ...(product.category ? [{ label: product.category.name, href: `/categories/${product.category.slug}` }] : []),
          { label: product.name },
        ]} />

        <div className="product-detail-layout">
          <section className="product-gallery" aria-label="Product images">
            <div className="product-gallery__main">
              {activeImageUrl
                ? <img src={activeImageUrl} alt={images[activeImage]?.altText || product.name} />
                : <div className="product-gallery__placeholder"><ImageOff aria-hidden="true" /><span>Image coming soon</span></div>}
              <Badge tone={stockTone}>{stockLabel}</Badge>
            </div>
            {images.length > 1 && (
              <div className="product-gallery__thumbs" aria-label="Choose product image">
                {images.map((image, index) => (
                  <button type="button" className={index === activeImage ? 'is-selected' : ''} key={image.id} onClick={() => setActiveImage(index)} aria-label={`View image ${index + 1}`}>
                    <img src={image.imageUrl} alt={image.altText || ''} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="product-detail-info">
            {product.brand?.name && <p className="product-detail-brand">{product.brand.name}</p>}
            <h1>{product.name}</h1>
            {product.sku && <p className="product-detail-sku">Model / SKU <span>{product.sku}</span></p>}
            {product.rating > 0 && <div className="product-detail-rating"><Rating value={product.rating} /><span>Customer rating</span></div>}

            <Card className="product-price-panel">
              <p className="commerce-eyebrow">YOUR PRICE</p>
              {product.priceDisplayMode === 'SHOW_PRICE' && pricing.amount !== undefined
                ? <Price amount={pricing.amount} compareAt={pricing.compareAt} size="lg" />
                : <p className="product-contact-price">{product.priceDisplayMode === 'CALL_US' ? 'Call for today’s price' : 'Price available on request'}</p>}
              <p>Inclusive of applicable taxes. Final delivery details are confirmed at checkout.</p>
            </Card>

            {activeVariants.length > 0 && (
              <label className="product-variant-picker">
                <span>Choose an option</span>
                <select value={selectedVariantId} onChange={(event) => setSelectedVariantId(event.target.value)} required>
                  <option value="" disabled>Select an available option</option>
                  {activeVariants.map((variant) => (
                    <option key={variant.id} value={variant.id} disabled={variant.stockQuantity < 1}>
                      {variant.name}{variant.price !== undefined ? ` · ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(variant.price)}` : ''}{variant.stockQuantity < 1 ? ' · Out of stock' : ''}
                    </option>
                  ))}
                </select>
                {selectedVariant && (
                  <small>
                    {Object.entries(selectedVariant.options).map(([label, value]) => `${label}: ${value}`).join(' · ')}
                    {selectedVariant.sku ? ` · SKU ${selectedVariant.sku}` : ''}
                  </small>
                )}
              </label>
            )}

            {product.shortDescription && <p className="product-detail-description">{product.shortDescription}</p>}

            <div className="product-detail-assurances">
              {product.warranty && <span><ShieldCheck aria-hidden="true" /><strong>{product.warranty} warranty</strong></span>}
              <span><Phone aria-hidden="true" /><a href={settings.contactPhone ? `tel:${settings.contactPhone.replace(/[^\d+]/g, '')}` : '/#/contact'}>{settings.contactPhone ? 'Call our product experts' : 'Speak with a product expert'}</a></span>
            </div>

            <div className="product-detail-actions">
              {canShowAddButton
                ? <Button size="lg" disabled={!purchasable} onClick={() => add(product, 1, selectedVariant)}><span>Add to bag</span><ArrowRight aria-hidden="true" /></Button>
                : <Button size="lg" onClick={() => setIsEnquiryOpen(true)}><MessageCircle aria-hidden="true" /> Ask about this product</Button>}
              <Button
                variant="secondary"
                size="lg"
                disabled={authLoading}
                aria-pressed={isSaved}
                onClick={() => void toggleWishlist()}
              >
                <Heart aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} />
                {isSaved ? 'Saved' : 'Save'}
              </Button>
              <a className="product-detail-call" href={settings.contactPhone ? `tel:${settings.contactPhone.replace(/[^\d+]/g, '')}` : '/#/contact'}><Phone aria-hidden="true" /> {settings.contactPhone ? 'Call showroom' : 'Contact showroom'}</a>
            </div>
            {wishlistError && <p className="auth-feedback is-error" role="alert">{wishlistError}</p>}

            <div className="product-detail-note">
              <ShieldCheck aria-hidden="true" />
              <span>Need help choosing? Our team can walk you through the features and availability.</span>
            </div>
          </section>
        </div>

        {product.description && (
          <section className="product-detail-section">
            <div className="product-detail-section__heading"><p className="commerce-eyebrow">GET TO KNOW IT</p><h2>Product details</h2></div>
            <Card><p className="product-long-description">{product.description}</p></Card>
          </section>
        )}

        {product.specifications?.length > 0 && (
          <section className="product-detail-section">
            <div className="product-detail-section__heading"><p className="commerce-eyebrow">THE DETAILS</p><h2>Specifications</h2></div>
            <Card className="product-specifications">
              {product.specifications.map((specification) => (
                <div key={specification.id}><span>{specification.attribute?.name ?? 'Specification'}</span><strong>{specification.value}</strong></div>
              ))}
            </Card>
          </section>
        )}

        <section className="product-detail-section" aria-labelledby="product-reviews-title">
          <div className="product-detail-section__heading">
            <div><p className="commerce-eyebrow">CUSTOMER NOTES</p><h2 id="product-reviews-title">Reviews</h2></div>
            {product.rating > 0 && <Rating value={product.rating} count={reviews.length} />}
          </div>
          {reviewError && <p className="auth-feedback is-error" role="alert">{reviewError}</p>}
          {reviews.length ? (
            <div className="product-review-list">
              {reviews.map((review) => (
                <article className="product-review" key={review.id}>
                  <Rating value={review.rating} />
                  {review.title && <h3>{review.title}</h3>}
                  {review.body && <p>{review.body}</p>}
                  <time dateTime={review.createdAt}>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(review.createdAt))}</time>
                </article>
              ))}
            </div>
          ) : !reviewError ? (
            <Card><p className="product-review-empty">No published reviews yet. Be the first to share your experience.</p></Card>
          ) : null}
          {user ? (
            <Card className="product-review-form-card">
              <form className="product-review-form" onSubmit={(event) => void submitReview(event)}>
                <h3>Share your experience</h3>
                <label className="product-variant-picker">
                  <span>Your rating</span>
                  <select value={reviewForm.rating} onChange={(event) => setReviewForm((current) => ({ ...current, rating: Number(event.target.value) }))}>
                    {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}
                  </select>
                </label>
                <Input label="Review title (optional)" value={reviewForm.title} onChange={(event) => setReviewForm((current) => ({ ...current, title: event.target.value }))} maxLength={120} />
                <label className="ds-field">
                  <span className="ds-label">Your review (optional)</span>
                  <textarea className="ds-input" value={reviewForm.body} onChange={(event) => setReviewForm((current) => ({ ...current, body: event.target.value }))} maxLength={2000} rows={4} />
                </label>
                <Button type="submit" loading={reviewBusy}>Submit review</Button>
                {reviewNotice && <p className="auth-feedback is-success" role="status">{reviewNotice}</p>}
              </form>
            </Card>
          ) : (
            <p className="product-review-signin"><Link to={`/auth?returnTo=${encodeURIComponent(`/products/${product.slug}`)}`}>Sign in</Link> to leave a review.</p>
          )}
        </section>

        {relatedProducts.length > 0 && (
          <section className="product-detail-section">
            <div className="product-detail-section__heading">
              <div><p className="commerce-eyebrow">MORE TO EXPLORE</p><h2>From the same collection</h2></div>
              <Link to="/products">View all <ArrowRight aria-hidden="true" /></Link>
            </div>
            <div className="home-product-grid">
              {relatedProducts.map((related) => <ProductCard key={related.id} product={related} />)}
            </div>
          </section>
        )}
      </div>

      <EnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        prefillProduct={{ id: product.id, name: product.name, sku: product.sku }}
      />
    </main>
  );
}

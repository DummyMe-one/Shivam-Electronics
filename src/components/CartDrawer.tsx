import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { Badge, Button, EmptyState, Price, QuantityStepper } from './ui';
import { getProductPricing } from '../utils/pricing';

export default function CartDrawer() {
  const { items, itemCount, drawerOpen, closeDrawer, remove, setQuantity, syncError, retrySync } = useCart();
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const closeDrawerRef = useRef(closeDrawer);
  closeDrawerRef.current = closeDrawer;
  const subtotal = items.reduce((total, item) => {
    const { amount } = getProductPricing(item.product, item.variant);
    return total + (amount ?? 0) * item.quantity;
  }, 0);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawerRef.current();
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [drawerOpen]);

  if (!drawerOpen) return null;

  return (
    <div className="cart-drawer-layer">
      <button className="cart-drawer-backdrop" onClick={closeDrawer} aria-label="Close shopping bag" />
      <aside ref={drawerRef} tabIndex={-1} className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
        <header className="cart-drawer__header">
          <div>
            <p className="commerce-eyebrow">YOUR SELECTION</p>
            <h2 id="cart-drawer-title">Shopping bag <span>{itemCount}</span></h2>
          </div>
          <button ref={closeButtonRef} type="button" className="cart-drawer__close" onClick={closeDrawer} aria-label="Close shopping bag"><X aria-hidden="true" /></button>
        </header>
        {syncError && <div className="cart-sync-warning" role="status"><span>{syncError}</span><Button variant="secondary" size="sm" onClick={retrySync}>Retry sync</Button></div>}

        {items.length === 0 ? (
          <div className="cart-drawer__empty">
            <EmptyState title="Your bag is taking a breather" description="When something catches your eye, add it here and it will be waiting." action={<Button variant="secondary" onClick={closeDrawer}>Continue exploring</Button>} />
          </div>
        ) : (
          <>
            <div className="cart-drawer__items">
              {items.map(({ product, variant, quantity }) => {
                const image = product.images?.find((item) => item.isPrimary)?.imageUrl || product.images?.[0]?.imageUrl;
                const price = getProductPricing(product, variant);
                return (
                  <article className="cart-line" key={`${product.id}-${variant?.id ?? 'base'}`}>
                    <Link to={`/products/${product.slug}`} className="cart-line__image" onClick={closeDrawer}>
                      {image ? <img src={image} alt={product.name} /> : <ShoppingBag aria-hidden="true" />}
                    </Link>
                    <div className="cart-line__info">
                      <div className="cart-line__heading">
                        <div>
                          {product.brand?.name && <span>{product.brand.name}</span>}
                          <Link to={`/products/${product.slug}`} onClick={closeDrawer}>{product.name}</Link>
                        </div>
                        <button type="button" onClick={() => remove(product.id, variant?.id)} aria-label={`Remove ${product.name}${variant ? `, ${variant.name}` : ''}`}><Trash2 aria-hidden="true" /></button>
                      </div>
                      {variant && <span className="cart-line__variant">{variant.name}</span>}
                      {price.amount !== undefined
                        ? <Price amount={price.amount} compareAt={price.compareAt} />
                        : <Badge tone="warning">Price on request</Badge>}
                      <QuantityStepper value={quantity} onChange={(value) => setQuantity(product.id, value, variant?.id)} label={`Quantity for ${product.name}`} max={Math.max(1, Math.min(product.stockQuantity, variant?.stockQuantity ?? product.stockQuantity))} />
                    </div>
                  </article>
                );
              })}
            </div>
            <footer className="cart-drawer__footer">
              <div className="cart-drawer__subtotal"><span>Subtotal</span><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(subtotal)}</strong></div>
              <p>Shipping and any applicable taxes are calculated at checkout.</p>
              <Link to="/cart" className="cart-drawer__secondary" onClick={closeDrawer}>View bag</Link>
              <Link to="/checkout" className="cart-drawer__checkout" onClick={closeDrawer}>Continue to checkout <ArrowRight aria-hidden="true" /></Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

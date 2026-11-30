import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { Badge, Button, EmptyState, Price, QuantityStepper } from '../components/ui';
import { getProductPricing } from '../utils/pricing';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function Cart() {
  const { items, itemCount, remove, setQuantity, syncError, retrySync } = useCart();
  const subtotal = items.reduce((total, item) => {
    const { amount } = getProductPricing(item.product, item.variant);
    return total + (amount ?? 0) * item.quantity;
  }, 0);

  return (
    <main className="commerce-page cart-page">
      <div className="commerce-shell">
        <nav className="commerce-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Shopping bag</span>
        </nav>
        <header className="cart-page__heading">
          <div><p className="commerce-eyebrow">YOUR SELECTION</p><h1>Your shopping bag</h1></div>
          <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
        </header>
        {syncError && <div className="cart-sync-warning" role="status"><span>{syncError}</span><Button variant="secondary" size="sm" onClick={retrySync}>Retry sync</Button></div>}

        {items.length === 0 ? (
          <div className="cart-page__empty">
            <EmptyState
              title="Your bag is ready for something good"
              description="Explore the collection and add something that feels right for your home."
              action={<Link className="home-primary-link" to="/products">Explore the collection <ArrowRight aria-hidden="true" /></Link>}
            />
          </div>
        ) : (
          <div className="cart-page__layout">
            <section className="cart-page__lines" aria-label="Items in your shopping bag">
              {items.map(({ product, variant, quantity }) => {
                const image = product.images?.find((item) => item.isPrimary)?.imageUrl || product.images?.[0]?.imageUrl;
                const pricing = getProductPricing(product, variant);
                return (
                  <article className="cart-page-line" key={`${product.id}-${variant?.id ?? 'base'}`}>
                    <Link to={`/products/${product.slug}`} className="cart-page-line__image">
                      {image ? <img src={image} alt={product.name} /> : <ShoppingBag aria-hidden="true" />}
                    </Link>
                    <div className="cart-page-line__details">
                      {product.brand?.name && <span className="cart-page-line__brand">{product.brand.name}</span>}
                      <Link className="cart-page-line__name" to={`/products/${product.slug}`}>{product.name}</Link>
                      {variant && <span className="cart-line__variant">{variant.name}</span>}
                      <Badge tone={product.availability === 'IN_STOCK' ? 'success' : 'warning'}>
                        {product.availability === 'IN_STOCK' ? 'In stock' : 'Availability may change'}
                      </Badge>
                      <div className="cart-page-line__controls">
                        <QuantityStepper value={quantity} onChange={(value) => setQuantity(product.id, value, variant?.id)} label={`Quantity for ${product.name}`} max={Math.max(1, Math.min(product.stockQuantity, variant?.stockQuantity ?? product.stockQuantity))} />
                        <button type="button" className="cart-page-line__remove" onClick={() => remove(product.id, variant?.id)} aria-label={`Remove ${product.name}${variant ? `, ${variant.name}` : ''}`}>
                          <Trash2 aria-hidden="true" /> Remove
                        </button>
                      </div>
                    </div>
                    <div className="cart-page-line__price">
                      {pricing.amount !== undefined
                        ? <Price amount={pricing.amount * quantity} compareAt={pricing.compareAt ? pricing.compareAt * quantity : undefined} />
                        : <Badge tone="warning">Price on request</Badge>}
                    </div>
                  </article>
                );
              })}
              <Link to="/products" className="cart-continue"><ArrowLeft aria-hidden="true" /> Continue shopping</Link>
            </section>

            <aside className="cart-summary">
              <p className="commerce-eyebrow">ORDER SUMMARY</p>
              <h2>Almost yours.</h2>
              <div className="cart-summary__row"><span>Subtotal</span><strong>{formatCurrency(subtotal)}</strong></div>
              <div className="cart-summary__row"><span>Shipping</span><span>Calculated at checkout</span></div>
              <div className="cart-summary__total"><span>Estimated total</span><strong>{formatCurrency(subtotal)}</strong></div>
              <p className="cart-summary__note">Final shipping and applicable taxes are confirmed in the next step.</p>
              <Link to="/checkout" className="cart-drawer__checkout">Continue to checkout <ArrowRight aria-hidden="true" /></Link>
              <div className="cart-summary__trust"><ShieldCheck aria-hidden="true" /><span>Your selection is kept together while you shop.</span></div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

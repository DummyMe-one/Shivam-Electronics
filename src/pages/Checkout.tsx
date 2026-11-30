import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, LockKeyhole, ShieldCheck } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Badge, Button, EmptyState, Input, Price } from '../components/ui';
import { getProductPricing } from '../utils/pricing';
import { supabaseService } from '../services/SupabaseService';
import type { DeliveryAddress } from '../types/commerce';

const checkoutSteps = ['Delivery', 'Shipping', 'Payment', 'Review'];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export default function Checkout() {
  const { items, itemCount, clear, syncError, retrySync } = useCart();
  const { user, loading: authLoading } = useAuth();
  const [step, setStep] = useState(0);
  const [shipping, setShipping] = useState('standard');
  const [payment, setPayment] = useState('upi');
  const [orderId, setOrderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [addressNotice, setAddressNotice] = useState('');
  const idempotencyKey = useRef(crypto.randomUUID());
  const [delivery, setDelivery] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const formRef = useRef<HTMLFormElement>(null);
  const subtotal = items.reduce((total, item) => total + (getProductPricing(item.product, item.variant).amount ?? 0) * item.quantity, 0);

  const updateDelivery = (field: keyof typeof delivery) => (event: ChangeEvent<HTMLInputElement>) => {
    setDelivery((current) => ({ ...current, [field]: event.target.value }));
  };

  const next = () => {
    if (step === 0 && formRef.current && !formRef.current.reportValidity()) return;
    setStep((current) => Math.min(checkoutSteps.length - 1, current + 1));
  };

  const placeOrder = async () => {
    if (!user || submitting) return;
    setError('');
    setAddressNotice('');
    setSubmitting(true);
    const shippingAddress: DeliveryAddress = {
      fullName: `${delivery.firstName} ${delivery.lastName}`.trim(),
      phone: delivery.phone,
      addressLine1: delivery.address,
      addressLine2: delivery.addressLine2 || undefined,
      city: delivery.city,
      state: delivery.state,
      postalCode: delivery.postalCode,
      country: 'India',
    };

    try {
      const result = await supabaseService.placeOrder({
        items: items.map(({ product, variant, quantity }) => ({ productId: product.id, variantId: variant?.id, quantity })),
        shippingAddress,
        paymentMethod: payment === 'store' ? 'SHOWROOM' : payment.toUpperCase() as 'UPI' | 'CARD',
        idempotencyKey: idempotencyKey.current,
      });
      if (!result.success || !result.data) {
        setError(result.error ?? 'We could not place your order. Please try again.');
        return;
      }

      setOrderId(result.data);
      clear();
      const addressResult = await supabaseService.saveAddress(user.id, shippingAddress);
      if (!addressResult.success) {
        setAddressNotice(`Your order is confirmed, but we couldn't save this address to your account: ${addressResult.error}`);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'We could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return <main className="commerce-page checkout-page"><div className="commerce-shell"><p>Preparing secure checkout…</p></div></main>;
  }

  if (orderId) {
    return (
      <main className="commerce-page checkout-page">
        <div className="commerce-shell checkout-empty">
          <EmptyState
            title="Your order is in."
            description={`Order ${orderId} has been received. The showroom will confirm payment and delivery details with you.`}
            action={<Link className="home-primary-link" to="/account">View your account <ArrowRight aria-hidden="true" /></Link>}
          />
          {addressNotice && <p className="auth-feedback is-error" role="status">{addressNotice}</p>}
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="commerce-page checkout-page">
        <div className="commerce-shell checkout-empty">
          <EmptyState title="A checkout needs a shopping bag" description="There aren't any items in your bag yet. Find something you'll love and it will be waiting here." action={<Link className="home-primary-link" to="/products">Explore the collection <ArrowRight aria-hidden="true" /></Link>} />
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="commerce-page checkout-page">
        <div className="commerce-shell checkout-empty">
          <EmptyState
            title="Sign in to complete your order"
            description="Your shopping bag is saved on this device. Sign in or create an account to continue securely."
            action={<Link className="home-primary-link" to="/auth?returnTo=%2Fcheckout">Continue to sign in <ArrowRight aria-hidden="true" /></Link>}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="commerce-page checkout-page">
      <div className="commerce-shell">
        <nav className="commerce-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><Link to="/cart">Shopping bag</Link><span aria-hidden="true">/</span><span aria-current="page">Checkout</span>
        </nav>
        <header className="checkout-header">
          <div><p className="commerce-eyebrow">A FEW MORE DETAILS</p><h1>Checkout</h1></div>
          <span><LockKeyhole aria-hidden="true" /> Secure checkout</span>
        </header>
        {syncError && <div className="cart-sync-warning" role="status"><span>{syncError}</span><Button variant="secondary" size="sm" onClick={retrySync}>Retry sync</Button></div>}

        <nav className="checkout-steps" aria-label="Checkout progress">
          {checkoutSteps.map((label, index) => (
            <button type="button" key={label} onClick={() => index < step && setStep(index)} className={index === step ? 'is-current' : index < step ? 'is-complete' : ''} aria-current={index === step ? 'step' : undefined}>
              <span>{index < step ? <Check aria-hidden="true" /> : index + 1}</span>{label}
            </button>
          ))}
        </nav>

        <div className="checkout-layout">
          <section className="checkout-panel">
            {step === 0 && (
              <>
                <div className="checkout-panel__heading"><p className="commerce-eyebrow">STEP 01</p><h2>Where should we deliver?</h2><p>Share the details for your delivery.</p></div>
                <form ref={formRef} className="checkout-form">
                  <div className="checkout-form__split">
                    <Input label="First name" name="firstName" autoComplete="given-name" value={delivery.firstName} onChange={updateDelivery('firstName')} required />
                    <Input label="Last name" name="lastName" autoComplete="family-name" value={delivery.lastName} onChange={updateDelivery('lastName')} required />
                  </div>
                  <Input label="Email address" name="email" type="email" autoComplete="email" value={delivery.email} onChange={updateDelivery('email')} required />
                  <Input label="Phone number" name="phone" type="tel" autoComplete="tel" value={delivery.phone} onChange={updateDelivery('phone')} required />
                  <Input label="Street address" name="address" autoComplete="street-address" value={delivery.address} onChange={updateDelivery('address')} required />
                  <Input label="Apartment, suite, etc. (optional)" name="addressLine2" autoComplete="address-line2" value={delivery.addressLine2} onChange={updateDelivery('addressLine2')} />
                  <div className="checkout-form__split">
                    <Input label="City" name="city" autoComplete="address-level2" value={delivery.city} onChange={updateDelivery('city')} required />
                    <Input label="State" name="state" autoComplete="address-level1" value={delivery.state} onChange={updateDelivery('state')} required />
                  </div>
                  <div className="checkout-form__split">
                    <Input label="PIN code" name="postalCode" inputMode="numeric" autoComplete="postal-code" value={delivery.postalCode} onChange={updateDelivery('postalCode')} required />
                  </div>
                </form>
              </>
            )}

            {step === 1 && (
              <>
                <div className="checkout-panel__heading"><p className="commerce-eyebrow">STEP 02</p><h2>Choose delivery.</h2><p>We'll confirm availability and timing with your order.</p></div>
                <div className="checkout-options">
                  <label className={shipping === 'standard' ? 'is-selected' : ''}>
                    <input type="radio" name="shipping" value="standard" checked={shipping === 'standard'} onChange={() => setShipping('standard')} />
                    <span><strong>Standard delivery</strong><small>Delivery options confirmed for your address</small></span><Badge tone="success">Available</Badge>
                  </label>
                  <label className={shipping === 'store' ? 'is-selected' : ''}>
                    <input type="radio" name="shipping" value="store" checked={shipping === 'store'} onChange={() => setShipping('store')} />
                    <span><strong>Arrange with the showroom</strong><small>Our team will help coordinate delivery</small></span><Badge tone="brand">Flexible</Badge>
                  </label>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="checkout-panel__heading"><p className="commerce-eyebrow">STEP 03</p><h2>Choose a payment preference.</h2><p>Our showroom will confirm the secure payment details with you after your order.</p></div>
                <div className="checkout-options">
                  <label className={payment === 'upi' ? 'is-selected' : ''}>
                    <input type="radio" name="payment" value="upi" checked={payment === 'upi'} onChange={() => setPayment('upi')} />
                    <span><strong>UPI</strong><small>We’ll share payment instructions after confirmation</small></span>
                  </label>
                  <label className={payment === 'card' ? 'is-selected' : ''}>
                    <input type="radio" name="payment" value="card" checked={payment === 'card'} onChange={() => setPayment('card')} />
                    <span><strong>Credit or debit card</strong><small>We’ll arrange a secure payment link</small></span>
                  </label>
                  <label className={payment === 'store' ? 'is-selected' : ''}>
                    <input type="radio" name="payment" value="store" checked={payment === 'store'} onChange={() => setPayment('store')} />
                    <span><strong>Discuss with the showroom</strong><small>Our team will help choose an option</small></span>
                  </label>
                </div>
                <p className="checkout-honesty"><ShieldCheck aria-hidden="true" /> No payment details are collected here. Nothing is charged when you place this order.</p>
              </>
            )}

            {step === 3 && (
              <>
                <div className="checkout-panel__heading"><p className="commerce-eyebrow">STEP 04</p><h2>Everything look right?</h2><p>Review your selection before continuing.</p></div>
                <div className="checkout-review">
                  {items.map(({ product, variant, quantity }) => {
                    const pricing = getProductPricing(product, variant);
                    return <div key={`${product.id}-${variant?.id ?? 'base'}`}><span>{product.name}{variant ? ` · ${variant.name}` : ''} <i>× {quantity}</i></span>{pricing.amount !== undefined && <Price amount={pricing.amount * quantity} />}</div>;
                  })}
                </div>
                <div className="checkout-review__total"><span>Estimated total</span><strong>{formatCurrency(subtotal)}</strong></div>
                <div className="checkout-honesty checkout-honesty--notice">
                  <ShieldCheck aria-hidden="true" />
                  <p>Your order will be recorded securely. Payment is pending until our showroom confirms your preferred method.</p>
                </div>
              </>
            )}

            <div className="checkout-panel__actions">
              {step > 0 && <Button variant="tertiary" onClick={() => setStep((current) => current - 1)}><ArrowLeft aria-hidden="true" /> Back</Button>}
              {step < checkoutSteps.length - 1
                ? <Button onClick={next}>Continue <ArrowRight aria-hidden="true" /></Button>
                : <Button loading={submitting} onClick={() => void placeOrder()}>Place order</Button>}
            </div>
            {error && <p className="auth-feedback is-error" role="alert">{error}</p>}
          </section>

          <aside className="checkout-summary">
            <div className="checkout-summary__heading"><h2>Your bag</h2><Link to="/cart">Edit</Link></div>
            <span className="checkout-summary__count">{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
            <div className="checkout-summary__items">
              {items.map(({ product, variant, quantity }) => {
                const image = product.images?.find((item) => item.isPrimary)?.imageUrl || product.images?.[0]?.imageUrl;
                return <div key={`${product.id}-${variant?.id ?? 'base'}`} className="checkout-summary__item">
                  <span className="checkout-summary__image">{image ? <img src={image} alt="" /> : <span aria-hidden="true">—</span>}<i>{quantity}</i></span>
                  <span>{product.name}{variant ? ` · ${variant.name}` : ''}</span>
                  {getProductPricing(product, variant).amount !== undefined && <Price amount={(getProductPricing(product, variant).amount ?? 0) * quantity} />}
                </div>;
              })}
            </div>
            <div className="checkout-summary__total"><span>Subtotal</span><strong>{formatCurrency(subtotal)}</strong></div>
            <p>Shipping and any applicable taxes will be confirmed for your address.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}

import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Heart, MapPin, PackageCheck, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Button, EmptyState } from '../components/ui';
import ProductCard from '../components/ProductCard';
import { supabaseService } from '../services/SupabaseService';
import type { OrderHistoryEntry, SavedAddress, WishlistEntry } from '../types/commerce';

type AccountSection = 'orders' | 'addresses' | 'wishlist';

const accountSections: { id: AccountSection; label: string; icon: typeof PackageCheck }[] = [
  { id: 'orders', label: 'Orders', icon: PackageCheck },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
];

export default function Account() {
  const { user, profile, profileError, loading, signOut } = useAuth();
  const [section, setSection] = useState<AccountSection>('orders');
  const [error, setError] = useState('');
  const [sectionLoading, setSectionLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [orders, setOrders] = useState<OrderHistoryEntry[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    const loadSection = async () => {
      setSectionLoading(true);
      setError('');
      const result = section === 'orders'
        ? await supabaseService.getOrders(user.id)
        : section === 'addresses'
          ? await supabaseService.getAddresses(user.id)
          : await supabaseService.getWishlist(user.id);
      if (!cancelled) {
        if (!result.success) {
          setError(result.error ?? `Unable to load your ${section}.`);
        } else if (section === 'orders') {
          setOrders((result.data ?? []) as OrderHistoryEntry[]);
        } else if (section === 'addresses') {
          setAddresses((result.data ?? []) as SavedAddress[]);
        } else {
          setWishlist((result.data ?? []) as WishlistEntry[]);
        }
        setSectionLoading(false);
      }
    };
    void loadSection();
    return () => { cancelled = true; };
  }, [user?.id, section, reloadKey]);

  if (loading) {
    return <main className="commerce-page account-page"><div className="commerce-shell"><p>Loading your account…</p></div></main>;
  }
  if (!user) return <Navigate to="/auth" replace />;

  const activeSection = accountSections.find((item) => item.id === section);
  const name = profile?.name || user.user_metadata?.name || user.email || 'Your account';
  const handleSignOut = async () => {
    setError('');
    try {
      await signOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign out right now.');
    }
  };

  return (
    <main className="commerce-page account-page">
      <div className="commerce-shell">
        <nav className="commerce-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">My account</span></nav>
        <header className="account-heading">
          <div className="account-avatar"><UserRound aria-hidden="true" /></div>
          <div><p className="commerce-eyebrow">YOUR SHIVAM ACCOUNT</p><h1>Welcome, {name}</h1><p>{user.email}</p></div>
          <Button variant="secondary" size="sm" onClick={() => void handleSignOut()}>Sign out</Button>
        </header>
        {error && <p className="auth-feedback is-error" role="alert">{error}</p>}
        {profileError && <p className="auth-feedback is-error" role="status">{profileError}</p>}

        <div className="account-layout">
          <nav className="account-nav" aria-label="Account sections">
            {accountSections.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" className={section === id ? 'is-active' : ''} onClick={() => setSection(id)} aria-current={section === id ? 'page' : undefined}>
                <Icon aria-hidden="true" /> {label} <ArrowRight aria-hidden="true" />
              </button>
            ))}
          </nav>
          <section className="account-content" aria-live="polite">
            <p className="commerce-eyebrow">YOUR ACCOUNT</p>
            <h2>{activeSection?.label}</h2>
            {sectionLoading ? <p role="status">Loading your {section}…</p> : error ? (
              <div className="account-feedback">
                <p role="alert">{error}</p>
                <Button variant="secondary" size="sm" onClick={() => setReloadKey((value) => value + 1)}>Try again</Button>
              </div>
            ) : section === 'orders' && orders.length ? (
              <div className="account-order-list">
                {orders.map((order) => (
                  <article className="account-order" key={order.id}>
                    <header>
                      <div><p>ORDER {order.id.slice(0, 8).toUpperCase()}</p><time dateTime={order.createdAt}>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(order.createdAt))}</time></div>
                      <span>{order.status}</span>
                    </header>
                    <ul>{order.items.map((item) => <li key={item.id}>{item.productName}{item.variantName ? ` · ${item.variantName}` : ''} × {item.quantity}</li>)}</ul>
                    <footer><span>{order.paymentStatus === 'PENDING' ? 'Payment to be confirmed' : order.paymentStatus}</span><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(order.subtotal)}</strong></footer>
                  </article>
                ))}
              </div>
            ) : section === 'addresses' && addresses.length ? (
              <div className="account-address-list">
                {addresses.map((address) => (
                  <article key={address.id}>
                    <strong>{address.fullName}</strong>
                    <span>{address.phone}</span>
                    <p>{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ''}<br />{address.city}, {address.state} {address.postalCode}<br />{address.country}</p>
                    {address.isDefault && <span className="account-address-default">Default address</span>}
                  </article>
                ))}
              </div>
            ) : section === 'wishlist' && wishlist.filter((entry) => entry.product).length ? (
              <div className="home-product-grid">
                {wishlist.flatMap((entry) => entry.product ? [<ProductCard key={entry.productId} product={entry.product} />] : [])}
              </div>
            ) : (
              <EmptyState
                title={section === 'orders' ? 'Your story starts here' : section === 'addresses' ? 'No saved addresses yet' : 'Your wishlist is waiting'}
                description={section === 'orders'
                  ? 'Your orders will appear here once you have placed one.'
                  : section === 'addresses'
                    ? 'A delivery address is saved to your account when you place an order.'
                    : 'Save products you love and come back to them whenever you like.'}
                action={section === 'wishlist'
                  ? <Link className="home-secondary-link" to="/products">Explore products <ArrowRight aria-hidden="true" /></Link>
                  : section === 'orders'
                    ? <Link className="home-secondary-link" to="/products">Start exploring <ArrowRight aria-hidden="true" /></Link>
                    : undefined}
              />
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

import { ArrowRight, BadgeCheck, Headphones, PackageCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, EmptyState, Skeleton } from '../components/ui';
import ProductCard from '../components/ProductCard';
import { useBanners, useBrands, useCategories, useProducts } from '../hooks/useElectronicsData';

function ProductSection({
  title,
  eyebrow,
  description,
  products,
  loading,
  error,
}: {
  title: string;
  eyebrow: string;
  description: string;
  products: ReturnType<typeof useProducts>['products'];
  loading: boolean;
  error: string | null;
}) {
  return (
    <section className="home-section">
      <div className="home-shell">
        <div className="home-section__heading">
          <div>
            <p className="home-eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <Link className="home-text-link" to="/products">Shop all <ArrowRight aria-hidden="true" /></Link>
        </div>
        {error ? (
          <Card className="home-state">
            <EmptyState title="Products are taking a moment" description={error} />
          </Card>
        ) : loading ? (
          <div className="home-product-grid" aria-label="Loading products">
            {Array.from({ length: 4 }, (_, index) => (
              <Card className="home-product-skeleton" key={index}>
                <Skeleton shape="block" /><Skeleton /><Skeleton />
              </Card>
            ))}
          </div>
        ) : products.length === 0 ? (
          <Card className="home-state">
            <EmptyState
              title="A new collection is on its way"
              description="There aren't any products in this collection yet. Browse all categories to see what's available."
              action={<Link className="home-secondary-link" to="/products">Explore the shop <ArrowRight aria-hidden="true" /></Link>}
            />
          </Card>
        ) : (
          <div className="home-product-grid">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </div>
    </section>
  );
}

export default function ElectronicsHome() {
  const { products, loading: productsLoading, error: productsError } = useProducts();
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategories();
  const { brands, loading: brandsLoading, error: brandsError } = useBrands();
  const { banners, loading: bannersLoading } = useBanners();
  const activeBanner = banners[0];
  const heroImage = activeBanner?.desktopImageUrl || activeBanner?.mobileImageUrl;
  const featuredProducts = products.filter((product) => product.featured).slice(0, 4);
  const newArrivals = products.filter((product) => product.newArrival).slice(0, 4);
  const featuredCategories = (categories.filter((category) => category.featured).length
    ? categories.filter((category) => category.featured)
    : categories).slice(0, 6);
  const featuredBrands = (brands.filter((brand) => brand.featured).length
    ? brands.filter((brand) => brand.featured)
    : brands).slice(0, 8);

  return (
    <div className="commerce-page home-page">
      <section className="home-hero">
        {heroImage && <div className="home-hero__image" style={{ backgroundImage: `url("${heroImage}")` }} aria-hidden="true" />}
        <div className="home-shell home-hero__inner">
          <div className="home-hero__copy">
            <Badge tone="brand"><Sparkles aria-hidden="true" /> A more considered way to shop</Badge>
            <h1>{activeBanner?.title || <>Make room for<br /><span>better living.</span></>}</h1>
            <p>{activeBanner?.subtitle || 'Thoughtful technology, home essentials and everyday upgrades — chosen to make life feel a little easier.'}</p>
            <div className="home-hero__actions">
              <Link className="home-primary-link" to="/products">
                {activeBanner?.ctaText || 'Explore the collection'} <ArrowRight aria-hidden="true" />
              </Link>
              <Link to="/categories" className="home-secondary-link">Browse categories</Link>
            </div>
            <div className="home-hero__trust">
              <span><BadgeCheck aria-hidden="true" /> Carefully selected brands</span>
              <span><PackageCheck aria-hidden="true" /> Help when you need it</span>
            </div>
          </div>
          <div className={`home-hero__visual${heroImage ? ' has-image' : ''}`}>
            {heroImage ? (
              <img src={heroImage} alt={activeBanner?.title ?? 'Featured collection'} />
            ) : (
              <div className="home-hero__illustration" aria-hidden="true">
                <span className="home-hero__orbit home-hero__orbit--one" />
                <span className="home-hero__orbit home-hero__orbit--two" />
                <span className="home-hero__object"><Sparkles /></span>
                <span className="home-hero__mark">SHIVAM <i /> SELECT</span>
              </div>
            )}
            {activeBanner?.description && <span className="home-hero__caption">{activeBanner.description}</span>}
          </div>
        </div>
        <div className="home-hero__bottom home-shell">
          <span>{bannersLoading ? 'Discovering this season' : activeBanner?.subtitle || 'Considered essentials. Everyday inspiration.'}</span>
          <span>{productsLoading ? '—' : `${products.length} products`} <i /> {categoriesLoading ? '—' : `${categories.length} collections`}</span>
        </div>
      </section>

      <section className="home-section home-categories">
        <div className="home-shell">
          <div className="home-section__heading">
            <div>
              <p className="home-eyebrow">Explore by interest</p>
              <h2>A good place to start.</h2>
              <p>Find the right fit for every room, routine and little upgrade.</p>
            </div>
            <Link className="home-text-link" to="/categories">All categories <ArrowRight aria-hidden="true" /></Link>
          </div>
          {categoriesError ? (
            <Card className="home-state"><EmptyState title="Collections are unavailable" description={categoriesError} /></Card>
          ) : categoriesLoading ? (
            <div className="home-category-grid" aria-label="Loading categories">
              {Array.from({ length: 6 }, (_, index) => <Skeleton shape="block" key={index} />)}
            </div>
          ) : featuredCategories.length > 0 ? (
            <div className="home-category-grid">
              {featuredCategories.map((category, index) => (
                <Link className="home-category-card" to={`/categories/${category.slug}`} key={category.id}>
                  <span className="home-category-card__index">{String(index + 1).padStart(2, '0')}</span>
                  {category.imageUrl
                    ? <img src={category.imageUrl} alt="" loading="lazy" />
                    : <span className="home-category-card__placeholder"><Sparkles aria-hidden="true" /></span>}
                  <span className="home-category-card__label">{category.name}<ArrowRight aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          ) : (
            <Card className="home-state">
              <EmptyState title="New collections are coming" description="There are no categories to show just yet." action={<Link className="home-secondary-link" to="/products">Browse products <ArrowRight aria-hidden="true" /></Link>} />
            </Card>
          )}
        </div>
      </section>

      <ProductSection
        eyebrow="The edit"
        title="Worth a closer look."
        description="A few standout pieces from the current collection."
        products={featuredProducts}
        loading={productsLoading}
        error={productsError}
      />

      <section className="home-promise">
        <div className="home-shell home-promise__inner">
          <div className="home-promise__intro">
            <p className="home-eyebrow">The Shivam difference</p>
            <h2>Good choices feel<br /><span>even better.</span></h2>
            <p>Shop with a little more confidence. Our team is here to help you compare, choose and get the most from what you bring home.</p>
            <Link className="home-text-link" to="/contact">Meet the team <ArrowRight aria-hidden="true" /></Link>
          </div>
          <div className="home-promise__features">
            <div><span><BadgeCheck aria-hidden="true" /></span><div><h3>Genuine products</h3><p>Shop from trusted, recognized brands.</p></div></div>
            <div><span><Headphones aria-hidden="true" /></span><div><h3>Real human advice</h3><p>Get help finding what works for you.</p></div></div>
            <div><span><PackageCheck aria-hidden="true" /></span><div><h3>Support after your visit</h3><p>Our team is here beyond checkout.</p></div></div>
          </div>
        </div>
      </section>

      <ProductSection
        eyebrow="Just arrived"
        title="Fresh from the showroom."
        description="The latest products added to our collection."
        products={newArrivals}
        loading={productsLoading}
        error={productsError}
      />

      <section className="home-section home-brands">
        <div className="home-shell">
          <div className="home-section__heading">
            <div>
              <p className="home-eyebrow">Brands we believe in</p>
              <h2>Good names. Better made.</h2>
            </div>
            <Link className="home-text-link" to="/brands">Meet the brands <ArrowRight aria-hidden="true" /></Link>
          </div>
          {brandsError ? (
            <p className="home-inline-error" role="status">Brands are temporarily unavailable.</p>
          ) : brandsLoading ? (
            <div className="home-brand-list" aria-label="Loading brands">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} />)}</div>
          ) : featuredBrands.length > 0 ? (
            <div className="home-brand-list">
              {featuredBrands.map((brand) => (
                <Link key={brand.id} to="/brands" aria-label={`Explore ${brand.name}`}>
                  {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} loading="lazy" /> : <span>{brand.name}</span>}
                </Link>
              ))}
            </div>
          ) : (
            <p className="home-inline-empty">Our brand collection is being curated.</p>
          )}
        </div>
      </section>
    </div>
  );
}

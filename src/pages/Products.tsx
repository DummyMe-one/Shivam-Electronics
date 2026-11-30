import { useEffect, useMemo, useState } from 'react';
import { Grid2X2, List, SlidersHorizontal, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, Input, Skeleton } from '../components/ui';
import ProductCard from '../components/ProductCard';
import { useBrands, useCategories, useProducts } from '../hooks/useElectronicsData';
import type { ProductFilters } from '../types/electronics';

type SortOrder = 'featured' | 'price-asc' | 'price-desc' | 'name' | 'rating';
type ProductView = 'grid' | 'list';

const pageSize = 12;

export default function Products() {
  const [searchParams] = useSearchParams();
  const searchParam = searchParams.get('q') ?? '';
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [maxPrice, setMaxPrice] = useState(0);
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [view, setView] = useState<ProductView>('grid');
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filters = useMemo<ProductFilters>(() => ({
    categoryId: selectedCategory || undefined,
    brandId: selectedBrand || undefined,
    maxPrice: maxPrice || undefined,
    search: searchQuery.trim() || undefined,
    sortBy: sortOrder === 'price-asc'
      ? 'price_asc'
      : sortOrder === 'price-desc'
        ? 'price_desc'
        : sortOrder === 'name'
          ? 'name'
          : sortOrder === 'rating'
            ? 'rating'
            : 'featured',
    page,
    limit: pageSize,
  }), [selectedCategory, selectedBrand, maxPrice, searchQuery, sortOrder, page]);
  const { products, totalCount, loading, error } = useProducts(filters);
  const { categories, error: categoriesError } = useCategories();
  const { brands, error: brandsError } = useBrands();

  useEffect(() => setPage(1), [searchQuery, selectedCategory, selectedBrand, maxPrice, sortOrder]);
  useEffect(() => setSearchQuery(searchParam), [searchParam]);

  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const visibleProducts = products;
  const activeFilters = Boolean(searchQuery || selectedCategory || selectedBrand || maxPrice > 0);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedBrand('');
    setMaxPrice(0);
  };

  return (
    <div className="commerce-page catalog-page">
      <div className="catalog-hero">
        <div className="catalog-shell">
          <nav className="catalog-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Shop</span>
          </nav>
          <div className="catalog-hero__content">
            <div>
              <Badge tone="brand">THE SHIVAM EDIT</Badge>
              <h1>Find your next<br /><span>favorite thing.</span></h1>
              <p>Thoughtful technology and everyday essentials, selected for the way you live.</p>
            </div>
            <div className="catalog-hero__aside" aria-hidden="true">
              <span>CURATED FOR BETTER LIVING</span>
              <i /><i /><i />
            </div>
          </div>
          <div className="catalog-category-rail" aria-label="Shop categories">
            <Link className={!selectedCategory ? 'is-selected' : ''} to="/products" onClick={() => setSelectedCategory('')}>
              Everything
            </Link>
            {categories.slice(0, 7).map((category) => (
              <button
                type="button"
                key={category.id}
                className={selectedCategory === category.id ? 'is-selected' : ''}
                onClick={() => setSelectedCategory(selectedCategory === category.id ? '' : category.id)}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="catalog-shell catalog-main">
        <div className="catalog-toolbar">
          <div>
            <p className="catalog-kicker">THE COLLECTION</p>
            <h2>Shop all</h2>
            <p className="catalog-results" aria-live="polite">
              {loading ? 'Finding your next favorite' : `${totalCount} ${totalCount === 1 ? 'piece' : 'pieces'} to explore`}
            </p>
          </div>
          <div className="catalog-toolbar__controls">
            <Button
              variant="secondary"
              size="sm"
              className="catalog-filter-toggle"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal aria-hidden="true" /> Filters
              {activeFilters && <span className="catalog-filter-count" aria-label="Filters active" />}
            </Button>
            <label className="catalog-sort">
              <span>Sort by</span>
              <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)}>
                <option value="featured">Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name</option>
                <option value="rating">Top rated</option>
              </select>
            </label>
            <div className="catalog-view-toggle" role="group" aria-label="Product layout">
              <button type="button" className={view === 'grid' ? 'is-active' : ''} onClick={() => setView('grid')} aria-label="Grid view" aria-pressed={view === 'grid'}>
                <Grid2X2 aria-hidden="true" />
              </button>
              <button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')} aria-label="List view" aria-pressed={view === 'list'}>
                <List aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {(categoriesError || brandsError) && (
          <p className="catalog-data-note" role="status">
            Some filters are temporarily unavailable. Products are still shown where possible.
          </p>
        )}

        <div className="catalog-layout">
          <aside className={`catalog-filters${filtersOpen ? ' is-open' : ''}`} aria-label="Product filters">
            <div className="catalog-filters__heading">
              <h3>Refine your search</h3>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X aria-hidden="true" /></button>
            </div>
            <Input label="Search" type="search" placeholder="Product or brand" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
            <label className="catalog-filter-field">
              <span>Category</span>
              <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="catalog-filter-field">
              <span>Brand</span>
              <select value={selectedBrand} onChange={(event) => setSelectedBrand(event.target.value)}>
                <option value="">All brands</option>
                {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
            </label>
            <Input
              label="Maximum price"
              type="number"
              min="0"
              step="500"
              inputMode="numeric"
              placeholder="Any price"
              value={maxPrice || ''}
              onChange={(event) => setMaxPrice(Math.max(0, Number(event.target.value) || 0))}
            />
            {activeFilters && (
              <Button variant="tertiary" size="sm" onClick={clearFilters}>Clear all filters</Button>
            )}
            <div className="catalog-filter-note">
              <span>Need a hand deciding?</span>
              <Link to="/contact">Talk to a product expert <span aria-hidden="true">↗</span></Link>
            </div>
          </aside>

          <section className="catalog-results-area" aria-label="Products">
            {error ? (
              <Card className="catalog-state">
                <EmptyState
                  title="We couldn't load the collection"
                  description={error}
                  action={<Button variant="secondary" onClick={() => window.location.reload()}>Try again</Button>}
                />
              </Card>
            ) : loading ? (
              <div className="catalog-grid" aria-label="Loading products">
                {Array.from({ length: 8 }, (_, index) => (
                  <Card className="catalog-skeleton" key={index}>
                    <Skeleton shape="block" />
                    <Skeleton />
                    <Skeleton />
                  </Card>
                ))}
              </div>
            ) : visibleProducts.length === 0 ? (
              <Card className="catalog-state">
                <EmptyState
                  title={activeFilters ? 'No pieces match those filters' : 'The collection is on its way'}
                  description={activeFilters ? 'Try broadening your search or clearing one of the selected filters.' : 'There are no products to show right now. Please check back soon.'}
                  action={activeFilters ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button> : undefined}
                />
              </Card>
            ) : (
              <>
                <div className={`catalog-grid${view === 'list' ? ' is-list' : ''}`}>
                  {visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
                {pageCount > 1 && (
                  <nav className="catalog-pagination" aria-label="Product pages">
                    <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                    <span>Page <strong>{page}</strong> of {pageCount}</span>
                    <Button variant="secondary" size="sm" disabled={page === pageCount} onClick={() => setPage(page + 1)}>Next</Button>
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { brandsApi, categoriesApi, productsApi } from '../../services/electronicsApi';
import type { Brand, Category, PriceDisplayMode, Product, ProductAvailability, ProductStatus, ProductVariant } from '../../types/electronics';

interface ProductFields {
  name: string;
  slug: string;
  sku: string;
  brandId: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  mrp: string;
  sellingPrice: string;
  offerPrice: string;
  stockQuantity: string;
  priceDisplayMode: PriceDisplayMode;
  availability: ProductAvailability;
  status: ProductStatus;
  warranty: string;
  tags: string;
  featured: boolean;
  newArrival: boolean;
  popular: boolean;
}

interface ProductImageFields {
  imageUrl: string;
  altText: string;
  isPrimary: boolean;
}

interface ProductVariantFields {
  id?: string;
  name: string;
  sku: string;
  price: string;
  stockQuantity: string;
  options: string;
}

const emptyProduct: ProductFields = {
  name: '',
  slug: '',
  sku: '',
  brandId: '',
  categoryId: '',
  shortDescription: '',
  description: '',
  mrp: '',
  sellingPrice: '',
  offerPrice: '',
  stockQuantity: '0',
  priceDisplayMode: 'SHOW_PRICE',
  availability: 'IN_STOCK',
  status: 'DRAFT',
  warranty: '',
  tags: '',
  featured: false,
  newArrival: false,
  popular: false,
};

const inputClass = 'w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';
const labelClass = 'mb-1.5 block text-sm font-medium text-text';

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function optionalNumber(value: string) {
  return value === '' ? undefined : Number(value);
}

function parseVariantOptions(value: string): Record<string, string> {
  const entries = value.split('\n').map((line) => line.trim()).filter(Boolean);
  return Object.fromEntries(entries.map((entry) => {
    const separator = entry.indexOf('=');
    if (separator < 1 || separator === entry.length - 1) {
      throw new Error('Variant options must use one key=value pair per line.');
    }
    return [entry.slice(0, separator).trim(), entry.slice(separator + 1).trim()];
  }));
}

function variantOptionsText(options: ProductVariant['options']) {
  return Object.entries(options ?? {}).map(([key, value]) => `${key}=${value}`).join('\n');
}

export default function ProductEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [persistedProductId, setPersistedProductId] = useState<string>();
  const productId = id ?? persistedProductId;
  const editing = Boolean(productId);
  const [form, setForm] = useState<ProductFields>(emptyProduct);
  const [images, setImages] = useState<ProductImageFields[]>([]);
  const [variants, setVariants] = useState<ProductVariantFields[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      const [categoryResult, brandResult] = await Promise.all([
        categoriesApi.getAll(),
        brandsApi.getAll(),
      ]);
      if (cancelled) return;
      if (!categoryResult.success || !categoryResult.data) {
        setError(categoryResult.error ?? 'Unable to load categories.');
        setLoading(false);
        return;
      }
      if (!brandResult.success || !brandResult.data) {
        setError(brandResult.error ?? 'Unable to load brands.');
        setLoading(false);
        return;
      }
      setCategories(categoryResult.data);
      setBrands(brandResult.data);

      if (id) {
        const productResult = await productsApi.getById(id);
        if (cancelled) return;
        if (!productResult.success || !productResult.data) {
          setError(productResult.error ?? 'Unable to load this product.');
          setLoading(false);
          return;
        }
        const product = productResult.data;
        setForm({
          name: product.name,
          slug: product.slug,
          sku: product.sku ?? '',
          brandId: product.brandId ?? '',
          categoryId: product.categoryId ?? '',
          shortDescription: product.shortDescription ?? '',
          description: product.description ?? '',
          mrp: product.mrp?.toString() ?? '',
          sellingPrice: product.sellingPrice?.toString() ?? '',
          offerPrice: product.offerPrice?.toString() ?? '',
          stockQuantity: product.stockQuantity.toString(),
          priceDisplayMode: product.priceDisplayMode,
          availability: product.availability,
          status: product.status,
          warranty: product.warranty ?? '',
          tags: product.tags.join(', '),
          featured: product.featured,
          newArrival: product.newArrival,
          popular: product.popular,
        });
        setSlugEdited(true);
        setImages(product.images.map((image) => ({
          imageUrl: image.imageUrl,
          altText: image.altText ?? '',
          isPrimary: image.isPrimary,
        })));
        setVariants((product.variants ?? []).map((variant) => ({
          id: variant.id,
          name: variant.name,
          sku: variant.sku ?? '',
          price: variant.price?.toString() ?? '',
          stockQuantity: variant.stockQuantity.toString(),
          options: variantOptionsText(variant.options),
        })));
      }
      setLoading(false);
    };
    void load().catch((loadError: unknown) => {
      if (!cancelled) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load product details.');
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [id]);

  const updateField = <K extends keyof ProductFields>(field: K, value: ProductFields[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateImage = (index: number, patch: Partial<ProductImageFields>) => {
    setImages((current) => current.map((image, imageIndex) => ({
      ...image,
      ...(imageIndex === index ? patch : {}),
      ...(patch.isPrimary && imageIndex !== index ? { isPrimary: false } : {}),
    })));
  };

  const updateVariant = (index: number, patch: Partial<ProductVariantFields>) => {
    setVariants((current) => current.map((variant, variantIndex) =>
      variantIndex === index ? { ...variant, ...patch } : variant,
    ));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    let savedProductId = productId;

    try {
      const variantRows = variants.map((variant) => ({
        ...(variant.id ? { id: variant.id } : {}),
        name: variant.name.trim(),
        sku: variant.sku.trim() || undefined,
        options: parseVariantOptions(variant.options),
        price: optionalNumber(variant.price),
        stockQuantity: Number(variant.stockQuantity),
      }));
      const productData: Partial<Product> = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        sku: form.sku.trim() || undefined,
        brandId: form.brandId || undefined,
        categoryId: form.categoryId || undefined,
        shortDescription: form.shortDescription.trim() || undefined,
        description: form.description.trim() || undefined,
        mrp: optionalNumber(form.mrp),
        sellingPrice: optionalNumber(form.sellingPrice),
        offerPrice: optionalNumber(form.offerPrice),
        stockQuantity: Number(form.stockQuantity),
        priceDisplayMode: form.priceDisplayMode,
        availability: form.availability,
        status: form.status,
        warranty: form.warranty.trim() || undefined,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        featured: form.featured,
        newArrival: form.newArrival,
        popular: form.popular,
      };
      const productResult = savedProductId
        ? await productsApi.update(savedProductId, productData)
        : await productsApi.create(productData);
      if (!productResult.success || !productResult.data) {
        setError(productResult.error ?? 'Unable to save the product.');
        return;
      }
      savedProductId = productResult.data.id;
      setPersistedProductId(savedProductId);

      const imageRows = images
        .map((image) => ({ ...image, imageUrl: image.imageUrl.trim(), altText: image.altText.trim() }))
        .filter((image) => image.imageUrl);
      if (imageRows.length && !imageRows.some((image) => image.isPrimary)) imageRows[0].isPrimary = true;
      const imageResult = await productsApi.replaceImages(savedProductId, imageRows);
      if (!imageResult.success) {
        setError(`Product details were saved, but its images were not: ${imageResult.error ?? 'unknown error'}`);
        return;
      }

      const variantResult = await productsApi.replaceVariants(savedProductId, variantRows);
      if (!variantResult.success) {
        setError(`Product and images were saved, but its variants were not: ${variantResult.error ?? 'unknown error'}`);
        return;
      }

      navigate('/admin/products');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to save this product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-text-secondary" role="status">Loading product editor…</div>;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/admin/products" className="mb-6 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text">
        <ArrowLeft size={16} aria-hidden="true" /> Back to products
      </Link>
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">CATALOG MANAGEMENT</p>
        <h1 className="mt-2 text-3xl font-bold text-text">{editing ? 'Edit product' : 'Add a product'}</h1>
        <p className="mt-2 text-sm text-text-secondary">Enter your real catalog details. Draft products remain hidden from shoppers.</p>
      </header>

      {error && <div className="mb-6 rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">{error}</div>}

      <form className="space-y-6" onSubmit={(event) => void submit(event)}>
        <section className="rounded-xl border border-border bg-white p-6">
          <h2 className="mb-5 text-lg font-semibold text-text">Product details</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <label className="md:col-span-2">
              <span className={labelClass}>Product name</span>
              <input className={inputClass} required maxLength={255} value={form.name} onChange={(event) => {
                const name = event.target.value;
                updateField('name', name);
                if (!slugEdited) updateField('slug', slugify(name));
              }} />
            </label>
            <label>
              <span className={labelClass}>URL slug</span>
              <input className={inputClass} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => {
                setSlugEdited(true);
                updateField('slug', slugify(event.target.value));
              }} />
            </label>
            <label>
              <span className={labelClass}>SKU</span>
              <input className={inputClass} maxLength={100} value={form.sku} onChange={(event) => updateField('sku', event.target.value)} />
            </label>
            <label>
              <span className={labelClass}>Category</span>
              <select className={inputClass} value={form.categoryId} onChange={(event) => updateField('categoryId', event.target.value)}>
                <option value="">Choose category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Brand</span>
              <select className={inputClass} value={form.brandId} onChange={(event) => updateField('brandId', event.target.value)}>
                <option value="">Choose brand</option>
                {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
            </label>
            <label className="md:col-span-2">
              <span className={labelClass}>Short description</span>
              <textarea className={inputClass} rows={2} maxLength={500} value={form.shortDescription} onChange={(event) => updateField('shortDescription', event.target.value)} />
            </label>
            <label className="md:col-span-2">
              <span className={labelClass}>Full description</span>
              <textarea className={inputClass} rows={5} value={form.description} onChange={(event) => updateField('description', event.target.value)} />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-white p-6">
          <h2 className="mb-5 text-lg font-semibold text-text">Pricing and inventory</h2>
          <div className="grid gap-5 md:grid-cols-3">
            <label>
              <span className={labelClass}>MRP</span>
              <input className={inputClass} type="number" min="0" step="0.01" value={form.mrp} onChange={(event) => updateField('mrp', event.target.value)} />
            </label>
            <label>
              <span className={labelClass}>Selling price</span>
              <input className={inputClass} type="number" min="0" step="0.01" value={form.sellingPrice} onChange={(event) => updateField('sellingPrice', event.target.value)} />
            </label>
            <label>
              <span className={labelClass}>Offer price</span>
              <input className={inputClass} type="number" min="0" step="0.01" value={form.offerPrice} onChange={(event) => updateField('offerPrice', event.target.value)} />
            </label>
            <label>
              <span className={labelClass}>Stock quantity</span>
              <input className={inputClass} type="number" min="0" step="1" required value={form.stockQuantity} onChange={(event) => updateField('stockQuantity', event.target.value)} />
            </label>
            <label>
              <span className={labelClass}>Price display</span>
              <select className={inputClass} value={form.priceDisplayMode} onChange={(event) => updateField('priceDisplayMode', event.target.value as PriceDisplayMode)}>
                <option value="SHOW_PRICE">Show price</option>
                <option value="CONTACT_FOR_PRICE">Contact for price</option>
                <option value="CALL_US">Call us</option>
              </select>
            </label>
            <label>
              <span className={labelClass}>Availability</span>
              <select className={inputClass} value={form.availability} onChange={(event) => updateField('availability', event.target.value as ProductAvailability)}>
                <option value="IN_STOCK">In stock</option>
                <option value="OUT_OF_STOCK">Out of stock</option>
                <option value="COMING_SOON">Coming soon</option>
                <option value="ON_REQUEST">On request</option>
              </select>
            </label>
            <label>
              <span className={labelClass}>Publication status</span>
              <select className={inputClass} value={form.status} onChange={(event) => updateField('status', event.target.value as ProductStatus)}>
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>
            <label>
              <span className={labelClass}>Warranty</span>
              <input className={inputClass} value={form.warranty} onChange={(event) => updateField('warranty', event.target.value)} />
            </label>
            <label className="md:col-span-3">
              <span className={labelClass}>Tags (comma separated)</span>
              <input className={inputClass} value={form.tags} onChange={(event) => updateField('tags', event.target.value)} />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-6">
            {([
              ['featured', 'Featured'],
              ['newArrival', 'New arrival'],
              ['popular', 'Popular'],
            ] as const).map(([field, label]) => (
              <label key={field} className="inline-flex items-center gap-2 text-sm text-text">
                <input type="checkbox" checked={form[field]} onChange={(event) => updateField(field, event.target.checked)} />
                {label}
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-white p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div><h2 className="text-lg font-semibold text-text">Product images</h2><p className="mt-1 text-sm text-text-secondary">Use image URLs you are authorized to publish.</p></div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setImages((current) => [...current, { imageUrl: '', altText: '', isPrimary: current.length === 0 }])}>
              <Plus size={16} aria-hidden="true" /> Add image
            </button>
          </div>
          <div className="space-y-4">
            {images.map((image, index) => (
              <div key={index} className="grid items-end gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto]">
                <label>
                  <span className={labelClass}>Image URL</span>
                  <input className={inputClass} type="url" value={image.imageUrl} onChange={(event) => updateImage(index, { imageUrl: event.target.value })} />
                </label>
                <label>
                  <span className={labelClass}>Alt text</span>
                  <input className={inputClass} value={image.altText} onChange={(event) => updateImage(index, { altText: event.target.value })} />
                </label>
                <label className="mb-2 inline-flex items-center gap-2 text-sm text-text">
                  <input type="radio" name="primary-image" checked={image.isPrimary} onChange={() => updateImage(index, { isPrimary: true })} />
                  Primary
                </label>
                <button type="button" className="mb-1 rounded-lg p-2 text-danger hover:bg-danger/5" onClick={() => setImages((current) => current.filter((_, imageIndex) => imageIndex !== index))} aria-label={`Remove image ${index + 1}`}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
            {images.length === 0 && <p className="text-sm text-text-muted">No images added yet.</p>}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-white p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div><h2 className="text-lg font-semibold text-text">Variants</h2><p className="mt-1 text-sm text-text-secondary">Add options such as model, color, or storage. Leave empty for products without variants.</p></div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setVariants((current) => [...current, { name: '', sku: '', price: '', stockQuantity: '0', options: '' }])}>
              <Plus size={16} aria-hidden="true" /> Add variant
            </button>
          </div>
          <div className="space-y-5">
            {variants.map((variant, index) => (
              <div key={variant.id ?? index} className="grid gap-4 rounded-lg border border-border p-4 md:grid-cols-2">
                <label>
                  <span className={labelClass}>Variant name</span>
                  <input className={inputClass} required value={variant.name} onChange={(event) => updateVariant(index, { name: event.target.value })} />
                </label>
                <label>
                  <span className={labelClass}>SKU (optional)</span>
                  <input className={inputClass} value={variant.sku} onChange={(event) => updateVariant(index, { sku: event.target.value })} />
                </label>
                <label>
                  <span className={labelClass}>Variant price (optional)</span>
                  <input className={inputClass} type="number" min="0" step="0.01" value={variant.price} onChange={(event) => updateVariant(index, { price: event.target.value })} />
                </label>
                <label>
                  <span className={labelClass}>Variant stock</span>
                  <input className={inputClass} type="number" min="0" step="1" required value={variant.stockQuantity} onChange={(event) => updateVariant(index, { stockQuantity: event.target.value })} />
                </label>
                <label className="md:col-span-2">
                  <span className={labelClass}>Options (one key=value per line)</span>
                  <textarea className={inputClass} rows={2} placeholder={'Color=Black\nStorage=128GB'} value={variant.options} onChange={(event) => updateVariant(index, { options: event.target.value })} />
                </label>
                <button type="button" className="inline-flex items-center gap-2 justify-self-start text-sm text-danger hover:underline" onClick={() => setVariants((current) => current.filter((_, variantIndex) => variantIndex !== index))}>
                  <Trash2 size={15} aria-hidden="true" /> Remove variant
                </button>
              </div>
            ))}
            {variants.length === 0 && <p className="text-sm text-text-muted">No variants added.</p>}
          </div>
        </section>

        <footer className="flex flex-wrap justify-end gap-3">
          <Link to="/admin/products" className="btn btn-outline">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create product'}
          </button>
        </footer>
      </form>
    </div>
  );
}

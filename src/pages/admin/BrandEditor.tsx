import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { brandsApi } from '../../services/electronicsApi';
import type { Brand } from '../../types/electronics';

interface BrandFields {
  name: string;
  slug: string;
  logoUrl: string;
  description: string;
  website: string;
  status: Brand['status'];
  featured: boolean;
  sortOrder: string;
}

const initialFields: BrandFields = {
  name: '',
  slug: '',
  logoUrl: '',
  description: '',
  website: '',
  status: 'ACTIVE',
  featured: false,
  sortOrder: '0',
};

const inputClass = 'w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function BrandEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [fields, setFields] = useState(initialFields);
  const [slugEdited, setSlugEdited] = useState(false);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void brandsApi.getById(id).then((result) => {
      if (cancelled) return;
      if (!result.success || !result.data) {
        setError(result.error ?? 'Unable to load this brand.');
      } else {
        setFields({
          name: result.data.name,
          slug: result.data.slug,
          logoUrl: result.data.logoUrl ?? '',
          description: result.data.description ?? '',
          website: result.data.website ?? '',
          status: result.data.status,
          featured: result.data.featured,
          sortOrder: result.data.sortOrder.toString(),
        });
        setSlugEdited(true);
      }
      setLoading(false);
    }).catch((loadError: unknown) => {
      if (!cancelled) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load this brand.');
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [id]);

  const update = <K extends keyof BrandFields>(field: K, value: BrandFields[K]) => {
    setFields((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const data: Partial<Brand> = {
      name: fields.name.trim(),
      slug: fields.slug.trim(),
      logoUrl: fields.logoUrl.trim() || undefined,
      description: fields.description.trim() || undefined,
      website: fields.website.trim() || undefined,
      status: fields.status,
      featured: fields.featured,
      sortOrder: Number(fields.sortOrder),
    };
    try {
      const result = id ? await brandsApi.update(id, data) : await brandsApi.create(data);
      if (!result.success) {
        setError(result.error ?? 'Unable to save this brand.');
        return;
      }
      navigate('/admin/brands');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this brand.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-16 text-center text-text-secondary" role="status">Loading brand…</div>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/admin/brands" className="mb-6 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text">
        <ArrowLeft size={16} aria-hidden="true" /> Back to brands
      </Link>
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">CATALOG MANAGEMENT</p>
        <h1 className="mt-2 text-3xl font-bold text-text">{id ? 'Edit brand' : 'Add a brand'}</h1>
      </header>
      {error && <div className="mb-6 rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">{error}</div>}
      <form className="space-y-5 rounded-xl border border-border bg-white p-6" onSubmit={(event) => void submit(event)}>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-text">Brand name</span>
          <input className={inputClass} required maxLength={255} value={fields.name} onChange={(event) => {
            const name = event.target.value;
            update('name', name);
            if (!slugEdited) update('slug', slugify(name));
          }} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-text">URL slug</span>
          <input className={inputClass} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={fields.slug} onChange={(event) => {
            setSlugEdited(true);
            update('slug', slugify(event.target.value));
          }} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-text">Logo URL</span>
          <input className={inputClass} type="url" value={fields.logoUrl} onChange={(event) => update('logoUrl', event.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-text">Website</span>
          <input className={inputClass} type="url" value={fields.website} onChange={(event) => update('website', event.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-text">Description</span>
          <textarea className={inputClass} rows={3} value={fields.description} onChange={(event) => update('description', event.target.value)} />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text">Status</span>
            <select className={inputClass} value={fields.status} onChange={(event) => update('status', event.target.value as Brand['status'])}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text">Sort order</span>
            <input className={inputClass} type="number" step="1" value={fields.sortOrder} onChange={(event) => update('sortOrder', event.target.value)} />
          </label>
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-text">
          <input type="checkbox" checked={fields.featured} onChange={(event) => update('featured', event.target.checked)} />
          Feature this brand
        </label>
        <footer className="flex justify-end gap-3 border-t border-border pt-5">
          <Link to="/admin/brands" className="btn btn-outline">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : id ? 'Save changes' : 'Create brand'}</button>
        </footer>
      </form>
    </div>
  );
}

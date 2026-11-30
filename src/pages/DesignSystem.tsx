import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  ChevronDown,
  Command,
  Moon,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  EmptyState,
  Input,
  Price,
  ProductCard,
  QuantityStepper,
  Rating,
  Skeleton,
  Toast,
} from '../components/ui';

const brandTokens = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'];
const slateTokens = ['0', '25', '50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const statusTokens = [
  { group: 'Success', names: ['success-50', 'success-600', 'success-700'] },
  { group: 'Warning', names: ['warning-50', 'warning-700'] },
  { group: 'Danger', names: ['danger-50', 'danger-600', 'danger-700'] },
  { group: 'Information', names: ['info-50', 'info-700'] },
];

const sections = [
  { id: 'colors', label: 'Color palette' },
  { id: 'foundations', label: 'Foundations' },
  { id: 'buttons', label: 'Buttons' },
  { id: 'forms', label: 'Form controls' },
  { id: 'commerce', label: 'Commerce' },
  { id: 'feedback', label: 'Feedback & states' },
];

function SwatchRow({ title, tokens }: { title: string; tokens: string[] }) {
  return (
    <div className="ds-token-group">
      <h3>{title}</h3>
      <div className="ds-swatch-grid">
        {tokens.map((token) => (
          <div className="ds-swatch" key={token}>
            <span className="ds-swatch__color" style={{ backgroundColor: `var(--primitive-${token})` }} />
            <span className="ds-swatch__name">{token.slice(token.lastIndexOf('-') + 1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DesignSystem() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [quantity, setQuantity] = useState(1);
  const [toastOpen, setToastOpen] = useState(false);

  return (
    <div className="ds-app" data-theme={theme}>
      <header className="ds-header">
        <a className="ds-wordmark" href="/" aria-label="Shivam Electronics home">
          <span className="ds-wordmark__mark"><Command aria-hidden="true" /></span>
          <span>shivam<span className="ds-wordmark__suffix">/ studio</span></span>
        </a>
        <div className="ds-header__meta">
          <span className="ds-header__version">FOUNDATIONS <i /> V1.0</span>
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </Button>
        </div>
      </header>

      <div className="ds-layout">
        <aside className="ds-sidebar" aria-label="Design system navigation">
          <div className="ds-sidebar__caption">DESIGN SYSTEM</div>
          <nav>
            {sections.map((section, index) => (
              <a key={section.id} href={`#${section.id}`}>
                <span className="ds-sidebar__index">{String(index + 1).padStart(2, '0')}</span>
                {section.label}
              </a>
            ))}
          </nav>
          <div className="ds-sidebar__note">
            <Sparkles aria-hidden="true" />
            <p>A considered foundation for better everyday shopping.</p>
          </div>
          <a className="ds-sidebar__back" href="/">
            <ArrowDownRight aria-hidden="true" /> Back to storefront
          </a>
        </aside>

        <main className="ds-main">
          <section className="ds-intro">
            <Breadcrumb items={[{ label: 'Design system' }]} />
            <div className="ds-intro__body">
              <div>
                <p className="ds-eyebrow"><span /> SHIVAM ELECTRONICS · UI FOUNDATIONS</p>
                <h1>Thoughtful by<br /><span>design.</span></h1>
                <p className="ds-intro__description">
                  A calm, confident visual language built to make choosing well feel effortless.
                  Every detail has a purpose; every component earns its place.
                </p>
                <a className="ds-intro__link" href="#colors">
                  Explore the system <ArrowRight aria-hidden="true" />
                </a>
              </div>
              <div className="ds-intro__art" aria-hidden="true">
                <div className="ds-art__orbit ds-art__orbit--outer" />
                <div className="ds-art__orbit ds-art__orbit--inner" />
                <div className="ds-art__disc"><ShoppingBag /></div>
                <div className="ds-art__label ds-art__label--top">OBJECTS, WITH INTENTION</div>
                <div className="ds-art__label ds-art__label--bottom">DESIGNED TO LAST</div>
                <span className="ds-art__spark ds-art__spark--one">✳</span>
                <span className="ds-art__spark ds-art__spark--two">✳</span>
              </div>
            </div>
            <div className="ds-intro__footer">
              <span>01 — A living toolkit</span>
              <span>12 shared components</span>
              <span>Light & dark themes</span>
            </div>
          </section>

          <section className="ds-section" id="colors">
            <div className="ds-section__heading">
              <div><p className="ds-eyebrow">01 / COLOR</p><h2>A palette with purpose.</h2></div>
              <p>One confident blue, grounded by a considered range of neutral tones.</p>
            </div>
            <Card className="ds-section-card">
              <SwatchRow title="Brand blue" tokens={brandTokens.map((token) => `brand-${token}`)} />
              <SwatchRow title="Slate neutrals" tokens={slateTokens.map((token) => `slate-${token}`)} />
              <div className="ds-token-group">
                <h3>Status colors</h3>
                <div className="ds-status-grid">
                  {statusTokens.map(({ group, names }) => (
                    <div className="ds-status-group" key={group}>
                      <span>{group}</span>
                      <div>{names.map((name) => <i key={name} style={{ backgroundColor: `var(--primitive-${name})` }} title={name} />)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="ds-semantic-row">
                <span>Semantic application</span>
                <Badge tone="brand">New arrival</Badge>
                <Badge tone="success"><Check aria-hidden="true" /> In stock</Badge>
                <Badge tone="warning">Low stock</Badge>
                <Badge tone="danger">Sold out</Badge>
                <Badge tone="promo">Member offer</Badge>
              </div>
            </Card>
          </section>

          <section className="ds-section" id="foundations">
            <div className="ds-section__heading">
              <div><p className="ds-eyebrow">02 / FOUNDATIONS</p><h2>Space to breathe.</h2></div>
              <p>An eight-point rhythm, softened corners and clear, purposeful type.</p>
            </div>
            <div className="ds-foundation-grid">
              <Card eyebrow="SPACING" title="Consistent rhythm">
                <div className="ds-space-scale">
                  {[1, 2, 3, 4, 6, 8, 12].map((step) => (
                    <div className="ds-space-item" key={step}>
                      <span className="ds-space-bar" style={{ width: `var(--space-${step})` }} />
                      <span>space-{step}</span>
                    </div>
                  ))}
                </div>
              </Card>
              <Card eyebrow="SHAPE & DEPTH" title="Softly structured">
                <div className="ds-radius-scale">
                  {(['sm', 'md', 'lg', 'xl', '2xl', 'full'] as const).map((radius) => (
                    <div key={radius}><span className={`ds-radius-sample ds-radius-sample--${radius}`} /><span>{radius}</span></div>
                  ))}
                </div>
                <div className="ds-shadow-scale">
                  {(['xs', 'sm', 'md', 'lg'] as const).map((shadow) => (
                    <div key={shadow}><span className={`ds-shadow-sample ds-shadow-sample--${shadow}`} /><span>shadow-{shadow}</span></div>
                  ))}
                </div>
              </Card>
              <Card eyebrow="TYPE" title="Clear at every size" className="ds-type-card">
                <div className="ds-type-sample">
                  <span>Display / 48</span><strong>Good things,<br />well chosen.</strong>
                </div>
                <div className="ds-type-sample ds-type-sample--body">
                  <span>Body / 16</span><p>Considered products for the way you live. Quality you can feel, guidance you can trust.</p>
                </div>
                <div className="ds-type-sample ds-type-sample--caption">
                  <span>LABEL / 12</span><p>MADE FOR EVERYDAY LIVING</p>
                </div>
              </Card>
            </div>
          </section>

          <section className="ds-section" id="buttons">
            <div className="ds-section__heading">
              <div><p className="ds-eyebrow">03 / ACTIONS</p><h2>Clear next steps.</h2></div>
              <p>Confident calls to action, with quiet alternatives when less is more.</p>
            </div>
            <Card className="ds-section-card">
              <div className="ds-component-row">
                <div className="ds-component-label"><strong>Primary</strong><span>High-emphasis action</span></div>
                <div className="ds-component-examples">
                  <Button onClick={() => setToastOpen(true)}>Add to bag <Plus aria-hidden="true" /></Button>
                  <Button loading>Adding item</Button>
                  <Button disabled>Unavailable</Button>
                </div>
              </div>
              <div className="ds-component-row">
                <div className="ds-component-label"><strong>Secondary</strong><span>Supporting action</span></div>
                <div className="ds-component-examples">
                  <Button variant="secondary">Learn more <ArrowRight aria-hidden="true" /></Button>
                  <Button variant="tertiary">View details</Button>
                  <Button variant="danger">Remove item</Button>
                </div>
              </div>
              <div className="ds-component-row">
                <div className="ds-component-label"><strong>Sizes</strong><span>Small, standard and prominent</span></div>
                <div className="ds-component-examples ds-component-examples--align">
                  <Button size="sm">Compact</Button><Button>Standard</Button><Button size="lg">Prominent</Button>
                </div>
              </div>
            </Card>
          </section>

          <section className="ds-section" id="forms">
            <div className="ds-section__heading">
              <div><p className="ds-eyebrow">04 / INPUT</p><h2>Easy to get right.</h2></div>
              <p>Readable labels, useful guidance and a focus state that never gets lost.</p>
            </div>
            <div className="ds-forms-grid">
              <Card eyebrow="TEXT FIELD" title="Input states">
                <div className="ds-form-stack">
                  <Input label="Email address" type="email" placeholder="you@example.com" hint="We'll only use this for your order updates." />
                  <Input label="Delivery postcode" placeholder="Enter your postcode" defaultValue="400001" />
                  <Input label="Coupon code" placeholder="Enter code" error="This code has expired. Check it and try again." />
                  <Input label="Account number" placeholder="Not available" disabled />
                </div>
              </Card>
              <Card eyebrow="NAVIGATION" title="A clear sense of place">
                <Breadcrumb items={[{ label: 'Shop', href: '/products' }, { label: 'Audio', href: '/categories/audio' }, { label: 'Headphones' }]} />
                <div className="ds-search-field">
                  <Search aria-hidden="true" />
                  <span>Search products, brands and more</span>
                  <ChevronDown aria-hidden="true" />
                </div>
                <p className="ds-example-note">Breadcrumbs keep every step in reach. Search stays easy to find.</p>
              </Card>
            </div>
          </section>

          <section className="ds-section" id="commerce">
            <div className="ds-section__heading">
              <div><p className="ds-eyebrow">05 / COMMERCE</p><h2>Made for good choices.</h2></div>
              <p>Product details stay legible and honest, from price to availability.</p>
            </div>
            <div className="ds-commerce-grid">
              <Card eyebrow="PRODUCT DETAIL" title="Pricing & trust">
                <div className="ds-commerce-price">
                  <span className="ds-demo-caption">STANDARD PRICE</span><Price amount={24990} />
                  <span className="ds-demo-caption">SALE WITH SAVINGS</span><Price amount={19990} compareAt={24990} size="lg" />
                </div>
                <div className="ds-stock-list">
                  <span><i className="is-in-stock" />Available</span>
                  <span><i className="is-low-stock" />Only a few left</span>
                  <span><i className="is-out-of-stock" />Currently unavailable</span>
                </div>
                <div className="ds-commerce-rating"><Rating value={4.8} count={128} /><span>Verified customer reviews</span></div>
                <div className="ds-stepper-preview">
                  <span className="ds-demo-caption">QUANTITY</span>
                  <QuantityStepper value={quantity} onChange={setQuantity} max={5} />
                </div>
              </Card>
              <div className="ds-product-specimen">
                <div className="ds-specimen-heading"><span>PRODUCT CARD</span><span>Component preview</span></div>
                <ProductCard preview />
                <p className="ds-example-note">A component specimen only. Catalog content will come from the connected store.</p>
              </div>
            </div>
          </section>

          <section className="ds-section" id="feedback">
            <div className="ds-section__heading">
              <div><p className="ds-eyebrow">06 / FEEDBACK</p><h2>Every state, considered.</h2></div>
              <p>Helpful reassurance, honest loading and a thoughtful way back from empty.</p>
            </div>
            <div className="ds-feedback-grid">
              <Card eyebrow="EMPTY STATE" title="A useful next step">
                <EmptyState
                  title="Nothing here just yet"
                  description="When you save something for later, you’ll find it here."
                  action={<Button variant="secondary" size="sm">Explore the store <ArrowRight aria-hidden="true" /></Button>}
                />
              </Card>
              <Card eyebrow="LOADING" title="Content on its way">
                <div className="ds-loading-preview" aria-label="Loading content">
                  <Skeleton shape="block" />
                  <div><Skeleton shape="circle" /><span><Skeleton /><Skeleton /></span></div>
                  <Skeleton />
                  <Skeleton />
                </div>
              </Card>
            </div>
          </section>

          <footer className="ds-footer">
            <span>SHIVAM ELECTRONICS <i /> DESIGN SYSTEM</span>
            <a href="/">Return to storefront <ArrowRight aria-hidden="true" /></a>
          </footer>
        </main>
      </div>
      <Toast message="Added to your bag" open={toastOpen} onClose={() => setToastOpen(false)} />
    </div>
  );
}

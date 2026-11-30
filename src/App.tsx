import { lazy, Suspense, useState } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SiteSettingsProvider } from './contexts/SiteSettingsContext';
import ElectronicsLayout from './components/ElectronicsLayout';
import EnquiryModal from './components/EnquiryModal';
import { CartProvider } from './contexts/CartContext';
import { StoreThemeProvider } from './contexts/StoreThemeContext';

const ElectronicsHome = lazy(() => import('./pages/ElectronicsHome'));
const Products = lazy(() => import('./pages/Products'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Categories = lazy(() => import('./pages/Categories'));
const CategoryDetail = lazy(() => import('./pages/CategoryDetail'));
const Brands = lazy(() => import('./pages/Brands'));
const Offers = lazy(() => import('./pages/Offers'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Privacy = lazy(() => import('./pages/StaticPages').then((module) => ({ default: module.Privacy })));
const Terms = lazy(() => import('./pages/StaticPages').then((module) => ({ default: module.Terms })));
const NotFound = lazy(() => import('./pages/NotFound'));
const DesignSystem = lazy(() => import('./pages/DesignSystem'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Auth = lazy(() => import('./pages/Auth'));
const Account = lazy(() => import('./pages/Account'));
const AdminLogin = lazy(() => import('./pages/admin/Login'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const ProductsManager = lazy(() => import('./pages/admin/ProductsManager'));
const ProductEditor = lazy(() => import('./pages/admin/ProductEditor'));
const CategoriesManager = lazy(() => import('./pages/admin/CategoriesManager'));
const BrandsManager = lazy(() => import('./pages/admin/BrandsManager'));
const BrandEditor = lazy(() => import('./pages/admin/BrandEditor'));
const EnquiriesManager = lazy(() => import('./pages/admin/EnquiriesManager'));
const SetupGuide = lazy(() => import('./pages/admin/SetupGuide'));
const AppearanceStudio = lazy(() => import('./pages/admin/AppearanceStudio'));
const HomepageBuilder = lazy(() => import('./pages/admin/HomepageBuilder'));
const MediaLibrary = lazy(() => import('./pages/admin/MediaLibrary'));
const UsersManager = lazy(() => import('./pages/admin/UsersManager'));
const ActivityLog = lazy(() => import('./pages/admin/ActivityLog'));
const SiteSettingsManager = lazy(() => import('./pages/admin/SiteSettingsManager'));

export default function App() {
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [enquiryPrefill, setEnquiryPrefill] = useState<{ id: string; name: string; sku?: string } | undefined>();

  const openEnquiryModal = (product?: { id: string; name: string; sku?: string }) => {
    setEnquiryPrefill(product);
    setIsEnquiryModalOpen(true);
  };

  return (
    <StoreThemeProvider>
      <AuthProvider>
        <ThemeProvider>
          <SiteSettingsProvider>
            <CartProvider>
              <HashRouter>
                <Suspense fallback={<div className="commerce-page" role="status" aria-live="polite"><div className="commerce-shell">Loading page…</div></div>}>
                  <Routes>
                    <Route path="/design-system" element={<DesignSystem />} />
                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<Dashboard />} />
                      <Route path="dashboard" element={<Dashboard />} />
                      <Route path="products" element={<ProductsManager />} />
                      <Route path="products/new" element={<ProductEditor />} />
                      <Route path="products/:id/edit" element={<ProductEditor />} />
                      <Route path="categories" element={<CategoriesManager />} />
                      <Route path="brands" element={<BrandsManager />} />
                      <Route path="brands/new" element={<BrandEditor />} />
                      <Route path="brands/:id/edit" element={<BrandEditor />} />
                      <Route path="enquiries" element={<EnquiriesManager />} />
                      <Route path="setup" element={<SetupGuide />} />
                      <Route path="appearance" element={<AppearanceStudio />} />
                      <Route path="homepage" element={<HomepageBuilder />} />
                      <Route path="media" element={<MediaLibrary />} />
                      <Route path="users" element={<UsersManager />} />
                      <Route path="activity" element={<ActivityLog />} />
                      <Route path="settings" element={<SiteSettingsManager />} />
                    </Route>

                    <Route path="*" element={
                      <ElectronicsLayout>
                        <Routes>
                          <Route path="/" element={<ElectronicsHome />} />
                          <Route path="/auth" element={<Auth />} />
                          <Route path="/account" element={<Account />} />
                          <Route path="/products" element={<Products />} />
                          <Route path="/products/:slug" element={<ProductDetail />} />
                          <Route path="/cart" element={<Cart />} />
                          <Route path="/checkout" element={<Checkout />} />
                          <Route path="/categories" element={<Categories />} />
                          <Route path="/categories/:slug" element={<CategoryDetail />} />
                          <Route path="/brands" element={<Brands />} />
                          <Route path="/offers" element={<Offers />} />
                          <Route path="/about" element={<About />} />
                          <Route path="/contact" element={<Contact />} />
                          <Route path="/privacy" element={<Privacy />} />
                          <Route path="/terms" element={<Terms />} />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </ElectronicsLayout>
                    } />
                  </Routes>
                </Suspense>
                <EnquiryModal
                  isOpen={isEnquiryModalOpen}
                  onClose={() => setIsEnquiryModalOpen(false)}
                  prefillProduct={enquiryPrefill}
                />
              </HashRouter>
            </CartProvider>
          </SiteSettingsProvider>
        </ThemeProvider>
      </AuthProvider>
    </StoreThemeProvider>
  );
}

import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ShoppingCart, User, Phone, Mail, Moon, Sun } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../contexts/CartContext';
import CartDrawer from './CartDrawer';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { useStoreTheme } from '../contexts/StoreThemeContext';

interface LayoutProps {
  children: React.ReactNode;
}

export default function ElectronicsLayout({ children }: LayoutProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { itemCount, openDrawer } = useCart();
  const { settings } = useSiteSettings();
  const { theme, toggleTheme } = useStoreTheme();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    setIsSearchOpen(false);
    if (query) navigate(`/products?q=${encodeURIComponent(query)}`);
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'Shop' },
    { to: '/categories', label: 'Categories' },
    { to: '/brands', label: 'Brands' },
    { to: '/offers', label: 'Offers' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div className="storefront-shell min-h-screen bg-bg" data-theme={theme}>
      {/* Top Info Bar */}
      {(settings.contactPhone || settings.contactEmail) && (
      <div className="bg-brand text-white text-sm py-2.5 hidden md:block">
        <div className="container">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {settings.contactPhone && <a href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-2 hover:text-white/80 transition-colors"><Phone size={14} /><span>{settings.contactPhone}</span></a>}
              {settings.contactEmail && <a href={`mailto:${settings.contactEmail}`} className="flex items-center gap-2 hover:text-white/80 transition-colors"><Mail size={14} /><span>{settings.contactEmail}</span></a>}
            </div>
            <div className="flex items-center gap-4">
              <Link to="/contact" className="hover:text-white/80 transition-colors">
                Store Locator
              </Link>
              <span className="text-white/30">|</span>
              <Link to="/contact" className="hover:text-white/80 transition-colors">
                Support
              </Link>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Main Header */}
      <header className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled ? 'glass shadow-soft' : 'bg-white border-b border-border-soft'
      }`}>
        <div className="container">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 gradient-brand rounded-xl flex items-center justify-center shadow-brand">
                <span className="text-white font-bold text-xl lg:text-2xl">S</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg lg:text-xl font-bold text-text leading-none tracking-tight">SHIVAM</h1>
                <p className="text-xs text-text-muted font-medium tracking-wider">ELECTRONICS</p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="px-4 py-2 text-sm font-semibold text-text hover:text-brand transition-colors rounded-full hover:bg-brand-light"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2.5 hover:bg-bg-soft rounded-full transition-colors"
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              >
                {theme === 'light' ? <Moon size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}
              </button>
              {/* Search */}
              <button
                onClick={() => setIsSearchOpen(!isSearchOpen)}
                className="p-2.5 hover:bg-bg-soft rounded-full transition-colors"
                aria-label="Search"
              >
                <Search size={20} className="text-text" />
              </button>

              {/* Cart */}
              <button
                type="button"
                onClick={openDrawer}
                className="p-2.5 hover:bg-bg-soft rounded-full transition-colors relative"
                aria-label={`Open shopping bag${itemCount ? `, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : ''}`}
              >
                <ShoppingCart size={20} className="text-text" />
                {itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-accent text-white text-xs font-bold rounded-full flex items-center justify-center" aria-hidden="true">
                    {itemCount}
                  </span>
                )}
              </button>

              {/* Account */}
              <Link to="/account" className="hidden sm:flex p-2.5 hover:bg-bg-soft rounded-full transition-colors" aria-label="My account">
                <User size={20} className="text-text" />
              </Link>

              {/* CTA Button */}
              <Link
                to="/contact"
                className="hidden md:inline-flex btn btn-primary btn-sm ml-2"
              >
                <Phone size={16} />
                <span>Enquire</span>
              </Link>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2.5 hover:bg-bg-soft rounded-full transition-colors"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <AnimatePresence>
          {isSearchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-border-soft bg-white"
            >
              <div className="container py-4">
                <form className="relative max-w-2xl mx-auto" onSubmit={submitSearch}>
                  <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    placeholder="Search for products, brands, categories..."
                    className="input pl-12"
                    autoFocus
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    aria-label="Search products, brands and categories"
                  />
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white border-t border-border-soft"
            >
              <nav className="container py-6 space-y-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="block px-4 py-3 text-text hover:bg-brand-light hover:text-brand rounded-xl transition-colors font-semibold"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/account"
                  className="block px-4 py-3 text-text hover:bg-brand-light hover:text-brand rounded-xl transition-colors font-semibold"
                >
                  My account
                </Link>
                <div className="pt-4 mt-4 border-t border-border-soft space-y-2">
                  <Link
                    to="/contact"
                    className="block w-full text-center btn btn-primary"
                  >
                    <Phone size={16} />
                    Enquire Now
                  </Link>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <div className="min-h-[60vh]">{children}</div>

      {/* Footer */}
      <footer className="bg-text text-white mt-20">
        <div className="container py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 gradient-brand rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-2xl">S</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold leading-none">SHIVAM</h3>
                  <p className="text-xs text-white/60 font-medium tracking-wider">ELECTRONICS</p>
                </div>
              </div>
              <p className="text-white/70 text-sm leading-relaxed mb-6">
                Your trusted destination for electronics, furniture, and home appliances. Quality products, expert guidance, and exceptional service.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider mb-6">Quick Links</h4>
              <ul className="space-y-3">
                {navLinks.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-white/70 hover:text-white transition-colors text-sm">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Categories */}
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider mb-6">Categories</h4>
              <ul className="space-y-3">
                <li><Link to="/categories" className="text-white/70 hover:text-white transition-colors text-sm">Browse all categories</Link></li>
                <li><Link to="/products" className="text-white/70 hover:text-white transition-colors text-sm">Shop all products</Link></li>
                <li><Link to="/offers" className="text-white/70 hover:text-white transition-colors text-sm">Current offers</Link></li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider mb-6">Need a hand?</h4>
              <ul className="space-y-4 text-sm">
                {settings.contactPhone && <li className="flex items-center gap-3"><Phone size={18} className="text-brand flex-shrink-0" /><a href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`} className="text-white/70 hover:text-white transition-colors">{settings.contactPhone}</a></li>}
                {settings.contactEmail && <li className="flex items-center gap-3"><Mail size={18} className="text-brand flex-shrink-0" /><a href={`mailto:${settings.contactEmail}`} className="text-white/70 hover:text-white transition-colors">{settings.contactEmail}</a></li>}
                {!settings.contactPhone && !settings.contactEmail && <li className="text-white/70">Our team is happy to help you choose.</li>}
              </ul>
              <div className="mt-6">
                <Link
                  to="/contact"
                  className="inline-flex btn btn-primary btn-sm"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom */}
          <div className="mt-12 pt-8 border-t border-white/10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-white/60 text-sm">
                © {new Date().getFullYear()} Shivam Electronics. All rights reserved.
              </p>
              <div className="flex items-center gap-6 text-sm">
                <Link to="/privacy" className="text-white/60 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
                <Link to="/terms" className="text-white/60 hover:text-white transition-colors">
                  Terms & Conditions
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
      <CartDrawer />
    </div>
  );
}

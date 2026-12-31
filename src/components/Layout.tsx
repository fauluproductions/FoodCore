import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ChevronDown, Menu, ShoppingBag, X } from 'lucide-react';
import { useFoodCore } from '../context/FoodCoreContext';
import { BRANCH_LOCATIONS } from '../data/seed';

export function Layout() {
  const { settings, cartCount, user, isAdmin, toast, dismissToast } = useFoodCore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [openMenu, setOpenMenu] = useState<'about' | 'catering' | null>(null);

  const primaryBranch = BRANCH_LOCATIONS[0];
  const whatsappUrl = `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 pb-0.5 ${
      isActive
        ? 'border-[var(--fc-accent)] text-[var(--fc-ink)]'
        : 'border-transparent fc-muted hover:text-[var(--fc-ink)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      {settings.announcementEnabled && !promoDismissed && (
        <div className="no-print bg-[#181818] text-[#FFF8ED] text-xs px-4 py-2 flex items-center justify-center gap-3">
          <Link to={settings.announcementLink || '/menu/special-offers'} className="hover:underline truncate">
            {settings.announcementText}
          </Link>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-[#FFF8ED]/70 hover:text-[#FFF8ED] shrink-0 p-0.5"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Clean 3-Zone Top Bar */}
      <header className="no-print sticky top-0 z-40 border-b fc-border bg-[var(--fc-bg)]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-semibold tracking-tight whitespace-nowrap shrink-0"
          >
            {settings.restaurantName}
          </Link>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/menu" className={navLinkClass}>
              Menu
            </NavLink>

            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('about')}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                type="button"
                aria-expanded={openMenu === 'about'}
                onClick={() => setOpenMenu((m) => (m === 'about' ? null : 'about'))}
                className="flex items-center gap-1 text-sm font-medium fc-muted hover:text-[var(--fc-ink)] whitespace-nowrap shrink-0 py-1"
              >
                About
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openMenu === 'about' && (
                <div className="absolute left-0 top-full pt-2 w-52 z-50">
                  <div className="fc-card p-2 shadow-lg">
                    <Link to="/about" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                      Overview
                    </Link>
                    <Link to="/about/our-story" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                      Our Story
                    </Link>
                    <Link to="/about/our-chefs" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                      Our Chefs
                    </Link>
                    <Link to="/about/our-ingredients" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                      Our Ingredients
                    </Link>
                    <Link to="/gallery" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                      Gallery
                    </Link>
                    <Link to="/blog" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                      Journal &amp; Blog
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {settings.modules.reservations && (
              <NavLink to="/reservations" className={navLinkClass}>
                Reservations
              </NavLink>
            )}

            {settings.modules.catering && (
              <div
                className="relative"
                onMouseEnter={() => setOpenMenu('catering')}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  aria-expanded={openMenu === 'catering'}
                  onClick={() => setOpenMenu((m) => (m === 'catering' ? null : 'catering'))}
                  className="flex items-center gap-1 text-sm font-medium fc-muted hover:text-[var(--fc-ink)] whitespace-nowrap shrink-0 py-1"
                >
                  Catering
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                {openMenu === 'catering' && (
                  <div className="absolute left-0 top-full pt-2 w-56 z-50">
                    <div className="fc-card p-2 shadow-lg">
                      <Link to="/catering" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                        Catering Overview
                      </Link>
                      <Link to="/catering/weddings" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                        Weddings
                      </Link>
                      <Link to="/catering/corporate-events" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                        Corporate Events
                      </Link>
                      <Link to="/catering/private-events" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm hover:bg-[var(--fc-surface-alt)] rounded-md">
                        Private Events
                      </Link>
                      <Link to="/catering/request-quote" onClick={() => setOpenMenu(null)} className="block px-3 py-2 text-sm font-medium text-[var(--fc-accent)] hover:bg-[var(--fc-surface-alt)] rounded-md">
                        Request a Quote
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Zone 3: Order Online CTA + Cart + Mobile menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/cart"
              aria-label={`Shopping cart with ${cartCount} items`}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md hover:bg-[var(--fc-surface-alt)] transition-colors"
            >
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  data-testid="cart-badge"
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 text-[11px] font-semibold tabular-nums flex items-center justify-center rounded-full bg-[var(--fc-accent)] text-[var(--fc-accent-ink)]"
                >
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              to="/order-online"
              className="hidden sm:inline-flex fc-btn-primary px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0"
            >
              Order Online
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md hover:bg-[var(--fc-surface-alt)]"
            >
              {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t fc-border bg-[var(--fc-bg)] px-5 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                ['Home', '/'],
                ['Menu', '/menu'],
                ['Order Online', '/order-online'],
                ['Reservations', '/reservations'],
                ['Catering', '/catering'],
                ['About Us', '/about'],
                ['Track Order', '/track-order'],
                ['Events', '/events'],
                ['Blog', '/blog'],
                ['Locations', '/locations'],
                ['Contact', '/contact'],
                ['Account', user ? '/account' : '/login'],
              ].map(([label, to]) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 rounded-md hover:bg-[var(--fc-surface-alt)] font-medium"
                >
                  {label}
                </Link>
              ))}
            </div>
            <div className="pt-2 border-t fc-border flex items-center gap-3">
              <Link
                to="/order-online"
                onClick={() => setMobileOpen(false)}
                className="fc-btn-primary flex-1 text-center py-2.5 text-sm font-medium"
              >
                Order Online
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="fc-btn-secondary px-4 py-2.5 text-sm font-medium"
              >
                Admin
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 max-w-sm fc-card shadow-xl px-4 py-3 flex items-center justify-between gap-4 text-sm"
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Close notification"
            className="fc-muted hover:text-[var(--fc-ink)] shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Footer */}
      <footer className="no-print border-t fc-border bg-[#181818] text-[#F5F0E6]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <p className="font-display text-xl font-semibold text-white mb-3">{settings.restaurantName}</p>
            <p className="text-sm text-[#D6D0C4] leading-relaxed mb-4">{settings.tagline}</p>
            <p className="text-xs text-[#A8A298] leading-relaxed">
              Fictional demonstration restaurant powered by FoodCore, developed by Olivier De Pro Digital Marketing Agency.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-3">Explore</h2>
            <ul className="space-y-2 text-sm text-[#D6D0C4]">
              <li><Link to="/menu" className="hover:text-white">Digital Menu</Link></li>
              <li><Link to="/order-online" className="hover:text-white">Order Online</Link></li>
              <li><Link to="/track-order" className="hover:text-white">Track Order</Link></li>
              <li><Link to="/reservations" className="hover:text-white">Table Reservations</Link></li>
              <li><Link to="/private-dining" className="hover:text-white">Private Dining</Link></li>
              <li><Link to="/catering" className="hover:text-white">Catering Services</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-3">Company &amp; Policies</h2>
            <ul className="space-y-2 text-sm text-[#D6D0C4]">
              <li><Link to="/about/our-story" className="hover:text-white">Our Story</Link></li>
              <li><Link to="/events" className="hover:text-white">Events</Link></li>
              <li><Link to="/blog" className="hover:text-white">Journal &amp; Blog</Link></li>
              <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
              <li><Link to="/careers" className="hover:text-white">Careers</Link></li>
              <li><Link to="/delivery-policy" className="hover:text-white">Delivery &amp; Refund Policies</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms of Service</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-3">Visit &amp; Hours</h2>
            <p className="text-sm text-[#D6D0C4] mb-1">{primaryBranch.address}</p>
            <p className="text-sm text-[#D6D0C4] mb-1">{primaryBranch.hoursWeekday}</p>
            <p className="text-sm text-[#D6D0C4] mb-4">{primaryBranch.hoursWeekend}</p>
            <div className="space-y-1 text-sm text-[#D6D0C4] mb-4">
              <p>Tel: {settings.phone}</p>
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className="hover:text-white underline underline-offset-4">
                WhatsApp Enquiry
              </a>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#D4A373]">
              <Link to={user ? '/account' : '/login'} className="hover:underline">
                {user ? 'My Account' : 'Customer Sign In'}
              </Link>
              <Link to="/admin" className="hover:underline">
                {isAdmin ? 'Admin Dashboard' : 'Staff Portal'}
              </Link>
              <Link to="/locations" className="hover:underline">
                Locations
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#A8A298]">
            <span>&copy; {new Date().getFullYear()} {settings.restaurantName} (Demo). FoodCore Platform.</span>
            <span>Developed by Olivier De Pro Digital Marketing Agency</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { FoodCoreProvider } from './context/FoodCoreContext';
import { HomePage } from './pages/HomePage';
import { AboutOverviewPage, OurChefsPage, OurIngredientsPage, OurStoryPage } from './pages/AboutPages';
import { MenuPage } from './pages/MenuPage';
import { DishDetailPage } from './pages/DishDetailPage';
import { CartPage, CheckoutPage, OrderConfirmationPage, OrderOnlinePage, TrackOrderPage } from './pages/OrderPages';
import { ManageReservationsPage, PrivateDiningPage, ReservationsPage } from './pages/ReservationPages';
import { CateringOverviewPage, CateringRequestQuotePage } from './pages/CateringPages';
import { AccountPage, AuthPage } from './pages/AccountPages';
import {
  BlogDetailPage,
  BlogPage,
  CareersPage,
  ContactPage,
  EventDetailPage,
  EventsPage,
  FaqPage,
  GalleryPage,
  LocationsPage,
  PolicyPage,
  TestimonialsPage,
} from './pages/CompanyPages';
import { AdminPage } from './pages/AdminPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <ErrorBoundary>
      <FoodCoreProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />

              <Route path="/about" element={<AboutOverviewPage />} />
              <Route path="/about/our-story" element={<OurStoryPage />} />
              <Route path="/about/our-chefs" element={<OurChefsPage />} />
              <Route path="/about/our-ingredients" element={<OurIngredientsPage />} />

              <Route path="/menu" element={<MenuPage />} />
              <Route path="/menu/:category" element={<MenuPage />} />
              <Route path="/dishes/:slug" element={<DishDetailPage />} />

              <Route path="/order-online" element={<OrderOnlinePage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />

              <Route path="/reservations" element={<ReservationsPage />} />
              <Route path="/reservations/manage" element={<ManageReservationsPage />} />
              <Route path="/private-dining" element={<PrivateDiningPage />} />

              <Route path="/catering" element={<CateringOverviewPage variant="overview" />} />
              <Route path="/catering/weddings" element={<CateringOverviewPage variant="weddings" />} />
              <Route path="/catering/corporate-events" element={<CateringOverviewPage variant="corporate" />} />
              <Route path="/catering/private-events" element={<CateringOverviewPage variant="private" />} />
              <Route path="/catering/request-quote" element={<CateringRequestQuotePage />} />

              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />
              <Route path="/account" element={<AccountPage section="overview" />} />
              <Route path="/account/orders" element={<AccountPage section="orders" />} />
              <Route path="/account/reservations" element={<AccountPage section="reservations" />} />
              <Route path="/account/favourites" element={<AccountPage section="favourites" />} />

              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:slug" element={<EventDetailPage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/testimonials" element={<TestimonialsPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/careers" element={<CareersPage />} />

              <Route path="/contact" element={<ContactPage />} />
              <Route path="/locations" element={<LocationsPage />} />
              <Route path="/delivery-policy" element={<PolicyPage policyKey="delivery-policy" />} />
              <Route path="/cancellation-policy" element={<PolicyPage policyKey="cancellation-policy" />} />
              <Route path="/refund-policy" element={<PolicyPage policyKey="refund-policy" />} />
              <Route path="/privacy-policy" element={<PolicyPage policyKey="privacy-policy" />} />
              <Route path="/terms" element={<PolicyPage policyKey="terms" />} />

              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </FoodCoreProvider>
    </ErrorBoundary>
  );
}

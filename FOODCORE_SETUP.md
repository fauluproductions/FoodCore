# FoodCore Setup & Client Duplication Guide

Developed by **Olivier De Pro Digital Marketing Agency**.  
Demonstration storefront: **Harvest Kitchen & Grill** (all menu items, prices, branches, chefs, events, and suppliers are fictional demo records).

## Architecture Overview
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router v7, Lucide icons, Recharts, `qrcode.react`.
- **Backend (`server.ts`)**: Express server handling authoritative order total calculations (`/api/orders/calculate`), reservation seat availability checks (`/api/reservations/check`), payment gateway guards (`/api/payments/*`), dynamic `/sitemap.xml`, and `/robots.txt`.
- **Database (Active Runtime)**: Firebase Firestore + Google Authentication (provisioned in this AI Studio environment after Cloud SQL quota limit was reached).
- **Reusable Supabase Export**: `supabase/migrations/001_foodcore_schema.sql` provides equivalent PostgreSQL DDL and row-level security policies when duplicating FoodCore for an independent client on Supabase + Cloudflare Pages.

## Environment Variables
Copy `.env.example` to `.env` on your host server (never commit secrets or expose private keys with `VITE_`):
- `APP_URL`: Canonical deployment URL for SEO sitemap & robots.txt.
- `RESTAURANT_TAX_RATE` / `RESTAURANT_SERVICE_CHARGE_RATE`: Server-side tax and dine-in service rates.
- `MPESA_*`, `PESAPAL_*`, `FLUTTERWAVE_*`, `STRIPE_*`: Live payment providers remain **disabled** until genuine merchant credentials and webhook secrets are configured and tested.

## Client Onboarding Checklist
1. Fork repository and create an independent database & deployment project.
2. Update branding, restaurant name, currency, design style (`casual-grill`, `fine-dining`, `cafe-bakery`, `fast-food`), hours, contact info, WhatsApp number, and enabled modules from `/admin`.
3. Replace fictional demonstration menu items and verify allergen handling notes before publishing.
4. Enable and test genuine merchant payment credentials before disabling demo payment mode.
5. Review and harden `firestore.rules` (or Supabase RLS policies) before going live with real customer data.

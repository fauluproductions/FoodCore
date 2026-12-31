import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { z } from 'zod';
import {
  BRANCH_LOCATIONS,
  DELIVERY_ZONES,
  MENU_CATEGORIES,
  PROMO_CODES,
  SEED_MENU_ITEMS,
  BLOG_POSTS,
  EVENTS,
} from './src/data/seed.ts';
import { calculateOrderTotals, checkReservationAvailability } from './src/lib/commerce.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const APP_URL = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '256kb' }));

// Lightweight security headers (avoid X-Frame-Options so AI Studio preview iframe works)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Simple in-memory rate limiter for public write/calc endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'anon'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    if (bucket.count >= maxPerMinute) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

function getPaymentProviderStatus() {
  const mpesaReady = Boolean(
    process.env.MPESA_CONSUMER_KEY &&
      process.env.MPESA_CONSUMER_SECRET &&
      process.env.MPESA_SHORTCODE &&
      process.env.MPESA_PASSKEY,
  );
  const pesapalReady = Boolean(process.env.PESAPAL_CONSUMER_KEY && process.env.PESAPAL_CONSUMER_SECRET);
  const flutterwaveReady = Boolean(
    process.env.FLUTTERWAVE_SECRET_KEY && process.env.FLUTTERWAVE_WEBHOOK_HASH,
  );
  const cardReady = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

  return {
    cash_on_delivery: { enabled: true, configured: true, mode: 'offline_verified' },
    pay_at_restaurant: { enabled: true, configured: true, mode: 'offline_verified' },
    mpesa_stk: { enabled: mpesaReady, configured: mpesaReady, mode: mpesaReady ? 'live' : 'disabled_unconfigured' },
    mpesa_till: { enabled: mpesaReady, configured: mpesaReady, mode: mpesaReady ? 'live' : 'disabled_unconfigured' },
    pesapal: { enabled: pesapalReady, configured: pesapalReady, mode: pesapalReady ? 'live' : 'disabled_unconfigured' },
    flutterwave: { enabled: flutterwaveReady, configured: flutterwaveReady, mode: flutterwaveReady ? 'live' : 'disabled_unconfigured' },
    card: { enabled: cardReady, configured: cardReady, mode: cardReady ? 'live' : 'disabled_unconfigured' },
  };
}

// Validation schemas
const OrderCalcSchema = z.object({
  orderType: z.enum(['dine_in', 'takeaway', 'delivery', 'scheduled', 'pos_walkin']),
  deliveryZoneId: z.string().max(80).optional().nullable(),
  promoCode: z.string().max(40).optional().default(''),
  lines: z
    .array(
      z.object({
        menuItemId: z.string().min(1).max(128),
        quantity: z.number().int().min(1).max(50),
        addOnIds: z.array(z.string().max(80)).max(20).optional(),
        optionChoiceIds: z.record(z.string(), z.string()).optional(),
      }),
    )
    .min(1)
    .max(40),
  soldOutIds: z.array(z.string().max(128)).max(200).optional(),
});

const ReservationCheckSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  guests: z.number().int().min(1).max(60),
  branchId: z.string().max(80).optional(),
  existingBookings: z
    .array(
      z.object({
        date: z.string(),
        time: z.string(),
        guests: z.number(),
        status: z.enum(['pending', 'confirmed', 'seated', 'completed', 'cancelled']),
      }),
    )
    .max(200)
    .optional(),
});

const PaymentInitiateSchema = z.object({
  orderNumber: z.string().min(3).max(40),
  paymentMethod: z.enum([
    'cash_on_delivery',
    'pay_at_restaurant',
    'mpesa_stk',
    'mpesa_till',
    'pesapal',
    'flutterwave',
    'card',
  ]),
  amount: z.number().positive().max(10_000_000),
});

// --- API Routes ---
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'FoodCore', timestamp: new Date().toISOString() });
});

app.get('/api/payments/config', (_req: Request, res: Response) => {
  res.json({
    providers: getPaymentProviderStatus(),
    notice:
      'Live digital payment gateways remain disabled until merchant credentials and verified webhook secrets are configured in server environment variables.',
  });
});

app.post('/api/orders/calculate', rateLimit(60), (req: Request, res: Response) => {
  const parsed = OrderCalcSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      valid: false,
      errors: parsed.error.issues.map((i) => `${i.path.join('.') || 'order'}: ${i.message}`),
    });
    return;
  }

  const { orderType, deliveryZoneId, promoCode, lines, soldOutIds } = parsed.data;
  const soldOutSet = new Set(soldOutIds ?? []);
  const catalog = SEED_MENU_ITEMS.map((item) => ({
    ...item,
    soldOut: item.soldOut || soldOutSet.has(item.id),
  }));

  const deliveryZone = deliveryZoneId
    ? DELIVERY_ZONES.find((z) => z.id === deliveryZoneId) ?? null
    : null;

  const taxRate = Number(process.env.RESTAURANT_TAX_RATE ?? '0.16');
  const serviceChargeRate = Number(process.env.RESTAURANT_SERVICE_CHARGE_RATE ?? '0.05');

  const result = calculateOrderTotals({
    lines,
    catalog,
    orderType,
    taxRate: Number.isFinite(taxRate) ? taxRate : 0.16,
    serviceChargeRate: Number.isFinite(serviceChargeRate) ? serviceChargeRate : 0.05,
    deliveryZone,
    promoCode,
    promoCodes: PROMO_CODES,
  });

  if (!result.valid) {
    res.status(422).json(result);
    return;
  }

  res.json({
    ...result,
    verifiedAt: new Date().toISOString(),
    serverVerified: true,
  });
});

app.post('/api/reservations/check', rateLimit(40), (req: Request, res: Response) => {
  const parsed = ReservationCheckSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ available: false, reason: 'Invalid reservation request details.' });
    return;
  }

  const { date, time, guests, branchId, existingBookings } = parsed.data;
  const branch = BRANCH_LOCATIONS.find((b) => b.id === branchId) ?? BRANCH_LOCATIONS[0];
  const check = checkReservationAvailability({
    existing: existingBookings ?? [],
    date,
    time,
    guests,
    maxCapacityPerSlot: branch.seatingCapacity,
  });

  res.json({
    ...check,
    branchName: branch.name,
    capacity: branch.seatingCapacity,
  });
});

app.post('/api/payments/initiate', rateLimit(20), (req: Request, res: Response) => {
  const parsed = PaymentInitiateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment initiation request.' });
    return;
  }

  const { paymentMethod, orderNumber } = parsed.data;
  const providers = getPaymentProviderStatus();
  const provider = providers[paymentMethod];

  if (paymentMethod === 'cash_on_delivery' || paymentMethod === 'pay_at_restaurant') {
    res.json({
      accepted: true,
      orderNumber,
      paymentMethod,
      paymentStatus: 'pending_payment',
      message:
        paymentMethod === 'cash_on_delivery'
          ? 'Order registered for Cash on Delivery. Payment will be collected and verified upon delivery.'
          : 'Order registered for Pay at Restaurant. Payment will be settled and verified at the counter.',
    });
    return;
  }

  if (!provider || !provider.enabled) {
    res.status(503).json({
      accepted: false,
      error: `Live ${paymentMethod.replace(/_/g, ' ').toUpperCase()} processing is disabled until genuine merchant credentials and webhook verification are configured on the server.`,
    });
    return;
  }

  res.status(501).json({
    accepted: false,
    error: 'Merchant callback handler must be connected to your live provider SDK endpoint before accepting charges.',
  });
});

app.post('/api/payments/webhook/:provider', (req: Request, res: Response) => {
  const provider = String(req.params.provider || '').toLowerCase();
  const allowed = new Set(['mpesa', 'pesapal', 'flutterwave', 'stripe']);
  if (!allowed.has(provider)) {
    res.status(404).json({ error: 'Unknown payment provider.' });
    return;
  }
  const secretConfigured =
    (provider === 'mpesa' && Boolean(process.env.MPESA_CALLBACK_SECRET)) ||
    (provider === 'flutterwave' && Boolean(process.env.FLUTTERWAVE_WEBHOOK_HASH)) ||
    (provider === 'stripe' && Boolean(process.env.STRIPE_WEBHOOK_SECRET)) ||
    (provider === 'pesapal' && Boolean(process.env.PESAPAL_CONSUMER_SECRET));

  if (!secretConfigured) {
    res.status(503).json({ error: 'Webhook rejected: provider signature secret is not configured.' });
    return;
  }

  res.status(401).json({ error: 'Webhook signature verification required.' });
});

app.get('/api/catering/rules', (_req: Request, res: Response) => {
  res.json({
    autoQuoteAllowed: false,
    disclaimer:
      'All catering enquiries are reviewed manually. Binding price quotations are issued only after restaurant management approves menu scope, staffing, and equipment.',
  });
});

// --- Dynamic SEO Endpoints ---
app.get('/robots.txt', (_req: Request, res: Response) => {
  res
    .type('text/plain')
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nSitemap: ${APP_URL}/sitemap.xml\n`,
    );
});

app.get('/sitemap.xml', (_req: Request, res: Response) => {
  const staticRoutes = [
    '/',
    '/about',
    '/about/our-story',
    '/about/our-chefs',
    '/about/our-ingredients',
    '/menu',
    '/order-online',
    '/reservations',
    '/private-dining',
    '/catering',
    '/catering/weddings',
    '/catering/corporate-events',
    '/catering/private-events',
    '/catering/request-quote',
    '/gallery',
    '/events',
    '/blog',
    '/testimonials',
    '/faq',
    '/careers',
    '/contact',
    '/locations',
    '/delivery-policy',
    '/cancellation-policy',
    '/refund-policy',
    '/privacy-policy',
    '/terms',
  ];

  const dynamicRoutes = [
    ...MENU_CATEGORIES.map((c) => `/menu/${c.slug}`),
    ...SEED_MENU_ITEMS.map((d) => `/dishes/${d.slug}`),
    ...EVENTS.map((e) => `/events/${e.slug}`),
    ...BLOG_POSTS.map((p) => `/blog/${p.slug}`),
  ];

  const allUrls = [...staticRoutes, ...dynamicRoutes];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
    .map(
      (route) =>
        `  <url>\n    <loc>${APP_URL}${route}</loc>\n    <changefreq>${route === '/' || route === '/menu' ? 'daily' : 'weekly'}</changefreq>\n  </url>`,
    )
    .join('\n')}\n</urlset>`;

  res.type('application/xml').send(xml);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FoodCore server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FoodCore server:', err);
  process.exit(1);
});

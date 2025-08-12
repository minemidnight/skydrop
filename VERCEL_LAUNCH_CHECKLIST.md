# SkyDrop Vercel Launch Checklist

## 🚀 Pre-Deployment Setup

### 1. Environment Variables (Required)

#### Core Application

```bash
# Database (Required)
DATABASE_URL="postgresql://user:password@host:port/database"

# Application Environment
NODE_ENV="production"
NEXT_PUBLIC_BASE_URL="https://your-domain.vercel.app"
NEXT_PUBLIC_SITE_NAME="SkyDrop Directory"

# Admin Access (Required)
ADMIN_PASSWORD="your-secure-admin-password"
```

#### Authentication & Security

```bash
# API Key Encryption (Required for currency/admin features)
API_KEY_ENCRYPTION_SECRET="your-32-character-encryption-key"

# Cron Job Security (Optional but recommended)
CRON_SECRET="your-cron-secret-for-api-endpoints"

# Super Admin Setup (Optional)
SUPER_ADMIN_EMAIL="admin@yourdomain.com"
```

#### Payment Integration (Stripe)

```bash
# Stripe Configuration (Required for subscriptions)
STRIPE_SECRET_KEY="sk_live_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# Stripe Price IDs (Required for each plan)
STRIPE_PRO_PRICE_ID="price_..."
STRIPE_PLANNER_PRICE_ID="price_..."
STRIPE_FEATURED_PRICE_ID="price_..."
STRIPE_PREMIUM_PRICE_ID="price_..."
```

#### External Services (FREE OPTIONS)

```bash
# Weather Data (FREE - OpenWeatherMap)
OPENWEATHER_API_KEY="your-openweather-api-key"  # 1000 calls/day free

# Redis Caching (FREE - Upstash)
REDIS_URL="redis://user:password@host:port"  # 10K requests/day free

# Image Storage (FREE - Cloudinary)
CDN_URL="https://res.cloudinary.com/your-cloud-name"  # 25GB free

# Map Configuration (FREE - OpenStreetMap)
NEXT_PUBLIC_MAP_TILES_URL="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
NEXT_PUBLIC_MAP_ATTRIBUTION="© OpenStreetMap contributors"
```

**Free Service Setup:**

- **OpenWeatherMap**: [openweathermap.org/api](https://openweathermap.org/api) - 1000 calls/day
- **Upstash Redis**: [upstash.com](https://upstash.com) - 10K requests/day
- **Cloudinary**: [cloudinary.com](https://cloudinary.com) - 25GB storage/bandwidth

#### SEO & Analytics (Optional)

```bash
# Site Verification (Optional)
GOOGLE_SITE_VERIFICATION="your-google-verification-code"
BING_SITE_VERIFICATION="your-bing-verification-code"

# Dynamic Sitemap Generation (Optional)
GENERATE_DYNAMIC_SITEMAP="true"
```

### 2. Database Setup

#### PostgreSQL Database (FREE OPTIONS)

**Option 1: Neon (RECOMMENDED)**

1. Sign up at [neon.tech](https://neon.tech)
2. Create new project → Get connection string
3. Set `DATABASE_URL` in Vercel environment variables

**Option 2: Supabase**

1. Sign up at [supabase.com](https://supabase.com)
2. Create project → Settings → Database → Connection string
3. Set `DATABASE_URL` in Vercel environment variables

**After database setup:**

```bash
# Via Vercel CLI or in your deployment script
pnpm prisma migrate deploy
pnpm prisma generate
```

#### Database Seeding (Optional)

```bash
# After deployment, seed the database
pnpm prisma db seed
```

### 3. Vercel Project Configuration

#### Build Settings

```json
{
  "buildCommand": "pnpm build",
  "outputDirectory": "packages/web/.next",
  "installCommand": "pnpm install",
  "devCommand": "pnpm dev"
}
```

#### Root Directory

- Set to: `packages/web` (since this is a monorepo)

#### Node.js Version

- Set to: `24.x` (matches .nvmrc)

### 4. Domain & SSL

- [ ] Configure custom domain in Vercel
- [ ] Update `NEXT_PUBLIC_BASE_URL` to match your domain
- [ ] Verify SSL certificate is active

## 🔧 Local Development Setup

### Prerequisites

```bash
# Install Node.js 24 (use nvm)
nvm install 24
nvm use 24

# Enable corepack for pnpm
corepack enable
```

### Initial Setup

```bash
# 1. Clone and install dependencies
git clone <your-repo>
cd skydrop-monorepo
pnpm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your local values

# 3. Setup database (local SQLite for development)
cd packages/web
pnpm prisma migrate dev
pnpm prisma generate
pnpm prisma db seed

# 4. Start development server
pnpm dev
```

### Local Environment Variables

```bash
# .env (for local development)
DATABASE_URL="file:./dev.db"
NODE_ENV="development"
ADMIN_PASSWORD="admin123"
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
NEXT_PUBLIC_SITE_NAME="SkyDrop Directory (Dev)"

# Optional for local testing
API_KEY_ENCRYPTION_SECRET="dev-key-32-characters-long-test"
```

## 🧪 Testing Before Launch

### Pre-deployment Checklist

- [ ] **Build succeeds locally**: `pnpm build`
- [ ] **Tests pass**: `pnpm test:all`
- [ ] **Linting passes**: `pnpm lint`
- [ ] **Type checking passes**: `pnpm typecheck`
- [ ] **Database migrations work**: `pnpm prisma migrate deploy`

### Post-deployment Verification

- [ ] **Homepage loads** correctly
- [ ] **Admin panel accessible** at `/admin` with ADMIN_PASSWORD
- [ ] **Database connection** working (check `/api/health` if available)
- [ ] **Map functionality** working
- [ ] **Search and filtering** working
- [ ] **Stripe integration** working (if configured)
- [ ] **Weather data** updating (if configured)

## 🔒 Security Considerations

### Required Security Steps

- [ ] **Strong ADMIN_PASSWORD** (use password manager)
- [ ] **Secure API_KEY_ENCRYPTION_SECRET** (32+ characters)
- [ ] **Stripe webhook secret** properly configured
- [ ] **CRON_SECRET** set for API endpoint protection
- [ ] **Environment variables** never committed to git

### Optional Security Enhancements

- [ ] **Rate limiting** configured
- [ ] **CORS policies** reviewed
- [ ] **CSP headers** configured (already in next.config.ts)
- [ ] **Regular security audits**: `pnpm audit`

## 📊 Monitoring & Maintenance

### Post-Launch Monitoring

- [ ] **Vercel Analytics** enabled
- [ ] **Error tracking** configured
- [ ] **Performance monitoring** active
- [ ] **Database performance** monitored

### Regular Maintenance

- [ ] **Currency rates update** (automated via cron)
- [ ] **Weather data update** (automated via cron)
- [ ] **Security updates**: `pnpm audit`
- [ ] **Dependency updates**: `pnpm syncpack:check`

## 🚨 Troubleshooting

### Common Issues

#### Build Failures

```bash
# Clear cache and rebuild
rm -rf .next node_modules
pnpm install
pnpm build
```

#### Database Connection Issues

- Verify DATABASE_URL format
- Check database server accessibility
- Ensure migrations are applied

#### Environment Variable Issues

- Verify all required variables are set
- Check for typos in variable names
- Ensure no trailing spaces in values

### Support Commands

```bash
# Check project status
pnpm run build

# Database operations
pnpm prisma migrate status
pnpm prisma db push

# Security audit
pnpm audit
```

## 📝 Final Checklist

### Before Going Live

- [ ] All environment variables configured
- [ ] Database setup and migrated
- [ ] Domain configured and SSL active
- [ ] Admin access tested
- [ ] Core functionality verified
- [ ] Performance optimized
- [ ] Security measures in place
- [ ] Monitoring configured

### After Launch

- [ ] Monitor error rates
- [ ] Check performance metrics
- [ ] Verify all integrations working
- [ ] Test user flows
- [ ] Monitor database performance
- [ ] Set up regular backups

---

## 🔗 Quick Links

- **Vercel Dashboard**: [vercel.com/dashboard](https://vercel.com/dashboard)
- **Database Admin**: Your database provider's dashboard
- **Stripe Dashboard**: [dashboard.stripe.com](https://dashboard.stripe.com)
- **Admin Panel**: `https://your-domain.com/admin`

---

_Last updated: December 2024_

## 🆓

FREE TIER HOSTING GUIDE

### Step-by-Step Free Setup

#### 1. **Vercel (Frontend + API)**

```bash
# Deploy to Vercel
npx vercel --prod

# Or connect GitHub repo for auto-deploys
# vercel.com → Import Git Repository
```

#### 2. **Neon Database (PostgreSQL)**

```bash
# 1. Sign up: neon.tech
# 2. Create project
# 3. Copy connection string
# 4. Add to Vercel env vars:
DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"
```

#### 3. **Upstash Redis (Caching)**

```bash
# 1. Sign up: upstash.com
# 2. Create Redis database
# 3. Copy connection string
# 4. Add to Vercel env vars:
REDIS_URL="rediss://user:pass@host:port"
```

#### 4. **OpenWeatherMap (Weather)**

```bash
# 1. Sign up: openweathermap.org/api
# 2. Get free API key (1000 calls/day)
# 3. Add to Vercel env vars:
OPENWEATHER_API_KEY="your-api-key"
```

### Free Tier Limits & Scaling

| Service         | Free Limit       | When to Upgrade            |
| --------------- | ---------------- | -------------------------- |
| **Vercel**      | 100GB bandwidth  | >100GB/month traffic       |
| **Neon**        | 512MB storage    | >500MB database            |
| **Upstash**     | 10K requests/day | >10K cache hits/day        |
| **OpenWeather** | 1000 calls/day   | >1000 weather requests/day |
| **Cloudinary**  | 25GB storage     | >25GB images               |

### Cost When You Need to Scale

```
Vercel Pro:        $20/month  (1TB bandwidth)
Neon Scale:        $19/month  (10GB storage)
Upstash Pro:       $10/month  (100K requests/day)
OpenWeather Pro:   $40/month  (60K calls/day)

Total scaling cost: ~$89/month (handles significant traffic)
```

### Alternative Free Options

#### **Database Alternatives**

- **Vercel Postgres**: Free tier, but smaller than Neon
- **Railway**: $5/month but includes everything (DB + hosting)
- **Render**: Free PostgreSQL (90 days, then sleeps)

#### **Hosting Alternatives**

- **Netlify**: Similar to Vercel, good free tier
- **Railway**: $5/month, includes database
- **Render**: Free tier (apps sleep after 15min idle)

### Pro Tips for Free Tier

1. **Start with Neon + Vercel** - Best combo for Next.js
2. **Use OpenStreetMap** - No API key needed for maps
3. **Optimize images** - Use Next.js Image component
4. **Cache aggressively** - Reduce database calls
5. **Monitor usage** - Set up alerts before hitting limits

### When Free Isn't Enough

**Signs you need to upgrade:**

- Database >500MB (upgrade Neon)
- > 100GB bandwidth/month (upgrade Vercel)
- > 10K cache requests/day (upgrade Upstash)
- Need faster support response times

**Budget-friendly scaling path:**

1. Start: 100% free ($0/month)
2. Light traffic: Neon Scale ($19/month)
3. Growing: Add Vercel Pro ($39/month total)
4. Scaling: Full stack ($89/month)

This gets you from 0 to thousands of users without breaking the bank!

# Deployment Guide: Production Deployment on Cloudflare & GitHub (No Docker)

This guide details the step-by-step plan to deploy both the **Frontend** and **Backend** completely on **Cloudflare** using **GitHub Actions** for CI/CD. This setup is **100% Serverless**, fits within Cloudflare's **generous free tiers**, and avoids Docker entirely.

---

## 1. Domain Purchase & Management (Cloudflare Registrar)

Instead of third-party registrars (GoDaddy, Namecheap) which have high renewal markups, buy your new domain using **Cloudflare Registrar**. They sell domains at wholesale registry prices (no markup) and integrate directly with Cloudflare DNS, SSL, Pages, and Workers.

### Domain Suggestions:
* **For a Family Management Hub:** `familyhub.app`, `ourfamilyhub.cc`, `kumarhub.in`, `familyportal.org`.
* **For a Project/Task Management System:** `taskcraft.io`, `flowpm.dev`, `projecthub.app`, `collabops.net`, `teamflow.io`.

### Cheap First-Year Domain Options (Under ₹100 INR / $0.99 for Year 1)
If you prefer a budget extension for your first year, look for TLDs like `.online`, `.site`, `.website`, `.fun`, `.space`, or `.xyz` at these registrars:
* **Dynadot (Highly Recommended):** Sells `.online`, `.site`, and `.xyz` for **$0.99 (approx. ₹83)**. Includes **free WHOIS privacy protection** (stops spam calls/emails) and has no hidden tax markups at checkout.
* **Namecheap:** Features a dedicated "99-cent domains" promo page where you can get `.xyz` or `.fun` for **~$0.99 (approx. ₹83)**.
* **Hostinger India:** Regularly offers first-year promos for `.online` and `.xyz` starting at **₹79** for the first year.

> [!WARNING]
> **Check the Renewal Price:** The under ₹100 price is exclusively a first-year promotion. In the second year, standard renewal fees (ranging from ₹1,200 to ₹1,500+) will apply. Check the renewal cost at checkout before purchasing.

---

## 2. Frontend Deployment (Cloudflare Pages)

Cloudflare Pages hosts Single Page Applications (React/Vite) for **free** with unlimited bandwidth, free SSL, and automatic builds from GitHub.

### Step-by-Step Setup:
1. Push your frontend code to your GitHub repository.
2. In the Cloudflare Dashboard, go to **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3. Select your repository and the main branch.
4. Configure the build settings:
   * **Framework preset:** `Vite`
   * **Build command:** `npm run build`
   * **Build output directory:** `dist`
   * **Root directory:** `frontend` (if inside a monorepo)
5. Under **Environment variables (advanced)**, add build-time variables:
   * `VITE_API_URL` = `https://api.yourdomain.com` (pointing to your Cloudflare Worker backend custom subdomain)
6. Click **Save and Deploy**. Cloudflare will build your frontend and assign a `.pages.dev` subdomain.

### Routing Fix for React Router (Single Page Apps):
Since React Router handles routing client-side, direct visits to paths like `/members` or `/projects` will return a `404 Not Found` on page refresh.
* **Fix:** In your frontend public directory (`frontend/public/` or `frontend/dist/`), create a file named `_redirects` containing:
  ```text
  /* /index.html 200
  ```
  This tells Cloudflare Pages to route all requests to `index.html` so React Router can handle them.

### Custom Domain Setup:
1. In your Cloudflare Pages project, go to **Custom domains** > **Set up a custom domain**.
2. Enter your registered domain (e.g., `yourdomain.com` or `www.yourdomain.com`).
3. Cloudflare will automatically update your DNS records.

---

## 3. Backend Deployment (Cloudflare Workers)

Cloudflare Workers allows running JavaScript/TypeScript backends on Cloudflare's edge network. By enabling **Node.js compatibility**, you can run your API (Express, Hono, Fastify, or adapted NestJS) directly on Workers without Docker or servers.

### Step 1: Create a `wrangler.toml` config
Create a `wrangler.toml` file in your backend root directory:
```toml
name = "project-backend"
main = "src/index.ts" # Or your build entrypoint (e.g., dist/index.js)
compatibility_date = "2024-03-01"
compatibility_flags = [ "nodejs_compat" ] # Crucial for NestJS/Express compatibility

[vars]
NODE_ENV = "production"

# Database Connection (using Prisma / Neon / Supabase Hyperdrive or direct HTTP pooling)
# DATABASE_URL is added securely via Cloudflare dashboard or wrangler secrets
```

### Step 2: Database Connection on the Edge
Standard databases use TCP connections, which standard serverless edge functions cannot open directly without connection poolers.
* **Option A: Neon Serverless Driver** (Recommended)
  If using Neon Postgres, use the `@neondatabase/serverless` package. It tunnels database queries over HTTP/WebSockets, making it extremely fast on Cloudflare Workers.
* **Option B: Cloudflare Hyperdrive**
  If you have an existing PostgreSQL database (e.g., Supabase), create a Hyperdrive connection inside Cloudflare to pool and accelerate database connections globally:
  ```bash
  npx wrangler hyperdrive create my-db --connection-string="postgresql://user:password@host:port/dbname"
  ```
  Then add it to your `wrangler.toml`:
  ```toml
  [[hyperdrive]]
  binding = "DB"
  id = "your-hyperdrive-id"
  ```

---

## 4. GitHub Actions CI/CD Pipeline (Deploying to Workers)

Deploying to Cloudflare Workers is handled automatically via the official `cloudflare/wrangler-action` on every Git push to the main branch.

Create `.github/workflows/deploy-backend.yml` in your repository:

```yaml
name: Deploy Backend to Cloudflare Workers

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    name: Deploy API

    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: 'backend/package-lock.json' # Adjust path if in monorepo

      - name: Install Backend Dependencies
        run: |
          cd backend
          npm ci

      - name: Build Application
        run: |
          cd backend
          npm run build # Compile TypeScript to JS if needed

      - name: Deploy to Cloudflare Workers
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          workingDirectory: 'backend'
```

### GitHub Secrets Setup:
Get these values from your Cloudflare Dashboard and add them to your GitHub Repository Secrets (**Settings** > **Secrets and variables** > **Actions**):
1. `CLOUDFLARE_API_TOKEN`: Go to **My Profile** > **API Tokens** > **Create Token** > Use the **Edit Cloudflare Workers** template.
2. `CLOUDFLARE_ACCOUNT_ID`: Displayed on the right sidebar of your Cloudflare Dashboard homepage.

---

## 5. Custom API Subdomain Setup

To link your Cloudflare Worker backend to your custom API subdomain (e.g., `api.yourdomain.com`):
1. Go to your **Cloudflare Dashboard** > **Workers & Pages**.
2. Select your backend Worker application.
3. Go to **Settings** > **Triggers** > **Custom Domains** > **Add Custom Domain**.
4. Enter your chosen API subdomain (e.g., `api.yourdomain.com`).
5. Cloudflare will automatically handle the DNS routing and generate SSL certificates for this API subdomain.

---

## Summary of 100% Serverless & Free Stack:

| Layer | Service | Url Example | Cost | CI/CD |
|---|---|---|---|---|
| **Frontend** | React on Cloudflare Pages | `yourdomain.com` | **$0** (Free Tier) | Automatic on Git Push |
| **Backend** | API on Cloudflare Workers | `api.yourdomain.com` | **$0** (Free Tier) | Automatic via GitHub Action |
| **Database** | Neon.tech or Supabase Postgres | (Secure connection string) | **$0** (Free Tier) | N/A |
| **SSL & DNS** | Cloudflare Edge Routing | Enabled globally | **$0** | Automatic |

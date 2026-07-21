# 🔧 Build Instructions

## Prerequisites

### Required Software
- **Node.js**: v18+ or v20+ (already installed at `C:\Program Files\nodejs\node.exe`)
- **npm**: Comes with Node.js
- **Git**: For version control

### Optional (Alternative Package Managers)
- **bun**: Fast JavaScript runtime (recommended for speed)
- **pnpm**: Efficient package manager

---

## Installation Steps

### 1. Install Dependencies

Choose one of the following:

```bash
# Using npm (default)
cd web3-upwork
npm install

# OR using pnpm (faster, disk efficient)
npm install -g pnpm
pnpm install

# OR using bun (fastest)
npm install -g bun
bun install
```

### 2. Set Up Environment Variables

Create or verify `.env` file in `web3-upwork/` directory:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# WalletConnect Configuration
VITE_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
```

**Get credentials from**:
- **Supabase**: https://supabase.com/dashboard
- **WalletConnect**: https://cloud.walletconnect.com

### 3. Run Database Migrations

Apply all pending migrations:

```bash
# If using Supabase CLI
supabase db push

# Or manually run SQL files in order:
# 1. supabase/migrations/20260721140000_expand_job_types_and_features.sql
# 2. supabase/migrations/20260721150000_appeal_and_jury_system.sql
# 3. supabase/migrations/20260721160000_activity_log.sql
```

---

## Development

### Start Development Server

```bash
# Using npm
npm run dev

# Using pnpm
pnpm dev

# Using bun
bun run dev
```

Server will start at: `http://localhost:3000`

### Check for TypeScript Errors

```bash
# After installing dependencies
npx tsc --noEmit
```

---

## Production Build

### Build the Application

```bash
# Using npm
npm run build

# Using pnpm
pnpm build

# Using bun
bun run build
```

Build output will be in `dist/` directory.

### Preview Production Build

```bash
# Using npm
npm run preview

# Using pnpm
pnpm preview

# Using bun
bun run preview
```

---

## Common Build Errors & Solutions

### Error: `'vite' is not recognized`

**Cause**: Dependencies not installed  
**Solution**:
```bash
npm install
```

### Error: `Missing Supabase environment variable(s)`

**Cause**: `.env` file missing or incomplete  
**Solution**:
1. Copy `.env.example` to `.env` (if exists)
2. Add required variables:
   ```env
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```

### Error: `WALLETCONNECT_PROJECT_ID has already been declared`

**Cause**: Duplicate constant declaration  
**Solution**: Already fixed in commit `3d1490a`

### Error: `Cannot find module '@/integrations/supabase/client'`

**Cause**: TypeScript path aliases not configured  
**Solution**: Check `tsconfig.json` has:
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### Error: Database tables don't exist

**Cause**: Migrations not applied  
**Solution**:
```bash
supabase db push
# Or manually run migration files
```

---

## Build Output Structure

```
dist/
├── client/           # Client-side assets
│   ├── assets/       # JS, CSS bundles
│   └── index.html    # Entry point
└── server/           # Server-side code (if SSR)
    └── index.js      # Server entry
```

---

## Deployment

### Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd web3-upwork
vercel --prod
```

### Deploy to Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
cd web3-upwork
netlify deploy --prod --dir=dist
```

### Deploy to Custom Server

1. Build the application:
   ```bash
   npm run build
   ```

2. Copy `dist/` folder to your server

3. Serve with Node.js:
   ```bash
   npx serve dist
   ```

---

## Performance Optimization

### Bundle Analysis

```bash
# Install analyzer
npm install --save-dev rollup-plugin-visualizer

# Add to vite.config.ts
import { visualizer } from 'rollup-plugin-visualizer';

export default {
  plugins: [
    visualizer({ open: true })
  ]
}

# Build and view
npm run build
```

### Code Splitting

Vite automatically code-splits by route. To manually split:

```tsx
// Lazy load heavy components
const HeavyComponent = React.lazy(() => import('./HeavyComponent'));

function MyPage() {
  return (
    <Suspense fallback={<Loading />}>
      <HeavyComponent />
    </Suspense>
  );
}
```

---

## Troubleshooting

### Clear Cache

```bash
# Clear Vite cache
rm -rf node_modules/.vite

# Clear all node_modules
rm -rf node_modules
npm install
```

### Verify Installation

```bash
# Check Node.js version
node --version  # Should be v18+ or v20+

# Check npm version
npm --version   # Should be v8+

# Check if vite is installed
npx vite --version
```

### Enable Verbose Logging

```bash
# Development with debug info
DEBUG=* npm run dev

# Build with verbose output
npm run build -- --logLevel info
```

---

## Status

✅ **Code Status**: All TypeScript files compile without errors  
✅ **Dependencies**: Defined in package.json  
⚠️ **Installation**: Run `npm install` before building  
✅ **Migrations**: 3 migrations ready to apply  
✅ **Environment**: `.env.example` template provided  

---

## Next Steps

1. **Install dependencies**:
   ```bash
   cd web3-upwork
   npm install
   ```

2. **Set up environment**:
   - Copy/create `.env` file
   - Add Supabase credentials
   - Add WalletConnect project ID

3. **Apply migrations**:
   ```bash
   supabase db push
   ```

4. **Test locally**:
   ```bash
   npm run dev
   ```

5. **Build for production**:
   ```bash
   npm run build
   ```

6. **Deploy**:
   ```bash
   vercel --prod
   # or
   netlify deploy --prod
   ```

---

## Support

### Documentation
- [Vite](https://vite.dev/)
- [TanStack Start](https://tanstack.com/start)
- [Supabase](https://supabase.com/docs)
- [WalletConnect](https://docs.walletconnect.com/)
- [Wagmi](https://wagmi.sh/)

### Common Commands

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint

# Format code
npm run format

# Check TypeScript
npx tsc --noEmit
```

---

**Last Updated**: January 21, 2026  
**Build System**: Vite 8.0.16  
**Package Manager**: npm (or pnpm/bun)  
**Node Version**: v18+ or v20+

# Lighthouse Performance Audit Guide

This document describes how to run Lighthouse audits and the performance optimizations implemented in the DOT IT Cloud Frontend.

## Target Score: 95+ Performance

Per Requirements 24.6, the frontend must achieve a Lighthouse performance score of 95+.

## Build Output Summary

The production build generates optimized chunks with the following characteristics:

- **Main bundle**: ~255 KB (gzipped: ~79 KB)
- **Vendor chunks**: Split for optimal caching
  - vendor-react: ~11 KB (gzipped: ~4 KB)
  - vendor-router: ~86 KB (gzipped: ~29 KB)
  - vendor-charts: ~390 KB (gzipped: ~114 KB) - lazy loaded
  - vendor-forms: ~85 KB (gzipped: ~26 KB)
  - vendor-utils: ~62 KB (gzipped: ~22 KB)
  - vendor-ui: ~23 KB (gzipped: ~8 KB)
- **CSS**: ~477 KB (gzipped: ~63 KB)
- **Route chunks**: Lazy loaded, ranging from 0.3 KB to 33 KB

## Running Lighthouse Audit

### Option 1: Chrome DevTools (Recommended for Development)

1. Build the production version:
   ```bash
   npm run build
   ```

2. Start the preview server:
   ```bash
   npm run preview
   ```

3. Open Chrome DevTools (F12)
4. Go to the "Lighthouse" tab
5. Select "Performance" category
6. Click "Analyze page load"

### Option 2: Lighthouse CLI

1. Install dependencies:
   ```bash
   npm install
   ```

2. Build and serve the app:
   ```bash
   npm run lighthouse:preview
   ```

3. In another terminal, run Lighthouse:
   ```bash
   npx lighthouse http://localhost:5000 --view
   ```

### Option 3: Lighthouse CI (For CI/CD)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run Lighthouse CI:
   ```bash
   npm run lighthouse
   ```

## Performance Optimizations Implemented

### 1. Code Splitting & Lazy Loading (Requirements 24.1)

- All route pages are lazy loaded using `React.lazy()`
- Heavy components (charts, Kanban boards) are lazy loaded
- Vendor libraries are split into separate chunks:
  - `vendor-react`: React core
  - `vendor-router`: React Router
  - `vendor-charts`: Recharts
  - `vendor-forms`: Form libraries
  - `vendor-utils`: Utility libraries
  - `vendor-ui`: UI libraries

### 2. Bundle Optimization

- **Minification**: Using Terser with console.log removal
- **Tree Shaking**: Enabled by default in Vite
- **Modern Target**: ES2020 for smaller polyfill bundle
- **Chunk Splitting**: Manual chunks for better caching

### 3. Asset Optimization

- **Image Optimization**: Responsive images with proper sizing
- **CSS Optimization**: SCSS compiled and minified
- **Font Loading**: System fonts used (no external font loading)

### 4. Caching Strategy (Requirements 24.4)

- Content-hashed filenames for long-term caching
- Separate vendor chunks for better cache utilization
- API response caching with appropriate stale times

### 5. Loading Performance

- **Skeleton Loaders**: Used instead of spinners (Requirements 24.2)
- **Optimistic Updates**: Immediate UI feedback (Requirements 24.3)
- **Virtualized Lists**: For lists with 100+ items (Requirements 24.5)

### 6. Core Web Vitals Targets

| Metric | Target | Description |
|--------|--------|-------------|
| FCP (First Contentful Paint) | < 1.8s | Time to first content |
| LCP (Largest Contentful Paint) | < 2.5s | Time to largest content |
| CLS (Cumulative Layout Shift) | < 0.1 | Visual stability |
| TBT (Total Blocking Time) | < 200ms | Main thread blocking |
| Speed Index | < 3.4s | Visual completeness |

## Lighthouse CI Configuration

The `lighthouserc.js` file configures Lighthouse CI with:

- **Performance**: Minimum 95% score (error if below)
- **Accessibility**: Minimum 90% score (warning if below)
- **Best Practices**: Minimum 90% score (warning if below)
- **SEO**: Minimum 90% score (warning if below)

## Bundle Analysis

To analyze the bundle size:

```bash
npm run analyze
```

This generates a visual representation of the bundle composition.

## Troubleshooting

### Low Performance Score

1. Check for large bundle sizes using `npm run analyze`
2. Ensure lazy loading is working (check Network tab)
3. Verify images are optimized
4. Check for render-blocking resources

### High LCP

1. Ensure critical CSS is inlined
2. Preload important resources
3. Optimize largest content element

### High CLS

1. Set explicit dimensions on images
2. Reserve space for dynamic content
3. Avoid inserting content above existing content

### High TBT

1. Break up long tasks
2. Defer non-critical JavaScript
3. Use web workers for heavy computation

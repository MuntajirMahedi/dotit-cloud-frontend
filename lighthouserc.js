/**
 * Lighthouse CI Configuration
 * 
 * This configuration is used by Lighthouse CI to run performance audits.
 * Target: 95+ performance score
 * 
 * @validates Requirements 24.6
 */

module.exports = {
  ci: {
    collect: {
      // Use static server for built files
      staticDistDir: './dist',
      // Number of runs for more accurate results
      numberOfRuns: 3,
      // URL to test (root path)
      url: ['http://localhost/'],
    },
    assert: {
      assertions: {
        // Performance score must be at least 95
        'categories:performance': ['error', { minScore: 0.95 }],
        // Accessibility score must be at least 90
        'categories:accessibility': ['warn', { minScore: 0.90 }],
        // Best practices score must be at least 90
        'categories:best-practices': ['warn', { minScore: 0.90 }],
        // SEO score must be at least 90
        'categories:seo': ['warn', { minScore: 0.90 }],
        
        // Core Web Vitals
        'first-contentful-paint': ['warn', { maxNumericValue: 1800 }],
        'largest-contentful-paint': ['warn', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.1 }],
        'total-blocking-time': ['warn', { maxNumericValue: 200 }],
        'speed-index': ['warn', { maxNumericValue: 3400 }],
        
        // Resource optimization
        'uses-text-compression': 'warn',
        'uses-responsive-images': 'warn',
        'offscreen-images': 'warn',
        'render-blocking-resources': 'warn',
        'unused-css-rules': 'warn',
        'unused-javascript': 'warn',
      },
    },
    upload: {
      // Don't upload results by default
      target: 'temporary-public-storage',
    },
  },
};

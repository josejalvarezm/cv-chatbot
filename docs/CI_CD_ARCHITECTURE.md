# CV Chatbot - CI/CD & Testing Architecture

**Project:** cv-chatbot-private (Chatbot Widget)  
**Framework:** Angular 19.2.7 with standalone components  
**Deployment Target:** Cloudflare Pages  
**Last Updated:** December 4, 2025

## Architecture Overview

This document outlines the continuous integration, testing, and deployment strategy for the CV Chatbot widget.

### Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Framework** | Angular | 19.2.7 |
| **Language** | TypeScript | 5.7+ |
| **Test Runner** | Karma | Latest |
| **CI/CD** | GitHub Actions | — |
| **Deployment** | Cloudflare Pages | — |
| **Build Tool** | esbuild | — |

## Testing Strategy

### Unit Tests
- **Framework:** Karma with Jasmine
- **Count:** 33 tests
- **Scope:** Component behavior, directive logic, pipe transformations
- **Execution:** `npm test -- --no-watch` (headless)
- **Coverage Target:** >70% statements

### Test Configuration
```json
// karma.conf.js
{
  "frameworks": ["jasmine", "@angular/cli"],
  "browsers": ["ChromeHeadless"],
  "singleRun": true
}
```

### Why Karma (Not Vitest)
- Angular's default test runner for component testing
- Better support for Angular dependency injection and TestBed
- Headless Chrome execution works reliably in CI/CD

## CI/CD Pipeline

### Workflow: `deploy-pages.yml`

```
Trigger: Push to main branch
│
├─ Job: Lint (ESLint)
│  └─ Runs: npm run lint
│
├─ Job: Test
│  └─ Runs: npm test -- --no-watch
│
└─ Job: Deploy to Cloudflare Pages
   └─ Runs: Build + cloudflare/pages-action@v1
   └─ Secrets: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
```

### Pipeline Decisions

| Decision | Rationale |
|----------|-----------|
| **Lint blocks deploy** | Catches style violations early; easy to fix before production |
| **Tests block deploy** | Unit tests act as smoke tests; component rendering must work |
| **No E2E tests** | Widget embedded in host app; API calls tested in cv-admin-portal integration |
| **Single Pages project** | Chatbot is single deployment, not versioned |

## Build & Deployment

### Build Output
```bash
npm run build
# Output: dist/my-cvchatbot/
# Size Target: <250kB initial
```

### Cloudflare Pages Config
- **Project:** `my-cvchatbot-prod` (in Cloudflare dashboard)
- **Build command:** `npm run build`
- **Output directory:** `dist/my-cvchatbot/`
- **Environment:** Production (protected by Cloudflare Zero Trust)

### Deployment Security

1. **API Token:** `CLOUDFLARE_API_TOKEN` (limited scope)
2. **Account ID:** `CLOUDFLARE_ACCOUNT_ID` (non-secret, but stored in GitHub)
3. **Zero Trust:** Subdomain `chatbot.{YOUR_DOMAIN}` protected by PIN authentication

## Future Enhancements

- [ ] Staging deployment on pull requests
- [ ] Performance budget checks (Lighthouse)
- [ ] Bundle size monitoring (> 300kB triggers alert)
- [ ] Automated accessibility audit (axe)

## Troubleshooting

### Tests Fail Locally But Pass in CI
**Cause:** Different Chrome versions or missing headless flag  
**Fix:** Run `npm test -- --no-watch` to match CI environment

### Deployment Fails with 401
**Cause:** GitHub secrets expired or wrong token scoped  
**Fix:** Re-generate Cloudflare API token with Pages scope, update GitHub secret

### Component Tests Timeout
**Cause:** TestBed not cleaning up between tests  
**Fix:** Add `afterEach(() => TestBed.resetTestingModule())` in test suite

## Related Documentation

- [WIDGET_INTEGRATION.md](../WIDGET_INTEGRATION.md) — Embedding instructions
- [DEPLOYMENT.md](../DEPLOYMENT.md) — Environment-specific configs
- [Angular Testing Guide](https://angular.io/guide/testing)

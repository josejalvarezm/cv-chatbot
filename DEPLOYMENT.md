# Deployment Guide - MyCVChatbot

## Overview

This guide covers deploying the MyCVChatbot to a Cloudflare-protected subdomain.

## Prerequisites

- Cloudflare account with domain `{YOUR_DOMAIN}`
- Cloudflare Zero Trust enabled
- Build artifacts from `npm run build`

## Step 1: Build for Production

```bash
cd d:\Code\MyResume\MyCVChatbot
npm run build
```

Output will be in `dist/my-cvchatbot/`

## Step 2: Deploy to Cloudflare Pages

### Option A: Using Wrangler CLI

```bash
npm install -g wrangler
wrangler login
wrangler pages deploy dist/my-cvchatbot --project-name=mycv-chatbot
```

### Option B: Using Cloudflare Dashboard

1. Go to Cloudflare Dashboard → Pages
2. Create a new project
3. Connect to Git repository OR upload `dist/my-cvchatbot/` manually
4. Configure build settings:
   - Build command: `npm run build`
   - Build output directory: `dist/my-cvchatbot`
   - Root directory: `/MyCVChatbot`

## Step 3: Configure Custom Domain

1. In Cloudflare Pages project settings
2. Go to "Custom domains"
3. Add `chatbot.{YOUR_DOMAIN}`
4. DNS records will be automatically configured

## Step 4: Set Up Cloudflare Zero Trust

### Create Application

1. Go to Cloudflare Dashboard → Zero Trust → Access → Applications
2. Click "Add an application"
3. Select "Self-hosted"
4. Configure:
   - **Application name**: MyCVChatbot
   - **Session Duration**: 24 hours
   - **Application domain**: `chatbot.{YOUR_DOMAIN}`

### Configure Access Policy

1. Policy name: "PIN Authentication"
2. Action: "Allow"
3. Configure rules:
   - Include → **One-time PIN** → Email domains: `@*` (or specific domains)
   - OR **Emails** → Specific email addresses

### Alternative: IP-based Access

For testing or specific IP ranges:

- Include → **IP ranges** → Add your IP ranges
- Add → **Everyone** for public access (not recommended for production)

## Step 5: Configure CORS (if needed)

If embedding in another domain, configure CORS headers in `_headers` file:

```
/*
  Access-Control-Allow-Origin: https://{YOUR_DOMAIN}
  Access-Control-Allow-Methods: GET, POST, OPTIONS
  Access-Control-Allow-Headers: Content-Type
  X-Frame-Options: ALLOW-FROM https://{YOUR_DOMAIN}
  Content-Security-Policy: frame-ancestors 'self' https://{YOUR_DOMAIN}
```

Place this file in `dist/my-cvchatbot/browser/` before deployment.

## Step 6: Test Deployment

1. **Test subdomain access**:
   - Visit `https://chatbot.{YOUR_DOMAIN}`
   - You should be prompted for PIN authentication

2. **Test widget embed** (in main portfolio):

   ```html
   <script src="https://chatbot.{YOUR_DOMAIN}/widget-loader.js"></script>
   <script>
     MyCVChatbot.init({
       mode: 'widget',
       position: 'bottom-right'
     });
   </script>
   ```

3. **Test iframe embed**:

   ```html
   <iframe 
     src="https://chatbot.{YOUR_DOMAIN}" 
     width="400" 
     height="600"
     frameborder="0"
   ></iframe>
   ```

## Step 7: Monitor & Optimize

### Analytics

- Enable Cloudflare Web Analytics
- Monitor Zero Trust access logs
- Track chatbot usage patterns

### Performance

- Check bundle sizes: `npm run build -- --stats-json`
- Analyze with webpack-bundle-analyzer
- Optimize images and assets

### Security

- Review Zero Trust policies regularly
- Monitor failed authentication attempts
- Update dependencies: `npm audit`

## Troubleshooting

### Issue: Chatbot not loading

- Check Cloudflare Pages build logs
- Verify DNS propagation: `nslookup chatbot.{YOUR_DOMAIN}`
- Check browser console for errors

### Issue: Zero Trust not prompting for PIN

- Verify application is enabled in Zero Trust dashboard
- Check policy rules and order
- Clear browser cache and cookies

### Issue: CORS errors when embedding

- Verify `_headers` file is deployed
- Check Access-Control headers in browser DevTools
- Ensure parent domain is whitelisted

## Rollback Plan

If issues occur:

1. Revert to previous deployment in Cloudflare Pages
2. Or disable Zero Trust temporarily
3. Check previous build artifacts

## Continuous Deployment

### GitHub Actions (Optional)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
        working-directory: MyCVChatbot
      - run: npm run build
        working-directory: MyCVChatbot
      - uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: mycv-chatbot
          directory: MyCVChatbot/dist/my-cvchatbot
```

## Next Steps

1. [ ] Deploy to production
2. [ ] Configure Zero Trust policies
3. [ ] Test embedding in main portfolio
4. [ ] Set up monitoring
5. [ ] Implement backend API
6. [ ] Add conversation analytics

# CV Chatbot Widget Integration - Implementation Summary

## Architecture

```
User → CV Site (cv.{YOUR_DOMAIN})
  ↓ (clicks chat button)
  ↓ (Turnstile verification)
  ↓ (loads iframe)
  → Chatbot UI (chatbot.ui.{YOUR_DOMAIN}) [NO Access protection]
      ↓ (HTTP requests with service token headers)
      → Worker API (cv-assistant-worker-production.{YOUR_WORKERS_SUBDOMAIN}) [Cloudflare Access protected]
```

## Security Layers

1. **Turnstile** - Gates iframe creation (prevents bot abuse)
2. **Service Token** - Authenticates chatbot → Worker requests
3. **Rate Limiting** - Prevents API abuse (configured in Worker)
4. **Zero Trust on Worker** - Protects backend API

## Configuration Steps Required

### 1. Create Cloudflare Access Service Token

1. Go to: Cloudflare Zero Trust → Access → Service Auth → Create Service Token
2. Name: "CV Chatbot Service"
3. **Copy** the Client ID and Client Secret (you only see these once!)
4. Save them securely

### 2. Update Worker Access Policy

1. Go to: Zero Trust → Access → Applications
2. Find: `cv-assistant-worker-production.{YOUR_WORKERS_SUBDOMAIN}`
3. Edit policy → Add new rule:
   - Action: **Service Auth**
   - Include: **Service Token** = "CV Chatbot Service"
4. Save

### 3. Remove Access from Chatbot UI

1. Go to: Zero Trust → Access → Applications
2. Find: `chatbot.ui.{YOUR_DOMAIN}`
3. Delete or disable this application
4. Why: UI is public (protected by Turnstile), only API needs Access

### 4. Update Chatbot Environment Files

Replace placeholders in `src/environments/environment.ts`:

```typescript
export const environment = {
  production: true,
  workerEndpoint: 'https://cv-assistant-worker-production.{YOUR_WORKERS_SUBDOMAIN}/query',
  cfAccessClientId: 'YOUR_SERVICE_TOKEN_CLIENT_ID', // From Step 1
  cfAccessClientSecret: 'YOUR_SERVICE_TOKEN_CLIENT_SECRET' // From Step 1
};
```

**Security best practice:**
- Don't commit real tokens to git
- Use environment variable injection during build:
  ```bash
  # In Cloudflare Pages build settings, add these environment variables:
  CF_ACCESS_CLIENT_ID=your_client_id
  CF_ACCESS_CLIENT_SECRET=your_client_secret
  ```
- Update build command to replace placeholders:
  ```json
  "build:pages": "ng build --output-path=dist/cloudflare && node replace-env.js"
  ```

### 5. (Optional) Build-time environment variable replacement

Create `replace-env.js` in chatbot root:

```javascript
const fs = require('fs');
const path = require('path');

const indexPath = path.join(__dirname, 'dist/cloudflare/browser/index.html');
let content = fs.readFileSync(indexPath, 'utf8');

content = content.replace('${CF_ACCESS_CLIENT_ID}', process.env.CF_ACCESS_CLIENT_ID || '');
content = content.replace('${CF_ACCESS_CLIENT_SECRET}', process.env.CF_ACCESS_CLIENT_SECRET || '');

fs.writeFileSync(indexPath, content);
console.log('Environment variables injected');
```

## Files Changed

### MyCV Repository (d:\Code\MyResume\MyCV)
- `src/index.html` - Added Turnstile widget, chat button, iframe launcher

### MyCVChatbot Repository (d:\Code\MyResume\MyCVChatbot)
- `src/app/app.component.ts` - Added postMessage auto-resize
- `src/app/app.config.ts` - Registered HTTP interceptor
- `src/app/interceptors/cloudflare-access.interceptor.ts` - Adds Access headers
- `src/environments/environment.ts` - Production config
- `src/environments/environment.development.ts` - Dev config

## Testing Checklist

### Local Testing (before deploying)
- [x] MyCV site runs on localhost:4200
- [x] Turnstile uses test key on localhost (always passes)
- [ ] Click chat button → Turnstile appears
- [ ] Complete Turnstile → iframe loads
- [ ] Iframe loads chatbot (after disabling Access or using localhost:4201)

### Production Testing (after deploying)
- [ ] Remove Access from chatbot.ui.{YOUR_DOMAIN}
- [ ] Add service token to Worker Access policy
- [ ] Update environment.ts with real service token credentials
- [ ] Deploy both sites (MyCV + MyCVChatbot)
- [ ] Visit cv.{YOUR_DOMAIN}
- [ ] Click chat button → Turnstile appears (production key)
- [ ] Complete Turnstile → iframe loads chatbot
- [ ] Send message → verify Worker API responds (check Network tab)
- [ ] Check Worker returns proper response (not 401/403)
- [ ] Test on mobile viewport

## Deployment Commands

```bash
# MyCV
cd d:\Code\MyResume\MyCV
git add src/index.html
git commit -m "feat: add CV chatbot widget with Turnstile verification"
git push origin main

# MyCVChatbot
cd d:\Code\MyResume\MyCVChatbot
git add .
git commit -m "feat: add postMessage resize + Access service token auth"
git push origin main
```

## Rate Limiting (Optional but Recommended)

Add Cloudflare Rate Limiting rule for the chatbot domain:
1. Cloudflare → Security → WAF → Rate limiting rules
2. Create rule:
   - Name: "Chatbot UI rate limit"
   - If: `http.host eq "chatbot.ui.{YOUR_DOMAIN}"`
   - Requests: > 100 per minute
   - Action: Block for 10 minutes
3. Save

## Troubleshooting

### Issue: "Invalid domain" on Turnstile
- **Cause**: Site key registered for production domain, not localhost
- **Fix**: Widget now auto-detects localhost and uses test key

### Issue: 401/403 from Worker API
- **Cause**: Service token not configured or headers not sent
- **Fix**: 
  1. Verify service token created in Zero Trust
  2. Verify Worker Access policy includes service token rule
  3. Check Network tab → Request headers include CF-Access-Client-Id and CF-Access-Client-Secret

### Issue: CORS errors
- **Cause**: Worker not configured to allow chatbot origin
- **Fix**: Update Worker to return CORS headers:
  ```javascript
  response.headers.set('Access-Control-Allow-Origin', 'https://chatbot.ui.{YOUR_DOMAIN}');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST');
  response.headers.set('Access-Control-Allow-Headers', 'CF-Access-Client-Id, CF-Access-Client-Secret, Content-Type');
  ```

### Issue: Iframe not loading
- **Cause**: Access still enabled on chatbot.ui.{YOUR_DOMAIN}
- **Fix**: Disable/remove Access application for that domain

## Next Steps

1. Create service token (Step 1 above)
2. Configure Worker Access policy (Step 2)
3. Remove Access from chatbot UI (Step 3)
4. Update environment.ts with real credentials (Step 4)
5. Commit and deploy both repos
6. Test end-to-end on production
7. (Optional) Add rate limiting
8. (Optional) Add analytics/monitoring

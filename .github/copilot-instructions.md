# MyCVChatbot - Copilot Instructions

## Project Context
This is a lightweight Angular 19 chatbot widget application designed to be embedded in Jose Alvarez's portfolio website. The chatbot will answer questions about his CV, experience, and skills.

## Architecture Decisions

### Deployment Model
- **Subdomain deployment**: `chatbot.{YOUR_DOMAIN}`
- **Security**: Protected by Cloudflare Zero Trust with PIN authentication
- **Main site**: `{YOUR_DOMAIN}` remains public
- **Embedding**: Can be loaded via iframe or custom widget loader

### Styling Philosophy
- **Self-contained**: No external UI frameworks (e.g., no Clarity Design, Bootstrap, Material)
- **Lightweight**: Minimal CSS, component-scoped styles
- **Isolated**: Styles won't conflict with host application
- **Responsive**: Mobile-first design

### Technology Stack
- Angular 19.2.7 (standalone components)
- TypeScript 5.7+
- Pure CSS (no preprocessors needed for now)
- esbuild for fast compilation

## Development Guidelines

### Code Style
- Use standalone components (Angular 19 default)
- Keep components small and focused
- Prefer reactive patterns with signals when implementing logic
- Use TypeScript strict mode

### Component Structure
```
src/app/
├── app.component.* (main chatbot UI)
├── app.config.ts (app configuration)
├── app.routes.ts (routing - minimal for now)
└── [future: components/, services/, models/]
```

### Next Implementation Steps
1. **Chat Service**: Create service to manage conversation state
2. **API Integration**: Connect to backend AI service
3. **Message Components**: Separate message bubble components
4. **Widget Loader**: Create embeddable widget script
5. **Cloudflare Configuration**: Set up Zero Trust policies

### Build & Deployment
- Production build: `npm run build`
- Output: `dist/my-cvchatbot/`
- Bundle size target: < 250kB initial
- Deploy to Cloudflare Pages or Workers

### Security Considerations
- All API calls should go through authenticated endpoints
- CORS configuration for subdomain
- Content Security Policy headers
- Rate limiting on chat API

## Future Enhancements
- [ ] Conversation history persistence
- [ ] Typing indicators
- [ ] Markdown support in responses
- [ ] Voice input/output
- [ ] Analytics integration
- [ ] A/B testing capabilities

## Related Projects
- Main Portfolio: Part of MyResume workspace
- Backend API: To be implemented
- MongoDB CV Data: `mycv-mongodb-project`

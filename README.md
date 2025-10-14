# MyCVChatbot

A lightweight Angular 19 chatbot widget designed to be embedded in Jose Alvarez's portfolio website. This app is protected by Cloudflare Zero Trust and deployed at a subdomain.

## 🎯 Project Overview

This chatbot serves as an AI assistant to answer questions about Jose Alvarez's CV, experience, and skills. It's designed to be:
- **Lightweight**: Minimal dependencies, optimized bundle size
- **Self-contained**: All styles included, no external design system dependencies
- **Embeddable**: Can be used via iframe or widget loader
- **Protected**: Secured with Cloudflare Zero Trust access control

## 🏗️ Architecture

### Deployment Strategy
- **Main site**: `{YOUR_DOMAIN}` → Public
- **Chatbot subdomain**: `chatbot.{YOUR_DOMAIN}` → Protected with PIN login via Cloudflare Zero Trust

### Embedding Options
1. **iframe**: Embed the subdomain directly
2. **Widget loader**: Load as a floating widget with custom loader script

## 🚀 Development

Generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.2.7.

### Prerequisites
- Node.js 18+ and npm
- Angular CLI 19+

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## 📦 Build Configuration

The app is configured for optimal widget deployment:
- Inline styles for self-containment
- Optimized bundle sizes
- CSS scoping to avoid conflicts

## 🎨 Styling Approach

**Self-contained styling** without external dependencies:
- No Clarity Design or other heavy UI frameworks
- Custom lightweight CSS
- Component-scoped styles
- Consistent appearance regardless of host app

## 🔒 Security

Protected by Cloudflare Zero Trust:
- Application domain: `chatbot.{YOUR_DOMAIN}`
- Access policy: PIN-based authentication
- Main portfolio remains public

## 📝 Next Steps

1. Implement AI chatbot logic
2. Connect to backend API
3. Add conversation history
4. Implement widget loader script
5. Configure Cloudflare Zero Trust
6. Deploy to subdomain

## 🛠️ Technology Stack

- **Framework**: Angular 19.2.7
- **Language**: TypeScript 5.7+
- **Styling**: Pure CSS (self-contained)
- **Build**: Angular CLI with esbuild
- **Deployment**: Cloudflare (Zero Trust protected)

## Additional Resources

- [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli)
- [Cloudflare Zero Trust](https://developers.cloudflare.com/cloudflare-one/)
- [Project Workspace](../README.md)

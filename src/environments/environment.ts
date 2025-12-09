export const environment = {
  production: true,
  workerEndpoint: 'https://cv-ai-agent.{YOUR_DOMAIN}/query',
  allowedOrigins: [
    'https://{YOUR_DOMAIN}'
  ],
  // Cloudflare Access credentials - set via build-time environment variables
  cfAccessClientId: '',
  cfAccessClientSecret: ''
};

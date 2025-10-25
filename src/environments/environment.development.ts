export const environment = {
  production: false,
  workerEndpoint: 'https://cv-assistant-worker-production.{YOUR_WORKERS_SUBDOMAIN}/query',
  allowedOrigins: [
    'http://localhost:4200',
    'http://127.0.0.1:4200'
  ]
};

import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

export const cloudflareAccessInterceptor: HttpInterceptorFn = (req, next) => {
  // Only add Access headers for Worker endpoint
  if (req.url.includes(environment.workerEndpoint)) {
    const modifiedReq = req.clone({
      setHeaders: {
        'CF-Access-Client-Id': environment.cfAccessClientId,
        'CF-Access-Client-Secret': environment.cfAccessClientSecret
      }
    });
    return next(modifiedReq);
  }
  
  return next(req);
};

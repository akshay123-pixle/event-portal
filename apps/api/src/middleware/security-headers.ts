import type { RequestHandler } from 'express';
import helmet from 'helmet';

/** On plain HTTP, telling the browser to use HTTPS would stop the site's own files from loading. */
export const securityHeaders = (https: boolean): RequestHandler =>
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Photos chosen in the add-event form are previewed from memory before they are uploaded.
        imgSrc: ["'self'", 'data:', 'blob:'],
        ...(!https && { upgradeInsecureRequests: null }),
      },
    },
    strictTransportSecurity: https,
  });

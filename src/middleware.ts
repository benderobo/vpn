import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const basicAuth = req.headers.get('authorization');

  if (basicAuth) {
    const authValue = basicAuth.split(' ')[1];

    if (authValue) {
      try {
        const decoded = atob(authValue);
        const [user, pwd] = decoded.split(':');

        const validUser = process.env.ADMIN_USER;
        const validPassword = process.env.ADMIN_PASSWORD;

        // Fail closed: if env vars are not set, deny access.
        if (validUser && validPassword && user === validUser && pwd === validPassword) {
          return NextResponse.next();
        }
      } catch (error) {
        // Invalid base64 or other error decoding auth value
      }
    }
  }

  return new NextResponse('Auth required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Secure Area"',
    },
  });
}

export const config = {
  matcher: ['/admin/:path*', '/admin'],
};

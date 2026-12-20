import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = 'sc_session';

/**
 * Edge-safe first gate. It only checks that a session cookie exists; every page and API
 * route still verifies the session against the database before trusting it.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/account'],
};
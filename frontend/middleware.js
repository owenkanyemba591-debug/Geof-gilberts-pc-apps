import { NextResponse } from 'next/server';

const retiredRoutes = ['/chat', '/dashboard', '/login', '/market', '/register', '/search', '/upload', '/weather'];

export function middleware(request) {
  if (retiredRoutes.includes(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL('/apps', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/chat', '/dashboard', '/login', '/market', '/register', '/search', '/upload', '/weather'],
};
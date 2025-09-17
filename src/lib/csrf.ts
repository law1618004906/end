import crypto from 'crypto';
import { NextResponse } from 'next/server';

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function setCsrfCookie(response: NextResponse, token: string, secure: boolean = process.env.NODE_ENV === 'production') {
  response.cookies.set('csrf-token', token, {
    httpOnly: true, // ✅ محمي من JavaScript
    sameSite: 'strict', // ✅ حماية أفضل من CSRF
    secure,
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 أيام
  });
}

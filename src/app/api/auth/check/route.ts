import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/middleware';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (user && user.isActive !== false) {
      return NextResponse.json({ 
        authenticated: true, 
        user: { 
          id: user.id, 
          username: user.username, 
          name: user.name,
          role: user.role,
          isActive: user.isActive,
          avatar: (user as any).avatar || null,
        } 
      });
    }
    return NextResponse.json({ authenticated: false });
  } catch (err) {
    console.error('auth/check error', err);
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
}

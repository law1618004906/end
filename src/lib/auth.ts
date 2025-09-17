import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt'; // استخدام bcrypt
import { db } from './db';
import { getRoleByNameCached } from './roleCache';

const JWT_SECRET = process.env.JWT_SECRET as string; // تأكيد النوع

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined in environment variables');
}

export interface TokenPayload {
  userId: string;
  username: string;
  role: string | null; // يمكن أن يكون الدور الآن اختياريًا
  permissions: string[]; // إضافة الأذونات إلى حمولة الرمز المميز
  iat?: number;
  exp?: number;
}

// المصادقة المؤمنة - تحقق من username وكلمة السر مع ضمان وجود الآدمن الرئيسي
export async function authenticateUser(username: string, password: string) {
  try {
    // البحث عن المستخدم في قاعدة البيانات مع تحميل معلومات الدور والأذونات
    // لا نحتاج لجلب كلمة المرور إلا للمقارنة
    const user = await db.user.findUnique({
      where: { username: username },
      select: {
        id: true,
        username: true,
        password: true, // نحتاجها للمقارنة فقط
        avatar: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        roleRel: {
          select: {
            permissions: {
              select: {
                permission: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // التحقق من كلمة السر والحالة النشطة
    if (user) {
      if (process.env.NODE_ENV === 'development') {
        try {
          console.debug('[Auth debug] Found user:', { id: user.id, username: user.username, isActive: user.isActive });
          try {
            const userJson = JSON.stringify(user);
            console.debug('[Auth debug] Prisma user (json prefix):', userJson.slice(0, 400));
          } catch (je) {
            console.debug('[Auth debug] Could not stringify user object:', je);
          }
          const pwRaw = user.password;
          console.debug('[Auth debug] Stored password (raw):', String(pwRaw));
          try {
            console.debug('[Auth debug] Stored password type:', typeof pwRaw);
            console.debug('[Auth debug] Stored password length:', (pwRaw && String(pwRaw).length) || 0);
            // safe hex preview (first 64 chars)
            const hex = Buffer.from(String(pwRaw), 'utf8').toString('hex').slice(0, 128);
            console.debug('[Auth debug] Stored password hex (prefix):', hex);
          } catch (hexErr) {
            console.debug('[Auth debug] Could not hex-dump password:', hexErr);
          }
          // end dev-only inspection
        } catch (e) {}
      }
      const match = await bcrypt.compare(password, user.password as string);
      if (process.env.NODE_ENV === 'development') {
        console.debug('[Auth debug] bcrypt.compare result:', match);
      }
      if (user.isActive && match) {
      // إزالة كلمة المرور قبل الإرجاع
      const { password: _, ...userWithoutPassword } = user;

      // استخراج الأذونات
      const permissions = user.roleRel?.permissions.map(rp => rp.permission.name) || [];

      return { ...userWithoutPassword, permissions };
      }
    }

    return null;
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Authentication error:', error);
    } else {
      console.error('Authentication error occurred');
    }
    return null;
  }
}

// توليد JWT token
export function generateToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

// التحقق من JWT token
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // التحقق من أن الكائن المفكوك يحتوي على الخصائص المطلوبة
    if (typeof decoded === 'object' && decoded !== null && 'userId' in decoded && 'username' in decoded && 'role' in decoded && 'permissions' in decoded) {
      return decoded as TokenPayload;
    }
    return null;
  } catch (error) {
    return null;
  }
}

// الحصول على المستخدم بالـ ID
export async function getUserById(userId: string) {
  try {
    // البحث في قاعدة البيانات للمستخدمين مع تحميل معلومات الدور والأذونات
    // استخدام select لجلب البيانات المطلوبة فقط
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        avatar: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        roleRel: {
          select: {
            permissions: {
              select: {
                permission: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (user) {
      // استخراج الأذونات
      const permissions = user.roleRel?.permissions.map(rp => rp.permission.name) || [];
      return { ...user, permissions };
    }
    return null;
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Error fetching user by ID:', error);
    } else {
      console.error('Error fetching user by ID occurred');
    }
    return null;
  }
}


import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import { getAllRolesCached } from '@/lib/roleCache';
import { hashPassword } from '@/lib/password-manager';
import createNotification from '@/lib/notifications';

// جلب جميع المستخدمين مع الأدوار (محسن)
export async function GET(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      // جلب المستخدمين مع الأدوار فقط (بدون كلمات المرور)
      const users = await db.user.findMany({
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          roleRel: {
            select: {
              name: true,
              description: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // جلب الأدوار من الكاش
      const roles = await getAllRolesCached();

      return NextResponse.json({
        users,
        roles: roles.map(r => ({ id: r.id, name: r.name, description: r.description })),
      });
    } catch (error) {
      console.error('Error fetching users:', error);
      return NextResponse.json(
        { error: 'فشل في جلب المستخدمين' },
        { status: 500 }
      );
    }
  })(request);
}

// إنشاء مستخدم جديد
export async function POST(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      // Allow only root admin 'فقار' to create users
      if (!user || user.username !== 'فقار') {
        return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
      }
      const body = await request.json();
      const { username, password, name, role } = body;

      // التحقق من صحة البيانات
      if (!username || !password || !name) {
        return NextResponse.json(
          { error: 'البيانات المطلوبة: username, password, name' },
          { status: 400 }
        );
      }

      // التحقق من وجود المستخدم
      const existingUser = await db.user.findUnique({
        where: { username },
        select: { id: true },
      });

      if (existingUser) {
        return NextResponse.json(
          { error: 'اسم المستخدم موجود بالفعل' },
          { status: 409 }
        );
      }

      // لا نفرض تطابق الدور بقائمة الأدوار؛ سيُسمح بأي قيمة نصية

      // إنشاء المستخدم مع تشفير كلمة المرور
      const hashed = await hashPassword(String(password));
      const newUser = await db.user.create({
        data: {
          username,
          password: hashed,
          name,
          role: role || 'قارئ',
        },
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      // Create a notification for the actor (root admin)
      await createNotification(db, {
        userId: user.id,
        title: `تم إنشاء مستخدم جديد: ${newUser.username}`,
        body: `المستخدم ${newUser.name} (${newUser.username}) تم إنشاؤه وصُنف كـ ${newUser.role}`,
        actor: user.name || user.username || String(user.id),
      });

      return NextResponse.json({
        message: 'تم إنشاء المستخدم بنجاح',
        user: newUser,
      });
    } catch (error) {
      console.error('Error creating user:', error);
      return NextResponse.json(
        { error: 'فشل في إنشاء المستخدم' },
        { status: 500 }
      );
    }
  })(request);
}

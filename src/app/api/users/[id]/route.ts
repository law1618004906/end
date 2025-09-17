import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import createNotification from '@/lib/notifications';
import { getRoleByNameCached } from '@/lib/roleCache';

// جلب مستخدم محدد بالـ ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req, user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const { id } = resolvedParams;

      const userData = await db.user.findUnique({
        where: { id },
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
              permissions: {
                select: {
                  permission: {
                    select: {
                      name: true,
                      description: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!userData) {
        return NextResponse.json(
          { error: 'المستخدم غير موجود' },
          { status: 404 }
        );
      }

      // تنسيق البيانات للإرجاع
      const permissions = userData.roleRel?.permissions.map(rp => rp.permission) || [];

      return NextResponse.json({
        user: {
          ...userData,
          permissions,
        },
      });
    } catch (error) {
      console.error('Error fetching user:', error);
      return NextResponse.json(
        { error: 'فشل في جلب المستخدم' },
        { status: 500 }
      );
    }
  })(request);
}

// تحديث مستخدم
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req, user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const { id } = resolvedParams;

      // منع تعديل الآدمن الرئيسي
      if (id === 'admin-root-permanent') {
        return NextResponse.json(
          { error: 'لا يمكن تعديل الآدمن الرئيسي - محمي دائماً' },
          { status: 403 }
        );
      }

      // Allow only root admin 'فقار' to change other users' roles/data
      if (!user || user.username !== 'فقار') {
        return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
      }

      const body = await request.json();
      const { name, role, isActive } = body;

      // لا نفرض تطابق الدور بقائمة الأدوار؛ سيُسمح بأي قيمة نصية

      // تحديث المستخدم
      const updatedUser = await db.user.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(role && { role }),
          ...(typeof isActive === 'boolean' && { isActive }),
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

      return NextResponse.json({
        message: 'تم تحديث المستخدم بنجاح',
        user: updatedUser,
      });
    } catch (error) {
      console.error('Error updating user:', error);
      return NextResponse.json(
        { error: 'فشل في تحديث المستخدم' },
        { status: 500 }
      );
    }
  })(request);
}

// حذف مستخدم
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req, user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const { id } = resolvedParams;

      // منع حذف الآدمن الرئيسي
      if (id === 'admin-root-permanent') {
        return NextResponse.json(
          { error: 'لا يمكن حذف الآدمن الرئيسي - محمي دائماً' },
          { status: 403 }
        );
      }

      // Allow only root admin 'فقار' to delete users
      if (!user || user.username !== 'فقار') {
        return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
      }

      // حذف المستخدم
      await db.user.delete({
        where: { id },
      });

      // notify the actor (root admin) about deletion
      await createNotification(db, {
        userId: user.id,
        title: `تم حذف مستخدم: ${id}`,
        body: `تم حذف المستخدم ذو المعرف ${id} بواسطة ${user.username}`,
        actor: user.name || user.username || String(user.id),
      });

      return NextResponse.json({
        message: 'تم حذف المستخدم بنجاح',
      });
    } catch (error) {
      console.error('Error deleting user:', error);
      return NextResponse.json(
        { error: 'فشل في حذف المستخدم' },
        { status: 500 }
      );
    }
  })(request);
}

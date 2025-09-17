import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import { invalidateRolesCache } from '@/lib/roleCache';

// جلب دور محدد
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req, user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const { id } = resolvedParams;
      const roleId = parseInt(id);

      if (isNaN(roleId)) {
        return NextResponse.json(
          { error: 'معرف الدور غير صحيح' },
          { status: 400 }
        );
      }

      const role = await db.role.findUnique({
        where: { id: roleId },
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      if (!role) {
        return NextResponse.json(
          { error: 'الدور غير موجود' },
          { status: 404 }
        );
      }

      return NextResponse.json({ role });
    } catch (error) {
      console.error('Error fetching role:', error);
      return NextResponse.json(
        { error: 'فشل في جلب الدور' },
        { status: 500 }
      );
    }
  })(request);
}

// تحديث دور
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req, user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const { id } = resolvedParams;
      const roleId = parseInt(id);

      if (isNaN(roleId)) {
        return NextResponse.json(
          { error: 'معرف الدور غير صحيح' },
          { status: 400 }
        );
      }

      const body = await request.json();
      const { name, description, permissionIds } = body;

      // تحديث الدور
      const updatedRole = await db.role.update({
        where: { id: roleId },
        data: {
          ...(name && { name }),
          ...(description !== undefined && { description }),
          ...(permissionIds && {
            permissions: {
              deleteMany: {}, // حذف جميع الأذونات الحالية
              create: permissionIds.map((permissionId: string) => ({
                permissionId,
              })),
            },
          }),
        },
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      // إبطال الكاش
      invalidateRolesCache();

      return NextResponse.json({
        message: 'تم تحديث الدور بنجاح',
        role: updatedRole,
      });
    } catch (error) {
      console.error('Error updating role:', error);
      return NextResponse.json(
        { error: 'فشل في تحديث الدور' },
        { status: 500 }
      );
    }
  })(request);
}

// حذف دور
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req, user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const { id } = resolvedParams;
      const roleId = parseInt(id);

      if (isNaN(roleId)) {
        return NextResponse.json(
          { error: 'معرف الدور غير صحيح' },
          { status: 400 }
        );
      }

      // منع حذف الأدوار الأساسية
      const role = await db.role.findUnique({
        where: { id: roleId },
        select: { name: true },
      });

      if (role?.name === 'مدير' || role?.name === 'محرر' || role?.name === 'قارئ') {
        return NextResponse.json(
          { error: 'لا يمكن حذف الأدوار الأساسية' },
          { status: 403 }
        );
      }

      // حذف الدور
      await db.role.delete({
        where: { id: roleId },
      });

      // إبطال الكاش
      invalidateRolesCache();

      return NextResponse.json({
        message: 'تم حذف الدور بنجاح',
      });
    } catch (error) {
      console.error('Error deleting role:', error);
      return NextResponse.json(
        { error: 'فشل في حذف الدور' },
        { status: 500 }
      );
    }
  })(request);
}

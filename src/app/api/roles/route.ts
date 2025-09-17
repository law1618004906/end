import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import { getAllRolesCached, invalidateRolesCache } from '@/lib/roleCache';

// جلب جميع الأدوار مع الأذونات
export async function GET(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      const roles = await getAllRolesCached();

      return NextResponse.json({
        roles: roles.map(role => ({
          id: role.id,
          name: role.name,
          description: role.description,
          permissions: role.permissions.map(rp => rp.permission),
        })),
      });
    } catch (error) {
      console.error('Error fetching roles:', error);
      return NextResponse.json(
        { error: 'فشل في جلب الأدوار' },
        { status: 500 }
      );
    }
  })(request);
}

// إنشاء دور جديد
export async function POST(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      const body = await request.json();
      const { name, description, permissionIds } = body;

      if (!name) {
        return NextResponse.json(
          { error: 'اسم الدور مطلوب' },
          { status: 400 }
        );
      }

      // إنشاء الدور
      const newRole = await db.role.create({
        data: {
          name,
          description,
          permissions: permissionIds ? {
            create: permissionIds.map((permissionId: string) => ({
              permissionId,
            })),
          } : undefined,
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
        message: 'تم إنشاء الدور بنجاح',
        role: newRole,
      });
    } catch (error) {
      console.error('Error creating role:', error);
      return NextResponse.json(
        { error: 'فشل في إنشاء الدور' },
        { status: 500 }
      );
    }
  })(request);
}

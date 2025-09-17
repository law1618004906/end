import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '../../../../../lib/middleware';
import prisma from '../../../../../lib/db';
import createNotification from '@/lib/notifications';

// DELETE /api/leaders/{id}/individuals - delete all individuals for the leader
export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  return requireAuth(async (_req, _user) => {
    try {
      const { id } = await Promise.resolve(context.params);
      const leaderId = Number(id);
      if (!Number.isFinite(leaderId)) {
        return NextResponse.json({ error: 'Invalid leader id' }, { status: 400 });
      }

      const leader = await prisma.leaders.findUnique({ where: { id: leaderId }, select: { full_name: true } });
      if (!leader) {
        return NextResponse.json({ error: 'Leader not found' }, { status: 404 });
      }

      // Delete persons linked by leader_id OR by leader_name (legacy)
      const result = await prisma.persons.deleteMany({
        where: {
          OR: [
            { leader_id: leaderId },
            { leader_name: leader.full_name.trim() }
          ]
        }
      });

      // notify actor about deletion
      await createNotification(prisma, {
        userId: _user.id,
        title: `تم حذف جميع أفراد القائد: ${leader.full_name}`,
        body: `تم حذف ${result.count} فرد/أفراد مرتبطين بالقائد ${leader.full_name}`,
        actor: _user.name || _user.username || String(_user.id),
      });

      return NextResponse.json({ success: true, deletedCount: result.count });
    } catch (error) {
      console.error('Error deleting all individuals for leader:', error);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import db from '@/lib/db';
const prisma = db;

interface User {
  id: string;
  username: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  permissions: string[];
}

export async function GET(request: NextRequest) {
  return requireAuth(async (req: NextRequest, user: User) => {
    try {
      // إحصائيات القادة
      const leadersStats = await prisma.leaders.aggregate({
        _count: { id: true },
        _sum: { votes_count: true }
      });

      // إحصائيات الأفراد
      const personsStats = await prisma.persons.aggregate({
        _count: { id: true },
        _sum: { votes_count: true }
      });

      // الأفراد المرتبطين بالقادة (نحسب فقط إذا كان leader_id موجود)
      const linkedPersons = await prisma.persons.count({
        where: {
          leader_id: { not: null }
        }
      });

      // عدد الأفراد الكلي (آمن إذا لم يكن موجودًا)
      const totalPersons = personsStats._count.id || 0;

      // الأفراد غير المرتبطين نحسبهم من الفرق لضمان التناسق (total - linked)
      const unlinkedPersons = Math.max(0, totalPersons - linkedPersons);

      const stats = {
        leaders: {
          total: leadersStats._count.id || 0,
          totalVotes: leadersStats._sum.votes_count || 0
        },
        persons: {
          total: totalPersons,
          totalVotes: personsStats._sum.votes_count || 0,
          linked: linkedPersons,
          unlinked: unlinkedPersons
        },
        summary: {
          totalVotes: (leadersStats._sum.votes_count || 0) + (personsStats._sum.votes_count || 0),
          coverage: totalPersons > 0 
            ? Math.round((linkedPersons / totalPersons) * 100)
            : 0
        }
      };

      return NextResponse.json(stats);
    } catch (error) {
      console.error('Error fetching leaders stats:', error);
      return NextResponse.json(
        { 
          error: 'فشل في جلب الإحصائيات',
          details: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.message : String(error)) : undefined
        },
        { status: 500 }
      );
    }
  })(request);
}

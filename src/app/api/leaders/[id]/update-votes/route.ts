import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import { toPlainNumber } from '@/lib/serialize';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (request, user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const leaderId = Number(resolvedParams.id);
      if (Number.isNaN(leaderId)) {
        return NextResponse.json({ error: 'Invalid leader id' }, { status: 400 });
      }

      // Get leader with all individuals
      const leader = await db.leaders.findUnique({
        where: { id: leaderId },
        include: {
          persons: {
            select: {
              votes_count: true,
            },
          },
        },
      });

      if (!leader) {
        return NextResponse.json(
          { error: 'Leader not found' },
          { status: 404 }
        );
      }

      // Calculate total votes from individuals
      const totalIndividualsVotes = leader.persons.reduce((sum, individual) => sum + individual.votes_count, 0);

      // Update leader's votes count
      const updatedLeader = await db.leaders.update({
        where: { id: leaderId },
        data: {
          votes_count: totalIndividualsVotes,
        },
        include: {
          _count: {
            select: {
              persons: true,
            },
          },
          persons: {
            select: {
              votes_count: true,
            },
          },
        },
      });

      // Calculate final totals
      const finalTotalVotes = updatedLeader.persons.reduce((sum, individual) => sum + individual.votes_count, 0);

      return NextResponse.json(toPlainNumber({
        success: true,
        message: 'Leader votes updated successfully',
        data: {
          ...updatedLeader,
          totalIndividualsVotes: finalTotalVotes,
        },
      }));
    } catch (error) {
      console.error('Error updating leader votes:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  })(request);
}
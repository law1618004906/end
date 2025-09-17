const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

// Ensure DATABASE_URL if missing (mimic src/lib/db.ts behavior)
if (!process.env.DATABASE_URL) {
  const candidates = [
    path.resolve(process.cwd(), 'prisma', 'prisma', 'prisma-data', 'production.db'),
    path.resolve(process.cwd(), 'prisma', 'prisma-data', 'production.db'),
    path.resolve(process.cwd(), 'prisma-data', 'production.db'),
  ];
  let best = null; let bestSize = -1;
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) {
        const st = fs.statSync(c);
        if (st.size > bestSize) { bestSize = st.size; best = c; }
      }
    } catch(e){}
  }
  const abs = best || candidates[1];
  process.env.DATABASE_URL = `file:${abs}`;
}

const prisma = new PrismaClient();

async function main(){
  try {
    await prisma.$connect();
    if (process.env.NODE_ENV === 'development') {
      console.log('DATABASE_URL=', process.env.DATABASE_URL);
      // show attached databases via raw pragma
      try {
        const dbList = await prisma.$queryRawUnsafe("PRAGMA database_list;");
        console.log('PRAGMA database_list:', dbList);
      } catch (e) {
        console.warn('failed PRAGMA database_list', e);
      }

      const personsCount = await prisma.persons.count();
      const leadersCount = await prisma.leaders.count();
      console.log('prisma sees persons:', personsCount, 'leaders:', leadersCount);
      const sample = await prisma.persons.findMany({ orderBy: [{ id: 'desc' }], take: 5 });
      console.log('sample persons:', sample.map(p=>({id:p.id, full_name:p.full_name, leader_name:p.leader_name})));
    }
  } catch (e) {
    if (process.env.NODE_ENV === 'development') {
      console.error('error', e);
    } else {
      console.error('Database check failed');
    }
  } finally {
    await prisma.$disconnect();
  }
}

main();

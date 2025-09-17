require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

async function main(){
  const db = new PrismaClient();
  try{
    await db.$connect();
    const user = await db.user.findUnique({ where: { username: 'فقار' } });
    if(!user){
      console.error('User not found');
      process.exit(2);
    }
    console.log('Stored hash:', user.password);
    const res = await bcrypt.compare('123456', user.password);
    console.log('bcrypt.compare result for 123456 =>', res);
  }catch(e){
    console.error('Error:', e);
  }finally{
    try{ await db.$disconnect(); }catch(e){}
  }
}

main();

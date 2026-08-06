const { PrismaClient } = require('./src/generated/prisma/index.js');
const prisma = new PrismaClient();
async function main() {
  const count = await prisma.stateFacility.count();
  const empty = await prisma.stateFacility.findMany({ include: { assignedWorms: true }});
  console.log('Total:', count, 'Empty:', empty.filter(f => f.assignedWorms.length === 0).length);
  const logs = await prisma.presidentActionLog.findMany({ take: 10, orderBy: { createdAt: 'desc' }});
  console.log('Logs:', logs);
}
main().finally(() => prisma.$disconnect());

const { PrismaClient } = require('./src/generated/prisma/index.js');
const prisma = new PrismaClient();
async function main() {
  const empty = await prisma.stateFacility.findMany({ include: { assignedWorms: true }});
  const toDelete = empty.filter(f => f.assignedWorms.length === 0);
  console.log("Deleting", toDelete.length, "empty facilities");
  let count = 0;
  for (const f of toDelete) {
    await prisma.stateFacility.delete({ where: { id: f.id }});
    count++;
  }
  console.log("Deleted", count, "facilities.");
}
main().finally(() => prisma.$disconnect());

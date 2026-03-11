import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.catalogItem.upsert({
    where: { code: 'TREE_CHERRY' },
    update: {},
    create: {
      code: 'TREE_CHERRY',
      name: 'Вишня',
      kind: 'TREE',
      growthTotalSeconds: 36000,
      stagesCount: 4,
    },
  });

  await prisma.catalogItem.upsert({
    where: { code: 'PATH_GRAVEL' },
    update: {},
    create: {
      code: 'PATH_GRAVEL',
      name: 'Гравийная дорожка',
      kind: 'PATH',
      growthTotalSeconds: 1800,
      stagesCount: 3,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { webQaPairs } from './datasets/part1_web';
import { dbSystemQaPairs } from './datasets/part2_db';
import { aiDataQaPairs } from './datasets/part3_ai';
import { securityNetworkQaPairs } from './datasets/part4_sec';
import { algoSeQaPairs } from './datasets/part5_se';

const prisma = new PrismaClient();

async function main() {
  const existingCount = await prisma.aiKnowledgeBase.count({
    where: { source: 'SEED' },
  });

  if (existingCount >= 500) {
    console.log(`ℹ️ Kho tri thức AI đã có sẵn ${existingCount} câu hỏi mẫu.`);
    return;
  }

  // Xóa bản seed cũ nếu chưa đủ 500 để nạp đồng bộ
  if (existingCount > 0) {
    await prisma.aiKnowledgeBase.deleteMany({ where: { source: 'SEED' } });
  }

  const allPairs = [
    ...webQaPairs,
    ...dbSystemQaPairs,
    ...aiDataQaPairs,
    ...securityNetworkQaPairs,
    ...algoSeQaPairs,
  ];

  await prisma.aiKnowledgeBase.createMany({
    data: allPairs.map((item) => ({
      category: item.category,
      question: item.question,
      answer: item.answer,
      source: 'SEED',
      tokensUsed: 0,
      hitCount: 0,
    })),
  });

  console.log(`✅ Đã nạp thành công ${allPairs.length} câu hỏi & trả lời CNTT vào PostgreSQL!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

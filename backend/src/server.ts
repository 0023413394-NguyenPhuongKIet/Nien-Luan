import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL database');

    try {
      await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS "pg_trgm";');
    } catch (extErr) {
      console.warn('⚠️ Could not enable pg_trgm extension:', extErr);
    }

    app.listen(env.port, () => {
      console.log(`🚀 Server is running at http://localhost:${env.port}`);
      console.log(`📚 Swagger UI: http://localhost:${env.port}/api-docs`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();

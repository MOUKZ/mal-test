import { app } from './app.js';
import { config } from './config/index.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/db.js';

async function main() {
  // Test database connection
  await prisma.$connect();
  logger.info('Database connected');

  app.listen(config.PORT, () => {
    logger.info(`Server running on http://localhost:${config.PORT}`);
  });
}

main().catch((error) => {
  logger.error(error, 'Failed to start server');
  process.exit(1);
});

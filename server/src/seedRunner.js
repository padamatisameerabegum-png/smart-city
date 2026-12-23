import { connectDatabase } from './db/connect.js';
import { seedDatabase } from './services/seed.js';

await connectDatabase();
await seedDatabase({ force: true });
process.exit(0);

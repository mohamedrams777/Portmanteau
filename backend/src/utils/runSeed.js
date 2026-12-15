const { connectDB } = require('../config/db');
const { seedDevelopmentData } = require('../services/seedService');

async function run() {
  await connectDB();
  const result = await seedDevelopmentData();
  console.log('Seed result:', result);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});


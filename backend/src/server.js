const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { initSocket } = require('./sockets/socketManager');
const { seedDevelopmentData } = require('./services/seedService');

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    if (env.nodeEnv !== 'production') {
      await seedDevelopmentData();
    }

    const server = http.createServer(app);
    initSocket(server);

    server.listen(env.port, () => {
      console.log(`AdBridge backend running on http://localhost:${env.port}`);
      console.log(`Swagger docs available at http://localhost:${env.port}/api-docs`);
    });
  } catch (err) {
    console.error('Failed to start AdBridge server:', err.message);
    process.exit(1);
  }
}

startServer();


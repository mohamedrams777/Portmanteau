const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Portmanteau API',
      version: '1.0.0',
      description:
        'REST API documentation for Portmanteau ("where Brand meet Creators") — a professional social networking and brand collaboration platform connecting organizations, influencers, and freelancers.'
    },
    servers: [
      {
        url: `http://localhost:${env.port}/api`,
        description: 'Local Development Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: ['./src/routes/*.js']
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;


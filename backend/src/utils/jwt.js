const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signToken(payload, expiresIn = env.jwtExpiresIn) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = { signToken, verifyToken };


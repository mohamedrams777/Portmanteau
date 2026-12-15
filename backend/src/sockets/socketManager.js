const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const env = require('../config/env');

let ioInstance = null;
const onlineUsers = new Map();

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: [env.clientUrl, 'https://portmanteau-tego.vercel.app', 'http://localhost:4200', 'http://localhost:80'],
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace('Bearer ', '');
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select('_id fullName role status avatarUrl');
      if (!user || user.status === 'suspended') {
        return next(new Error('Unauthorized user'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid socket authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    onlineUsers.set(userId, (onlineUsers.get(userId) || 0) + 1);
    ioInstance.emit('user:presence', { userId, online: true });

    socket.on('conversation:join', async (conversationId) => {
      try {
        const conv = await Conversation.findById(conversationId).select('participants');
        if (conv && conv.participants.some((p) => p.toString() === userId)) {
          socket.join(`conversation:${conversationId}`);
        }
      } catch (_) {
        // Ignore invalid room join
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('typing:start', async ({ conversationId }) => {
      try {
        const conv = await Conversation.findById(conversationId).select('participants');
        if (conv && conv.participants.some((p) => p.toString() === userId)) {
          socket.to(`conversation:${conversationId}`).emit('typing:update', {
            conversationId,
            userId,
            fullName: socket.user.fullName,
            isTyping: true
          });
        }
      } catch (_) {
        // Ignore
      }
    });

    socket.on('typing:stop', async ({ conversationId }) => {
      try {
        const conv = await Conversation.findById(conversationId).select('participants');
        if (conv && conv.participants.some((p) => p.toString() === userId)) {
          socket.to(`conversation:${conversationId}`).emit('typing:update', {
            conversationId,
            userId,
            fullName: socket.user.fullName,
            isTyping: false
          });
        }
      } catch (_) {
        // Ignore
      }
    });

    socket.on('disconnect', () => {
      const count = (onlineUsers.get(userId) || 1) - 1;
      if (count <= 0) {
        onlineUsers.delete(userId);
        ioInstance.emit('user:presence', { userId, online: false });
      } else {
        onlineUsers.set(userId, count);
      }
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
}

function emitToConversation(conversationId, event, payload) {
  if (!ioInstance || !conversationId) return;
  ioInstance.to(`conversation:${conversationId.toString()}`).emit(event, payload);
}

function isUserOnline(userId) {
  return onlineUsers.has(userId.toString());
}

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToConversation,
  isUserOnline
};


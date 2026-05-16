/**
 * Socket.io event handler
 * Manages real-time connections, rooms, and events
 */

const jwt = require('jsonwebtoken');

const connectedUsers = new Map(); // userId -> socketId

module.exports = (io) => {
  // Auth middleware for socket
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.cookie?.split('token=')?.[1];
    
    if (!token) {
      // Allow unauthenticated for public events
      socket.userId = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      socket.userId = null;
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join personal room for targeted events
    if (socket.userId) {
      socket.join(socket.userId.toString());
      connectedUsers.set(socket.userId.toString(), socket.id);
      console.log(`👤 User ${socket.userId} joined personal room`);

      // Notify user of active connection
      socket.emit('connected', {
        message: 'Connected to FitPulse live updates! 🚀',
        timestamp: new Date(),
      });

      // Broadcast online count
      io.emit('usersOnline', { count: connectedUsers.size });
    }

    // ── Workout Events ──────────────────────────────────────────────────────────
    socket.on('startWorkout', (data) => {
      socket.emit('workoutStarted', {
        message: `🏋️ Workout "${data.title}" started!`,
        startTime: new Date(),
      });
    });

    socket.on('workoutProgress', (data) => {
      // Broadcast to same user on other devices
      if (socket.userId) {
        socket.to(socket.userId.toString()).emit('workoutProgress', data);
      }
    });

    // ── Notification Events ─────────────────────────────────────────────────────
    socket.on('requestReminder', ({ message, delay }) => {
      setTimeout(() => {
        socket.emit('reminder', { message, timestamp: new Date() });
      }, delay || 5000);
    });

    // ── Admin Broadcast ─────────────────────────────────────────────────────────
    socket.on('adminBroadcast', (data) => {
      // Only emit if admin (in production verify the role from JWT)
      io.emit('announcement', {
        ...data,
        from: 'Admin',
        timestamp: new Date(),
      });
    });

    // ── Disconnect ──────────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
      if (socket.userId) {
        connectedUsers.delete(socket.userId.toString());
        io.emit('usersOnline', { count: connectedUsers.size });
      }
    });
  });
};

// server/config/websocket.js
const { Server } = require('socket.io');

// Event Contract Constants
const WS_EVENTS = {
  HEARTBEAT_PING: 'hardware:heartbeat:ping',
  HEARTBEAT_PONG: 'hardware:heartbeat:pong',
  PLOTTER_STATUS: 'plotter:status',
  PLOTTER_PROGRESS: 'plotter:progress',
};

const initializeWebSockets = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  const plotterNamespace = io.of('/plotter');

  plotterNamespace.on('connection', (socket) => {
    console.log(`[WebSocket] Client connected: ${socket.id}`);

    // Receive heartbeat ping from ESP32 / Kiosk
    socket.on(WS_EVENTS.HEARTBEAT_PING, (data) => {
      socket.emit(WS_EVENTS.HEARTBEAT_PONG, {
        event: 'PONG',
        timestamp: new Date().toISOString(),
        status: 'ONLINE',
      });
    });

    socket.on('disconnect', () => {
      console.log(`[WebSocket] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

module.exports = { initializeWebSockets, WS_EVENTS };
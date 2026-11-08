// client/src/services/websocketClient.js
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000/plotter';

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnection: true,
});

export const WS_EVENTS = {
  HEARTBEAT_PING: 'hardware:heartbeat:ping',
  HEARTBEAT_PONG: 'hardware:heartbeat:pong',
  PLOTTER_STATUS: 'plotter:status',
  PLOTTER_PROGRESS: 'plotter:progress',
};
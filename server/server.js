// require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const { initializeWebSockets } = require('./config/websocket');

// Route handlers
const audioRoutes = require('./routes/api/audio');
const transliterateRoutes = require('./routes/api/transliterate');
const prosodyRoutes = require('./routes/api/prosody');

const app = express();
const server = http.createServer(app);

// Core Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount API Route Paths
app.use('/api/audio', audioRoutes);
app.use('/api/transcribe', transliterateRoutes);
app.use('/api/prosody', prosodyRoutes);

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'online', timestamp: new Date() });
});

// Initialize Socket.io WebSockets
initializeWebSockets(server);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`[B.A.K.A.S. Backend] Server running on http://localhost:${PORT}/api/health`);
});

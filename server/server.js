const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Check Route
app.get('/api/test', (req, res) => {
  res.status(200).json({ status: 'OK', system: 'B.A.K.A.S. Backend Online' });
});

app.listen(PORT, () => {
  console.log(`[B.A.K.A.S. Backend] Server running on port ${PORT}`);
});
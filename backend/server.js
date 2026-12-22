const express = require('express');
const cors = require('cors');
require('dotenv').config({ override: true });

const app = express();

// Middleware
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(',').map(s => s.trim()) } : {}));
app.use('/api/translate', express.json({ limit: '96kb' }), require('./routes/translateRoutes'));
app.use('/api/safety/reports', express.json({ limit: '220kb' }), (error, req, res, next) => {
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'The report or photo is too large.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Could not read the report.' });
  next(error);
});
app.use(express.json({ limit: '16kb' }));

// Track MongoDB connection state globally
global.mongoConnected = false;

// Try to connect to MongoDB only if URI is set
const MONGODB_URI = process.env.MONGODB_URI;
let mongoReady = Promise.resolve();

if (MONGODB_URI) {
  try {
    const mongoose = require('mongoose');
    mongoose.set('strictQuery', false);
    mongoose.set('bufferCommands', false);

    mongoReady = mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000
    })
      .then(() => {
        console.log('✅ MongoDB connected successfully');
        global.mongoConnected = true;
      })
      .catch(async (err) => {
        console.warn('⚠️  MongoDB connection failed:', err.message);
        console.warn('⚠️  Using JSON file-based storage for users instead');
        global.mongoConnected = false;
        try {
          // Don't remove listeners to avoid unhandled 'error' events
          await mongoose.disconnect();
        } catch (e) { }
      });

    mongoose.connection.on('error', (err) => {
      console.warn('⚠️  MongoDB error:', err.message);
      global.mongoConnected = false;
    });
  } catch (e) {
    console.warn('⚠️  MongoDB setup failed:', e.message);
  }
} else {
  console.warn('⚠️  MONGODB_URI not set - using JSON file-based storage for users');
}

// Import Routes
const fortRoutes = require('./routes/forts');
const authRoutes = require('./routes/authRoutes');
const agentRoutes = require('./routes/agentRoutes');
const chatRoutes = require('./routes/chatRoutes');
const safetyRoutes = require('./routes/safetyRoutes');

// Wait for MongoDB connection attempt before handling auth requests
app.use('/api/auth', async (req, res, next) => {
  try { await mongoReady; } catch (e) { }
  next();
});

// Use Routes
app.use('/api/treks', require('./routes/guardian').router);
app.use('/api/forts', fortRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/bahirji', require('./bahirji/router'));
app.use('/api/safety', safetyRoutes);
app.use('/api/sentinel', require('./routes/sentinel').router);

app.get(['/', '/api/health'], (req, res) => {
  res.json({ message: 'MahaFort API - Running', mongoConnected: global.mongoConnected });
});

// Start server
const PORT = process.env.PORT || 5000;
if (require.main === module) app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📁 Using JSON file storage for fort data`);
});
module.exports = app;

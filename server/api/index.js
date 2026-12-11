require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const app = require('../src/app');
const connectDB = require('../src/config/db');
const { isAllowedOrigin } = require('../src/config/cors');

let connectionPromise;

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;

  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
}

module.exports = async function handler(req, res) {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (!connectionPromise) {
    connectionPromise = connectDB();
  }

  try {
    await connectionPromise;
    return app(req, res);
  } catch (error) {
    connectionPromise = undefined;
    return res.status(500).json({
      message: 'Database connection failed',
      error: error.message,
    });
  }
};

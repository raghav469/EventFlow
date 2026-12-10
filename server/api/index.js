require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const app = require('../src/app');
const connectDB = require('../src/config/db');

let connectionPromise;

module.exports = async function handler(req, res) {
  if (!connectionPromise) {
    connectionPromise = connectDB();
  }

  try {
    await connectionPromise;
    return app(req, res);
  } catch (error) {
    res.status(500).json({
      message: 'Database connection failed',
      error: error.message,
    });
  }
};

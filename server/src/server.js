require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`EventFlow API running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Unable to start API:', err.message);
    process.exit(1);
  });

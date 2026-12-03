require('dotenv').config();
const { validateEnv } = require('./src/config/env');

validateEnv();

const app = require('./src/app');
const connectDB = require('./src/config/db');

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`[server] running on port ${PORT} in ${process.env.NODE_ENV} mode`);
      });
    })
    .catch((err) => {
      console.error('[server] failed to start:', err.message);
      process.exit(1);
    });
}

module.exports = app;

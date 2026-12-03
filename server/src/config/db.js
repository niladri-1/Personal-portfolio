const mongoose = require('mongoose');

mongoose.set('strictQuery', true);

const cache = global.__portfolioMongo || (global.__portfolioMongo = { promise: null });

mongoose.connection.on('disconnected', () => {
  cache.promise = null;
});

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
      })
      .then((m) => {
        console.log(`[db] MongoDB connected: ${m.connection.host}`);
        return m.connection;
      })
      .catch((err) => {
        cache.promise = null;
        console.error('[db] connection failed:', err.message);
        throw err;
      });
  }

  return cache.promise;
};

module.exports = connectDB;

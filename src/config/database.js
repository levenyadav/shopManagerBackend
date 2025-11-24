const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const { MONGODB_URI, MONGODB_USE_MEMORY, NODE_ENV } = require('./environment');
let mongod;

const connectDB = async () => {
  try {
    let uri = MONGODB_URI;
    if (MONGODB_USE_MEMORY) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const dbPath = path.resolve(__dirname, '../../.tmp/mongo-mem');
      try { fs.mkdirSync(dbPath, { recursive: true }); } catch (_) {}
      mongod = await MongoMemoryServer.create({
        instance: { dbPath, storageEngine: 'wiredTiger' }
      });
      uri = mongod.getUri();
      console.log('Using in-memory MongoDB at', uri);
    }

    const conn = await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);

    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB connection error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected');
    });

  } catch (error) {
    console.error(`Error: ${error.message}`);
    if (!MONGODB_USE_MEMORY && NODE_ENV === 'development') {
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const dbPath = path.resolve(__dirname, '../../.tmp/mongo-mem');
        try { fs.mkdirSync(dbPath, { recursive: true }); } catch (_) {}
        mongod = await MongoMemoryServer.create({
          instance: { dbPath, storageEngine: 'wiredTiger' }
        });
        const uri = mongod.getUri();
        console.log('Falling back to in-memory MongoDB at', uri);
        const conn = await mongoose.connect(uri, {
          useNewUrlParser: true,
          useUnifiedTopology: true
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return;
      } catch (memErr) {
        console.error(`In-memory MongoDB failed: ${memErr.message}`);
      }
    }
    process.exit(1);
  }
};

module.exports = connectDB;

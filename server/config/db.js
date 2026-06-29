// config/db.js
// WHY: Separating DB connection into its own file is clean architecture.
// index.js stays clean and only handles app setup.
// If you ever switch from MongoDB to another DB, you only change this file.

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1); // Stop the server if DB fails — no point running without data
  }
};

module.exports = connectDB;

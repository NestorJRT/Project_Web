const mongoose = require("mongoose");
const CheckIn = require("../models/CheckIn");

// Reuse the same connection when several requests arrive together (needed on Vercel).
let databaseConnection;

function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }
  if (!databaseConnection) {
    databaseConnection = mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000
    }).then(function () {
      return CheckIn.init();
    }).catch(function (error) {
      databaseConnection = null; // Allow the next request to try again.
      throw error;
    });
  }
  return databaseConnection;
}

module.exports = { connectDatabase };

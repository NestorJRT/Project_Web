const mongoose = require("mongoose");

// One shared demo record per calendar date. The routes validate the data first.
const checkInSchema = new mongoose.Schema({
  date: { type: String, required: true, unique: true, trim: true },
  sleepHours: { type: Number, default: null, min: 0, max: 24 },
  waterGlasses: { type: Number, default: null, min: 0, max: 100 },
  movementMinutes: { type: Number, default: null, min: 0, max: 1440 },
  mood: { type: String, enum: [null, "Low", "Okay", "Good", "Great"], default: null },
  mission: { type: String, enum: [null, "sleep", "water", "movement"], default: null },
  missionCompleted: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model("CheckIn", checkInSchema);

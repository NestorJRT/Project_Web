const express = require("express");
const CheckIn = require("../models/CheckIn");
const { connectDatabase } = require("../config/db");
const { isValidDate, readCheckIn, validateCheckIn } = require("../utils/validation");

const router = express.Router();
const dateError = "Date must be a real date in YYYY-MM-DD format";

// Wait for MongoDB before any check-in route runs.
router.use(async function (req, res, next) {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    res.status(503).json({ error: "Database unavailable. Please try again shortly." });
  }
});

// Reject JSON arrays and empty bodies before reading their fields.
router.use(function (req, res, next) {
  if (req.method === "POST" || req.method === "PUT") {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Body must be a JSON object" });
    }
  }
  next();
});

// Move a YYYY-MM-DD date some days forward or back.
function addDays(date, amount) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + amount);
  return day.toISOString().slice(0, 10);
}

// Count how many of the four habits have a value.
function countHabits(checkIn) {
  let count = 0;
  if (checkIn.sleepHours !== null) count++;
  if (checkIn.waterGlasses !== null) count++;
  if (checkIn.movementMinutes !== null) count++;
  if (checkIn.mood !== null) count++;
  return count;
}

// Average one field using only the days that have a value. Empty days are not zero.
function averageFor(checkIns, field) {
  let total = 0;
  let count = 0;
  for (const checkIn of checkIns) {
    if (checkIn[field] !== null) {
      total += checkIn[field];
      count++;
    }
  }
  if (count === 0) return { average: null, days: 0 };
  return { average: Number((total / count).toFixed(1)), days: count };
}

// GET /api/check-ins -> all shared demo records, newest date first.
router.get("/", async function (req, res, next) {
  try {
    const checkIns = await CheckIn.find().sort({ date: -1 });
    res.json(checkIns);
  } catch (error) {
    next(error);
  }
});

// GET /api/check-ins/summary?date=YYYY-MM-DD -> the seven calendar days ending on that date.
router.get("/summary", async function (req, res, next) {
  const endDate = req.query.date;
  if (!isValidDate(endDate)) return res.status(400).json({ error: dateError });
  const startDate = addDays(endDate, -6);
  try {
    // YYYY-MM-DD strings sort like dates, so MongoDB can use a simple range.
    const checkIns = await CheckIn.find({ date: { $gte: startDate, $lte: endDate } });

    const days = [];
    for (let offset = 0; offset < 7; offset++) {
      const date = addDays(startDate, offset);
      const checkIn = checkIns.find(function (record) {
        return record.date === date;
      });
      days.push({ date: date, habits: checkIn ? countHabits(checkIn) : 0 });
    }

    const moodCounts = {};
    let moodDays = 0;
    for (const checkIn of checkIns) {
      if (checkIn.mood !== null) {
        moodDays++;
        moodCounts[checkIn.mood] = (moodCounts[checkIn.mood] || 0) + 1;
      }
    }
    // Keep every mood that ties for the highest count.
    let maxMood = 0;
    let commonMoods = [];
    for (const mood in moodCounts) {
      if (moodCounts[mood] > maxMood) {
        maxMood = moodCounts[mood];
        commonMoods = [mood];
      } else if (moodCounts[mood] === maxMood) {
        commonMoods.push(mood);
      }
    }

    res.json({
      startDate: startDate,
      endDate: endDate,
      days: days,
      sleep: averageFor(checkIns, "sleepHours"),
      water: averageFor(checkIns, "waterGlasses"),
      movement: averageFor(checkIns, "movementMinutes"),
      mood: { common: commonMoods, days: moodDays }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/check-ins/2026-12-02 -> one record by its calendar date.
router.get("/:date", async function (req, res, next) {
  if (!isValidDate(req.params.date)) return res.status(400).json({ error: dateError });
  try {
    const checkIn = await CheckIn.findOne({ date: req.params.date });
    if (!checkIn) return res.status(404).json({ error: "Check-in not found" });
    res.json(checkIn);
  } catch (error) {
    next(error);
  }
});

// POST /api/check-ins -> create a record after validating its date and habits.
router.post("/", async function (req, res, next) {
  if (!isValidDate(req.body.date)) return res.status(400).json({ error: dateError });
  const data = readCheckIn(req.body);
  const errorMessage = validateCheckIn(data);
  if (errorMessage) return res.status(400).json({ error: errorMessage });
  data.date = req.body.date;
  try {
    const checkIn = await CheckIn.create(data);
    res.status(201).json(checkIn);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "A check-in already exists for this date" });
    next(error);
  }
});

// PUT /api/check-ins/2026-12-02 -> replace the editable values; a new mission resets completion.
router.put("/:date", async function (req, res, next) {
  if (!isValidDate(req.params.date)) return res.status(400).json({ error: dateError });
  const data = readCheckIn(req.body);
  const errorMessage = validateCheckIn(data);
  if (errorMessage) return res.status(400).json({ error: errorMessage });
  try {
    const checkIn = await CheckIn.findOne({ date: req.params.date });
    if (!checkIn) return res.status(404).json({ error: "Check-in not found" });
    if (checkIn.mission !== data.mission) data.missionCompleted = false;
    checkIn.sleepHours = data.sleepHours;
    checkIn.waterGlasses = data.waterGlasses;
    checkIn.movementMinutes = data.movementMinutes;
    checkIn.mood = data.mood;
    checkIn.mission = data.mission;
    checkIn.missionCompleted = data.missionCompleted;
    await checkIn.save();
    res.json(checkIn);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/check-ins/2026-12-02 -> remove one existing record.
router.delete("/:date", async function (req, res, next) {
  if (!isValidDate(req.params.date)) return res.status(400).json({ error: dateError });
  try {
    const checkIn = await CheckIn.findOneAndDelete({ date: req.params.date });
    if (!checkIn) return res.status(404).json({ error: "Check-in not found" });
    res.json({ message: "Check-in deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

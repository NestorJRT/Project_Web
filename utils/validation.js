const moodOptions = ["Low", "Okay", "Good", "Great"];
const missionOptions = ["sleep", "water", "movement"];

// Check that the date has the YYYY-MM-DD shape and is a real calendar day.
function isValidDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split("-").map(Number);
  if (month < 1 || month > 12) return false;
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= daysInMonth[month - 1];
}

// Empty optional fields become null. Only these fields can be saved.
function readCheckIn(body) {
  return {
    sleepHours: body.sleepHours ?? null,
    waterGlasses: body.waterGlasses ?? null,
    movementMinutes: body.movementMinutes ?? null,
    mood: body.mood === "" ? null : body.mood ?? null,
    mission: body.mission === "" ? null : body.mission ?? null,
    missionCompleted: body.missionCompleted === undefined ? false : body.missionCompleted
  };
}

// Return an error message, or an empty string when the habits are valid.
function validateCheckIn(data) {
  if (data.sleepHours !== null) {
    if (typeof data.sleepHours !== "number" || !Number.isFinite(data.sleepHours) || data.sleepHours < 0 || data.sleepHours > 24) {
      return "Sleep must be a number between 0 and 24";
    }
  }

  if (data.waterGlasses !== null) {
    if (!Number.isInteger(data.waterGlasses) || data.waterGlasses < 0 || data.waterGlasses > 100) {
      return "Water must be a whole number between 0 and 100";
    }
  }

  if (data.movementMinutes !== null) {
    if (!Number.isInteger(data.movementMinutes) || data.movementMinutes < 0 || data.movementMinutes > 1440) {
      return "Movement must be a whole number between 0 and 1440";
    }
  }

  if (data.mood !== null && !moodOptions.includes(data.mood)) {
    return "Mood is not valid";
  }
  if (data.mission !== null && !missionOptions.includes(data.mission)) {
    return "Mission is not valid";
  }
  if (data.sleepHours === null && data.waterGlasses === null && data.movementMinutes === null && data.mood === null) {
    return "Record at least one habit";
  }
  if (typeof data.missionCompleted !== "boolean") {
    return "missionCompleted must be true or false";
  }
  if (data.missionCompleted && data.mission === null) {
    return "Choose a mission before completing it";
  }
  return "";
}

module.exports = { isValidDate, readCheckIn, validateCheckIn };

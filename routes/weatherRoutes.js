const express = require("express");
const axios = require("axios");

const router = express.Router();

// Open-Meteo is free for student projects and does not need an API key.
// Coordinates of Guadalajara, where the UP campus is.
const weatherUrl = "https://api.open-meteo.com/v1/forecast";
const latitude = 20.67;
const longitude = -103.35;

// Turn the WMO weather code into a short description.
function describeWeather(code) {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorm";
}

// Drizzle, rain, showers and storms are not good for an outdoor walk.
function isRainy(code) {
  return (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
}

// GET /api/weather -> today's weather and a movement suggestion.
router.get("/", async function (req, res) {
  try {
    const response = await axios.get(weatherUrl, {
      params: {
        latitude: latitude,
        longitude: longitude,
        current: "temperature_2m,weather_code",
        daily: "sunrise,sunset",
        timezone: "America/Mexico_City",
        forecast_days: 1
      },
      timeout: 8000
    });
    const current = response.data.current;
    const daily = response.data.daily;
    const rainy = isRainy(current.weather_code);

    let suggestion = "Good weather for a 10-minute walk outside.";
    if (rainy) suggestion = "It may rain: try 10 minutes of stretching at home.";
    else if (current.temperature_2m >= 30) suggestion = "It is hot: walk in the shade and drink extra water.";

    res.json({
      city: "Guadalajara",
      temperature: current.temperature_2m,
      description: describeWeather(current.weather_code),
      rainy: rainy,
      sunrise: daily.sunrise[0].slice(11),
      sunset: daily.sunset[0].slice(11),
      suggestion: suggestion
    });
  } catch (error) {
    // The page still works without the weather, so answer with a clear message.
    console.error("Weather request failed:", error.message);
    res.status(502).json({ error: "Weather service unavailable right now" });
  }
});

module.exports = router;

require("dotenv").config();
const express = require("express");
const path = require("path");
const checkInRoutes = require("./routes/checkInRoutes");
const weatherRoutes = require("./routes/weatherRoutes");
const { notFound, errorHandler } = require("./middlewares/errorMiddleware");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// API routes. Only the check-in routes need MongoDB.
app.use("/api/check-ins", checkInRoutes);
app.use("/api/weather", weatherRoutes);

// These two go last: unknown routes first, then errors.
app.use(notFound);
app.use(errorHandler);

// Vercel uses this exported app. npm start still starts a local server.
module.exports = app;

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, function () {
    console.log("Nappy is running on port " + port);
  });
}

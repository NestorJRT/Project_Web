# Nappy shared classroom demo

**Live site:** https://project-web-orpin-pi.vercel.app

Nappy is a small student project for recording daily sleep, water, movement, and mood (SDG 3: Good Health and Well-Being). This beta uses fictional demo data. There are no accounts: every visitor sees, edits, and deletes the same check-ins. Do not enter personal information.

Team: Néstor Ramírez and Álvaro Pérez.

## What it does

- Daily check-in form that saves to MongoDB Atlas, with history, edit and delete.
- Dashboard with tracking progress (25 points for each of the four habits recorded; it measures how complete the entry is, not health).
- Weekly summary calculated on the server: averages, days recorded, most common mood and a seven-day bar chart.
- Missions saved with each day's check-in.
- Today's weather in Guadalajara from the Open-Meteo API, with a movement suggestion.

## Project structure

```text
server.js                       # Creates the app, mounts the routes, exports it for Vercel
config/db.js                    # Shared MongoDB connection
models/CheckIn.js               # Mongoose schema (one record per date, with timestamps)
routes/checkInRoutes.js         # Check-in CRUD and weekly summary
routes/weatherRoutes.js         # Open-Meteo weather (third-party API)
utils/validation.js             # Date and habit validation
middlewares/errorMiddleware.js  # 404 and error responses
public/                         # index.html, css/styles.css, js/script.js
```

## Run locally

Use Node.js 24 LTS and npm. Install the dependencies, copy `.env.example` to `.env`, then set `MONGODB_URI` to a MongoDB connection string you control. Keep the real connection string in `.env`; do not commit it. `PORT` is optional and defaults to 3000.

```sh
npm install
npm start
```

Open `http://localhost:3000`. The page loads on its own. Check-in routes wait for the shared MongoDB connection; if it fails, they return 503 and the next request tries again. The weather route does not need the database.

## API

All successful responses are JSON. Errors use `{"error":"Readable message"}`.

| Method | Route | Result |
| --- | --- | --- |
| GET | `/api/check-ins` | All entries, newest date first; empty database returns `[]`. |
| GET | `/api/check-ins/summary?date=YYYY-MM-DD` | Summary of the seven calendar days ending on that date. |
| GET | `/api/check-ins/:date` | One entry, or 404 if it does not exist. |
| POST | `/api/check-ins` | Creates an entry and returns 201. The JSON body includes `date`. |
| PUT | `/api/check-ins/:date` | Replaces the editable fields for an existing date; omitted optional fields become null. |
| DELETE | `/api/check-ins/:date` | Removes an entry and returns `{"message":"Check-in deleted"}`. |
| GET | `/api/weather` | Today's temperature, description, sunrise, sunset and a suggestion. 502 if Open-Meteo fails. |

Example POST body:

```json
{
  "date": "2026-10-22",
  "sleepHours": 7.5,
  "waterGlasses": 5,
  "movementMinutes": 30,
  "mood": "Good",
  "mission": "water",
  "missionCompleted": false
}
```

For PUT, send the same fields without `date`. Use null for an empty optional field. At least one habit must be present, including mood alone; 0 counts as a recorded value. Sleep must be 0–24, water 0–100 whole glasses, movement 0–1440 whole minutes. Mood is `Low`, `Okay`, `Good`, `Great`, or null. Mission is `sleep`, `water`, `movement`, or null. Invalid input is 400, duplicate dates are 409, and missing records are 404.

Example summary response (shortened):

```json
{
  "startDate": "2026-10-19",
  "endDate": "2026-10-25",
  "days": [{ "date": "2026-10-23", "habits": 4 }],
  "sleep": { "average": 7, "days": 1 },
  "water": { "average": 5, "days": 1 },
  "movement": { "average": 30, "days": 1 },
  "mood": { "common": ["Good"], "days": 1 }
}
```

## How the page saves data

The form converts empty number inputs to null and calls `fetch`. Express validates the JSON in `utils/validation.js`, and the route uses the Mongoose `CheckIn` model. MongoDB stores one record per date. After a change, the page reloads the records and asks the server for the weekly summary. Days without data are not counted as zero.

## Third-party API

`/api/weather` calls [Open-Meteo](https://open-meteo.com/) from the server with axios. It is free for non-commercial and educational use and does not need an API key. The route asks for the current temperature, the weather code, and today's sunrise and sunset. If it rains, it suggests stretching at home; otherwise, a short walk. If Open-Meteo does not answer within 8 seconds, the route returns 502 and the rest of the page keeps working.

## Deployment (Vercel + MongoDB Atlas)

- The GitHub repository is connected to Vercel, which deploys every push to `main`.
- Vercel uses the app exported in `server.js` (`module.exports = app`), and `npm start` is only for local use.
- `MONGODB_URI` is set in Vercel under Project Settings → Environment Variables.
- Atlas network access allows `0.0.0.0/0` because Vercel does not have a fixed IP address.
- The free Atlas cluster can pause after a long time without use. If the API answers 503, resume the cluster in Atlas.

## Reading the backend in class

- `server.js` only creates the app and connects the pieces, in this order: JSON reader, static files, API routes, 404 and errors.
- `config/db.js` keeps one shared connection promise, so simultaneous requests wait for the same connection instead of opening several.
- `readCheckIn` builds an object with only the six editable fields. `?? null` means that an omitted or null optional value stays null.
- `validateCheckIn` checks each habit with if statements and returns an error message, or an empty string when the data is valid.
- In `checkInRoutes.js`, `/summary` is declared before `/:date`. Otherwise Express would read the word "summary" as a date.
- The summary uses a MongoDB range query (`$gte` / `$lte`). YYYY-MM-DD strings sort like dates.

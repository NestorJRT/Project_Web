# Team AI Prompt & Audit Log

**Project Name:** Nappy  
**Team Members:** Nestor Ramirez, Alvaro Perez  
**SDG Goal Target:** SDG 3 — Good Health and Well-Being

---

## Backend Upgrade Log Entry

### 1. High-Level Goal

After the beta review, our professor asked us to organize the backend better, improve the MongoDB part, and add a third-party API. We split the work: Alvaro took the backend upgrade, and Nestor took the UI redesign. This entry covers the backend part.

### 2. The Interaction Log

**AI Tool Used:** Claude Code

**Context and Prompts:** We gave Claude Code the professor's feedback and asked it to help us apply the backend changes he requested. Alvaro gave it the direction to follow: how to organize the folders and which code should go in each one. We asked it to keep our existing code and logic almost the same and only help us follow this new structure.

**What the AI Generated:** Claude Code helped us reorganize the backend faster:
- It moved the code that was all in `server.js` into separate folders for the database connection, the routes, the validation, and the error handling.
- It also added a weekly summary route that reads from MongoDB.
- It added a route that connects to a third-party weather API, Open-Meteo.

### 3. The Human Audit & Modifications

Alvaro checked that the MongoDB database was running correctly and researched the weather API with Claude Code before adding it to the project. After the changes, we ran tests on every route. When all the tests passed, Alvaro also tested the page manually and confirmed that the backend upgrade was complete.

### 4. Integration & Learnings

The backend is now easier to read and evaluate. `server.js` only connects the parts of the app, and each file has one job. We learned that separating the code makes it easier to find errors and to explain each part, and that testing after every change helps us confirm that nothing broke.

### 5. Oral Defense Self-Check

- [ ] We can explain every single line of this code.
- [ ] We understand how the new folders and routes connect with each other.
- [ ] We know where each part of the backend is located in our repository.

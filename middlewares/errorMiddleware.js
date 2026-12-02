// Return a JSON 404 for unknown API paths and normal site paths.
function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

// Handle malformed JSON and unexpected server errors without exposing details.
function errorHandler(error, req, res, next) {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Request body contains invalid JSON" });
  }
  console.error("Request failed:", error.message);
  res.status(500).json({ error: "Something went wrong. Please try again." });
}

module.exports = { notFound, errorHandler };

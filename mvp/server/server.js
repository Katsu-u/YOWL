const path = require("path");
const express = require("express");

const postsRouter = require("./routes/posts.routes");
const familiesRouter = require("./routes/families.routes");
const activityRouter = require("./routes/activity.routes");

const app = express();

app.use(express.json({ limit: "1mb" }));

// CORS simple (utile si tu testes front/back séparés)
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// =====================
// Serve uploaded images
// =====================
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// API
app.use("/api/posts", postsRouter);
app.use("/api/families", familiesRouter);
app.use("/api/activity", activityRouter);

// =====================
// Serve frontend (mvp/)
// =====================
const frontPath = path.join(process.cwd(), "mvp");
console.log("📁 Frontend served from:", frontPath);

app.use(express.static(frontPath));

// Home => index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(frontPath, "index.html"));
});

// =====================
// Start server
// =====================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Backend running on http://localhost:${PORT}`));
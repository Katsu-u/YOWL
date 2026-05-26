// server/routes/families.routes.js
const express = require("express");
const { readJson, writeJson, uid } = require("../utils/jsonStore");

const router = express.Router();
const FILE = "families.json";
const ACTIVITY_FILE = "activity.json";

// helper
function ensureArray(v) {
  return Array.isArray(v) ? v : [];
}

router.get("/", (req, res) => {
  res.json(readJson(FILE));
});

router.get("/:id", (req, res) => {
  const families = readJson(FILE);
  const fam = families.find(f => f.id === req.params.id);
  if (!fam) return res.status(404).json({ error: "Famille introuvable" });
  res.json(fam);
});

router.get("/:id/messages", (req, res) => {
  const families = readJson(FILE);
  const fam = families.find(f => f.id === req.params.id);
  if (!fam) return res.status(404).json({ error: "Famille introuvable" });
  res.json(ensureArray(fam.messages));
});

router.post("/:id/messages", (req, res) => {
  const { author, text, deviceId } = req.body || {};
  if (!text || !text.trim()) return res.status(400).json({ error: "text est requis" });
  if (!author || !author.trim()) return res.status(400).json({ error: "author est requis" });

  const families = readJson(FILE);
  const fam = families.find(f => f.id === req.params.id);
  if (!fam) return res.status(404).json({ error: "Famille introuvable" });

  const msg = {
    id: uid(),
    author: author.trim(),
    text: text.trim(),
    deviceId: deviceId || null,
    createdAt: Date.now()
  };

  fam.messages = ensureArray(fam.messages);
  fam.messages.push(msg);

  fam.lastMessageAt = msg.createdAt;

  writeJson(FILE, families);

  const activities = readJson(ACTIVITY_FILE);
  activities.push({
    id: uid(),
    type: "family_message",
    familyId: fam.id,
    familyName: fam.name,
    author: msg.author,
    text: msg.text.slice(0, 80),
    createdAt: msg.createdAt
  });
  writeJson(ACTIVITY_FILE, activities);

  res.status(201).json(msg);
});

module.exports = router;

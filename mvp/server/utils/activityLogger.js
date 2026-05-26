const { readJson, writeJson, uid } = require("./jsonStore");

const FILE = "activity.json";

function logActivity({ type, actor = "Quelqu’un", text = "", meta = {} }) {
  const items = readJson(FILE);

  const entry = {
    id: uid(),
    type,           // "post" | "like" | "comment" | "family"
    actor,
    text,
    meta,
    createdAt: Date.now(),
  };

  items.push(entry);

  // garde seulement les 200 dernières activités (MVP)
  const trimmed = items.slice(-200);
  writeJson(FILE, trimmed);

  return entry;
}

module.exports = { logActivity };
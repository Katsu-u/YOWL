const fs = require("fs");
const path = require("path");

function filePath(name) {
  return path.join(__dirname, "..", "data", name);
}

function readJson(name) {
  const p = filePath(name);
  if (!fs.existsSync(p)) return [];
  const raw = fs.readFileSync(p, "utf-8");
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeJson(name, data) {
  const p = filePath(name);
  fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf-8");
}

function uid() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

module.exports = { readJson, writeJson, uid };
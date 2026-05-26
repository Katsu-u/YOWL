// server/routes/activity.routes.js
const express = require("express");
const { readJson } = require("../utils/jsonStore");

const router = express.Router();

const ACTIVITY_FILE = "activity.json";
const FAMILIES_FILE = "families.json";
const POSTS_FILE = "posts.json";

function pickAuthor(ev, fallback = "Anonyme") {
  return (
    (ev.author && String(ev.author).trim()) ||
    (ev.actor && String(ev.actor).trim()) ||
    (ev.from && String(ev.from).trim()) ||
    (ev.meta?.author && String(ev.meta.author).trim()) ||
    fallback
  );
}

router.get("/", (req, res) => {
  const activity = readJson(ACTIVITY_FILE);
  const families = readJson(FAMILIES_FILE);
  const posts = readJson(POSTS_FILE);

  const fixed = (Array.isArray(activity) ? activity : []).map((ev) => {
    const type = ev?.type || "activity";

    // ===== FAMILY CHAT MESSAGE =====
    if (type === "family_message") {
      const familyId = ev.familyId || ev.meta?.familyId || null;
      const fam = familyId ? families.find((f) => f.id === familyId) : null;

      return {
        ...ev,
        familyId,
        familyName: ev.familyName || ev.meta?.familyName || fam?.name || "Famille",
        author: pickAuthor(ev, "Quelqu’un"),
        text: ev.text || ev.meta?.text || ev.message || "",
      };
    }

    // ===== POSTS EVENTS =====
    if (type === "post_like" || type === "post_comment" || type === "post_created") {
      const postId = ev.postId || ev.meta?.postId || null;
      const post = postId ? posts.find((p) => p.id === postId) : null;

      return {
        ...ev,
        postId,
        postAuthor: ev.postAuthor || ev.meta?.postAuthor || post?.author || "Anonyme",
        postText:
          ev.postText ||
          ev.meta?.postText ||
          (post?.text ? String(post.text).slice(0, 80) : ""),
        author: pickAuthor(ev, "Anonyme"),
        commentText: ev.commentText || ev.meta?.commentText || ev.text || "",
      };
    }

    // ===== FALLBACK GENERIC =====
    return {
      ...ev,
      author: pickAuthor(ev, pickAuthor(ev, "Anonyme")),
    };
  });

  fixed.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  res.json(fixed);
});

module.exports = router;

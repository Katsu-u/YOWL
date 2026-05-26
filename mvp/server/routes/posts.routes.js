const express = require("express");
const { readJson, writeJson, uid } = require("../utils/jsonStore");

const upload = require("../middleware/upload");
const { logActivity } = require("../utils/activityLogger");

const router = express.Router();
const FILE = "posts.json";

/**
 * GET /api/posts
 */
router.get("/", (req, res) => {
  const posts = readJson(FILE);
  posts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  res.json(posts);
});

/**
 * POST /api/posts
 */
router.post("/", upload.single("image"), (req, res) => {
  const { author: authorRaw, text: textRaw } = req.body || {};

  const author = String(authorRaw || "").trim();
  const text = String(textRaw || "").trim();

  if (!author || !text) {
    return res.status(400).json({ error: "author et text sont requis" });
  }

  const posts = readJson(FILE);
  const now = Date.now();

  const newPost = {
    id: uid(),
    author,
    text,
    imageUrl: req.file ? `/uploads/${req.file.filename}` : "",
    likes: 0,
    likedBy: [],
    comments: 0,
    commentsList: [],
    createdAt: now
  };

  posts.push(newPost);
  writeJson(FILE, posts);
  logActivity({
    type: "post_created",
    actor: newPost.author,
    text: "a publié un nouveau post",
    meta: {
      postId: newPost.id,
      postAuthor: newPost.author,
      postText: newPost.text.slice(0, 80)
    }
  });
  res.status(201).json(newPost);
});

/**
 * POST /api/posts/:id/like
 */
router.post("/:id/like", (req, res) => {
  const deviceId = req.header("X-Device-Id");
  if (!deviceId) {
    return res.status(400).json({ error: "Missing X-Device-Id" });
  }

  const posts = readJson(FILE);
  const post = posts.find(p => p.id === req.params.id);
  if (!post) {
    return res.status(404).json({ error: "Post introuvable" });
  }

  post.likedBy = post.likedBy || [];

  if (post.likedBy.includes(deviceId)) {
    return res.status(409).json({
      error: "Déjà liké",
      id: post.id,
      likes: post.likes ?? 0
    });
  }

  post.likedBy.push(deviceId);
  post.likes = (post.likes ?? 0) + 1;
  const actorName = String(
    req.header("X-Name") || req.header("X-User-Name") || "Anonyme"
  ).trim() || "Anonyme";

  logActivity({
    type: "post_like",
    actor: actorName,
    text: `a liké le post de ${post.author}`,
    meta: {
      postId: post.id,
      postAuthor: post.author,
      postText: String(post.text || "").slice(0, 80)
    }
  });
  writeJson(FILE, posts);
  res.json({ id: post.id, likes: post.likes });
});

/**
 * POST /api/posts/:id/comment
 */
router.post("/:id/comment", (req, res) => {
  const { text, author } = req.body || {};
  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: "text est requis" });
  }

  const posts = readJson(FILE);
  const post = posts.find(p => p.id === req.params.id);
  if (!post) {
    return res.status(404).json({ error: "Post introuvable" });
  }

  post.commentsList = post.commentsList || [];

  const comment = {
    id: uid(),
    author: author && String(author).trim() ? String(author).trim() : "Anonyme",
    text: String(text).trim(),
    createdAt: Date.now()
  };

  post.commentsList.push(comment);
  post.comments = post.commentsList.length;
  logActivity({
    type: "post_comment",
    actor: comment.author,
    text: `a commenté le post de ${post.author}`,
    meta: {
      postId: post.id,
      postAuthor: post.author,
      postText: String(post.text || "").slice(0, 80),
      commentId: comment.id,
      commentText: comment.text.slice(0, 80)
    }
  });
  writeJson(FILE, posts);
  res.status(201).json({
    id: post.id,
    comments: post.comments,
    comment
  });
});

/**
 * GET /api/posts/:id/comments
 */
router.get("/:id/comments", (req, res) => {
  const posts = readJson(FILE);
  const post = posts.find(p => p.id === req.params.id);
  if (!post) {
    return res.status(404).json({ error: "Post introuvable" });
  }

  res.json(post.commentsList || []);
});

module.exports = router;

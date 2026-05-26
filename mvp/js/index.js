function getDeviceId() {
  let id = localStorage.getItem("daagram_device_id");
  if (!id) {
    id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    localStorage.setItem("daagram_device_id", id);
  }
  return id;
}


const DEVICE_ID = getDeviceId();

// ================= THEME (personas) =================
function setTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  localStorage.setItem("daagram_theme", theme);
}

function getTheme() {
  return localStorage.getItem("daagram_theme") || "sofia";
}

setTheme(getTheme());

const themeBtn = document.getElementById("themeBtn");
const themePopover = document.getElementById("themePopover");

function closeThemePopover() {
  if (!themePopover) return;
  themePopover.classList.add("hidden");
  themePopover.setAttribute("aria-hidden", "true");
}

function openThemePopover() {
  if (!themePopover) return;
  themePopover.classList.remove("hidden");
  themePopover.setAttribute("aria-hidden", "false");
}

if (themeBtn) {
  themeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!themePopover) return;

    const isHidden = themePopover.classList.contains("hidden");
    if (isHidden) openThemePopover();
    else closeThemePopover();
  });
}

if (themePopover) {
  themePopover.addEventListener("click", (e) => {
    const opt = e.target.closest("[data-theme]");
    if (!opt) return;
    const theme = opt.getAttribute("data-theme");
    if (!theme) return;

    setTheme(theme);
    closeThemePopover();
  });
}

// Close if clicking outside
document.addEventListener("click", (e) => {
  if (!themePopover || themePopover.classList.contains("hidden")) return;
  if (themeBtn && (e.target === themeBtn || themeBtn.contains(e.target))) return;
  if (themePopover.contains(e.target)) return;
  closeThemePopover();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeThemePopover();
});

const feed = document.getElementById("feed");

const modal = document.getElementById("commentsModal");
const closeModalBtn = document.getElementById("closeModal");
const commentsListEl = document.getElementById("commentsList");
const commentForm = document.getElementById("commentForm");
const commentInput = document.getElementById("commentInput");

let currentPostId = null;
let currentPostArticle = null;

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function closeModal() {
  if (!modal) return;
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  currentPostId = null;
  currentPostArticle = null;
  if (commentsListEl) commentsListEl.innerHTML = "";
  if (commentInput) commentInput.value = "";
}

async function refreshComments() {
  if (!commentsListEl) return;

  commentsListEl.innerHTML = "<p>Chargement…</p>";

  const r = await fetch(`/api/posts/${currentPostId}/comments`);
  if (!r.ok) {
    commentsListEl.innerHTML = "<p>Erreur de chargement.</p>";
    return;
  }

  const comments = await r.json();

  if (!comments.length) {
    commentsListEl.innerHTML = "<p>Aucun commentaire pour le moment.</p>";
    return;
  }

  commentsListEl.innerHTML = comments
    .map(
      (c) => `
        <div class="comment">
          <div class="a">${escapeHtml(c.author || "Anonyme")}</div>
          <div>${escapeHtml(c.text || "")}</div>
          <div class="t">${timeAgo(c.createdAt)}</div>
        </div>
      `
    )
    .join("");
}

async function openComments(postId, article) {
  if (!modal) return;

  currentPostId = postId;
  currentPostArticle = article;

  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");

  if (commentInput) {
    commentInput.value = "";
    commentInput.focus();
  }

  await refreshComments();
}
if (closeModalBtn) {
  closeModalBtn.addEventListener("click", () => closeModal());
}
if (modal) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
}

if (commentForm) {
  commentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentPostId) return;

    const text = (commentInput?.value || "").trim();
    if (!text) return;

    const r = await fetch(`/api/posts/${currentPostId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, author: "Anonyme" })
    });

    if (!r.ok) {
      alert("Impossible d’ajouter le commentaire.");
      return;
    }

    const data = await r.json();

    if (currentPostArticle) {
      const countEl = currentPostArticle.querySelector(".comment-count");
      if (countEl) countEl.textContent = String(data.comments);
    }

    if (commentInput) commentInput.value = "";
    await refreshComments();
  });
}

async function loadPosts() {
  try {
    const res = await fetch("/api/posts");
    if (!res.ok) throw new Error("API /api/posts indisponible");

    const posts = await res.json();
    feed.innerHTML = "";

    if (!posts.length) {
      feed.innerHTML = "<p>Aucun post pour le moment.</p>";
      return;
    }

    posts.forEach((post) => {
      const article = document.createElement("article");
      article.className = "card";

      const likedLocal = localStorage.getItem(`liked_${post.id}`) === "1";

      article.innerHTML = `
        <div class="card-header">
          <div class="who">
            <div class="avatar sm"></div>
            <div class="meta">
              <div class="n">${escapeHtml(post.author)}</div>
              <div class="t">${timeAgo(post.createdAt)}</div>
            </div>
          </div>
          <div>•••</div>
        </div>

        <div class="card-media">
          ${post.imageUrl ? `<img src="${post.imageUrl}" alt="">` : ""}
        </div>

        <div class="card-body">
          <p class="text">${escapeHtml(post.text)}</p>
        </div>

        <div class="card-footer">
          <button 
            class="meta-item action-like ${likedLocal ? "liked" : ""}" 
            data-id="${post.id}" 
            type="button"
            ${likedLocal ? "disabled" : ""}
          >
            <span class="heart">♥</span>
            <span class="like-count">${post.likes ?? 0}</span>
          </button>

          <button class="meta-item action-comment" data-id="${post.id}" type="button">
            💬 <span class="comment-count">${post.comments ?? 0}</span>
          </button>
        </div>
      `;

      feed.appendChild(article);

      // Like (1 time)
      article.querySelector(".action-like")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        const id = btn.dataset.id;

        if (localStorage.getItem(`liked_${id}`) === "1") return;

        btn.disabled = true;

        const r = await fetch(`/api/posts/${id}/like`, {
          method: "POST",
          headers: { "X-Device-Id": DEVICE_ID }
        });

        if (r.status === 409) {
          localStorage.setItem(`liked_${id}`, "1");
          btn.disabled = true;
          return;
        }

        if (!r.ok) {
          btn.disabled = false;
          alert("Impossible de liker pour le moment.");
          return;
        }

        const data = await r.json();

        article.querySelector(".like-count").textContent = data.likes;
        btn.classList.add("liked");
        btn.disabled = true;
        localStorage.setItem(`liked_${id}`, "1");
      });

      article.querySelector(".action-comment")?.addEventListener("click", () => {
        openComments(post.id, article);
      });
    });
  } catch (err) {
    console.error(err);
    feed.innerHTML = "<p>Erreur de chargement du feed.</p>";
  }
}

function timeAgo(ts) {
  if (!ts) return "";
  const diff = Math.floor((Date.now() - ts) / 60000);
  if (diff < 1) return "à l’instant";
  if (diff < 60) return `il y a ${diff} min`;
  const h = Math.floor(diff / 60);
  return `il y a ${h} h`;
}

loadPosts();

const list = document.getElementById("activityList");

function timeAgo(ts) {
  if (!ts) return "";
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "à l’instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  return `il y a ${h} h`;
}

function escapeHtml(s) {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderEmpty() {
  list.innerHTML = `
    <div class="section" style="padding-top:18px;">
      <p style="margin:0;color:#6b6b6b;">Aucune activité pour le moment.</p>
    </div>
  `;
}

function toPreview(text, max = 44) {
  const t = (text || "").trim();
  if (!t) return "";
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}

function getActor(ev) {
  return (ev.actor || ev.author || ev.from || "").trim() || "Anonyme";
}

function getEventText(ev) {
  return (ev.text || ev.message || ev.title || "").trim();
}

async function loadActivity() {
  try {
    const r = await fetch("/api/activity");
    if (!r.ok) throw new Error("API /api/activity indisponible");

    const events = await r.json();

    if (!Array.isArray(events) || events.length === 0) {
      renderEmpty();
      return;
    }

    // plus récents d'abord
    events.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    list.innerHTML = "";

    events.forEach((ev) => {
      const type = ev.type || "activity";
      const createdAt = ev.createdAt || Date.now();

      let title = "Activité";
      let msg = "";
      let clickable = false;
      let href = "#";

      // ====== FAMILY CHAT MESSAGE ======
      if (type === "family_message") {
        const famName = (ev.familyName || ev.meta?.familyName || "").trim() || "Famille";
        const from = (ev.author || ev.actor || ev.meta?.author || "").trim() || "Anonyme";
        const preview = toPreview(ev.text || ev.meta?.text || "");

        title = famName;
        msg = `${from}${preview ? " : " + preview : ""}`;

        if (ev.familyId || ev.meta?.familyId) {
          const fid = ev.familyId || ev.meta.familyId;
          clickable = true;
          href = `family_chat.html?familyId=${encodeURIComponent(fid)}`;
        }
      }

      // ====== POST CREATED ======
      if (type === "post_created") {
        const actor = getActor(ev);
        title = "Nouveau post";
        msg = `${actor} a publié un post`;
      }

      // ====== POST LIKE ======
      if (type === "post_like") {
        const actor = getActor(ev);
        const postAuthor = ev.meta?.postAuthor || ev.postAuthor || "";
        title = "Like";
        msg = postAuthor
          ? `${actor} a liké le post de ${postAuthor}`
          : `${actor} a liké un post`;
      }

      // ====== POST COMMENT ======
      if (type === "post_comment") {
        const actor = getActor(ev);
        const postAuthor = ev.meta?.postAuthor || ev.postAuthor || "";
        const preview = toPreview(ev.meta?.commentText || ev.commentText || ev.text || "");
        title = "Commentaire";
        msg = postAuthor
          ? `${actor} a commenté le post de ${postAuthor}${preview ? " : " + preview : ""}`
          : `${actor} a commenté un post${preview ? " : " + preview : ""}`;
      }

      // ====== FALLBACK GÉNÉRIQUE ======
      if (title === "Activité" && !msg) {
        const actor = getActor(ev);
        const t = getEventText(ev);
        msg = t ? `${actor} • ${t}` : `${actor}`;
      }

      const item = document.createElement("div");
      item.className = "activity-item";
      item.style.cursor = clickable ? "pointer" : "default";

      item.innerHTML = `
        <div class="avatar sm"></div>
        <div class="body">
          <div class="top">
            <div class="name">${escapeHtml(title)}</div>
            <div class="time">${escapeHtml(timeAgo(createdAt))}</div>
          </div>
          <div class="msg">${escapeHtml(msg)}</div>
        </div>
      `;

      if (clickable) {
        item.addEventListener("click", () => {
          window.location.href = href;
        });
      }

      list.appendChild(item);
    });

  } catch (e) {
    console.error(e);
    list.innerHTML = `
      <div class="section" style="padding-top:18px;">
        <p style="margin:0;color:#e10600;">Erreur de chargement de l’activité.</p>
      </div>
    `;
  }
}

loadActivity();

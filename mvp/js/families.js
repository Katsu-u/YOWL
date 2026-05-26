const list = document.getElementById("familiesList");

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function membersText(members) {
  if (!Array.isArray(members) || members.length === 0) return "Aucun membre";
  // affiche max 3 + …
  const shown = members.slice(0, 3).map(m => escapeHtml(m));
  return shown.join(", ") + (members.length > 3 ? " ..." : "");
}

async function loadFamilies() {
  try {
    const res = await fetch("/api/families");
    if (!res.ok) throw new Error("API /api/families indisponible");

    const families = await res.json();

    // Tri récent -> ancien (si tu veux)
    families.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (!families.length) {
      list.innerHTML = `<p style="padding:16px 18px;color:#6b6b6b;">Aucune famille pour le moment.</p>`;
      return;
    }

    list.innerHTML = families
      .map(
        (f) => `
          <div class="list-item">
            <div class="left">
              <span class="dot"></span>
              <div class="color-badge" style="background:${escapeHtml(f.color || "#1f6feb")};"></div>
              <div class="txt">
                <div class="main">${escapeHtml(f.name)}</div>
                <div class="sub">${membersText(f.members)}</div>
              </div>
            </div>

            <!-- MVP: See peut juste être un bouton inactif ou ouvrir une future page -->
            <button class="btn-primary" type="button" style="min-width:86px;" data-id="${escapeHtml(f.id)}">
              See
            </button>
          </div>
        `
      )
      .join("");

    // Clic “See” => ouvre le chat de la famille
    list.querySelectorAll("button[data-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        if (!id) return;
        window.location.href = `family_chat.html?familyId=${encodeURIComponent(id)}`;
      });
    });
  } catch (err) {
    console.error(err);
    list.innerHTML = `<p style="padding:16px 18px;">Erreur de chargement des familles.</p>`;
  }
}

loadFamilies();
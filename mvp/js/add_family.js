const form = document.getElementById("addFamilyForm");
const msg = document.getElementById("formMsg");

function parseMembers(raw) {
  const s = (raw || "").trim();
  if (!s) return [];
  return s
    .split(",")
    .map(x => x.trim())
    .filter(Boolean);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msg.textContent = "Création…";

  const name = document.getElementById("familyName").value.trim();
  const membersRaw = document.getElementById("familyMembers").value;
  const color = document.getElementById("familyColor").value || "#1f6feb";

  if (!name) {
    msg.textContent = "Le nom est requis.";
    return;
  }

  const payload = {
    name,
    members: parseMembers(membersRaw),
    color
  };

  try {
    const res = await fetch("/api/families", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      msg.textContent = err.error || "Erreur lors de la création.";
      return;
    }

    // OK -> retour liste
    msg.textContent = "Famille créée ✅ Redirection…";
    window.location.href = "families.html";
  } catch (err) {
    console.error(err);
    msg.textContent = "Erreur réseau.";
  }
});
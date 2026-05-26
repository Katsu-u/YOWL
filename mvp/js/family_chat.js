function escapeHtml(s) {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function fmtTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function timeAgo(ts) {
  if (!ts) return "";
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "actif à l’instant";
  if (diffMin < 60) return `actif il y a ${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  return `actif il y a ${h} h`;
}

function getDeviceId() {
  let id = localStorage.getItem("daagram_device_id");
  if (!id) {
    id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    localStorage.setItem("daagram_device_id", id);
  }
  return id;
}

const DEVICE_ID = getDeviceId();

function getFamilyIdFromUrl() {
  const u = new URL(window.location.href);
  return u.searchParams.get("familyId");
}

const familyId = getFamilyIdFromUrl();

// DOM
const elFamilyName = document.getElementById("familyName");
const elFamilyStatus = document.getElementById("familyStatus");
const elFamilyAvatar = document.getElementById("familyAvatar");

const messagesEl = document.getElementById("messages");
const msgInput = document.getElementById("msgInput");
const sendBtn = document.getElementById("sendBtn");
const changeNameBtn = document.getElementById("changeNameBtn");

// Name storage (par famille)
function nameKey() {
  return `daagram_name_${familyId || "global"}`;
}

function getMyName() {
  return (localStorage.getItem(nameKey()) || "").trim();
}

function setMyName(name) {
  localStorage.setItem(nameKey(), String(name || "").trim());
}

function ensureNameOrAsk() {
  let name = getMyName();
  if (!name) {
    const n = prompt("Quel nom veux-tu afficher dans ce groupe ?");
    if (n && n.trim()) {
      name = n.trim();
      setMyName(name);
    } else {
      // on ne “bloque” pas définitivement si l’utilisateur a fermé
      name = "";
    }
  }
  return name;
}

// Scroll auto
function scrollToBottom(smooth = false) {
  if (!messagesEl) return;
  messagesEl.scrollTo({
    top: messagesEl.scrollHeight,
    behavior: smooth ? "smooth" : "auto",
  });
}

// Render message bubbles (Moi / Autres)
function renderMessage(msg) {
  const myName = getMyName();
  const isMe =
    (msg.deviceId && msg.deviceId === DEVICE_ID) ||
    (myName && msg.author === myName);

  const row = document.createElement("div");
  row.className = `msg-row ${isMe ? "me" : "other"}`;

  row.innerHTML = `
    <div class="bubble">
      <div class="author">${escapeHtml(msg.author || "Anonyme")}</div>
      <div class="text">${escapeHtml(msg.text || "")}</div>
      <div class="time">${escapeHtml(fmtTime(msg.createdAt))}</div>
    </div>
  `;

  messagesEl.appendChild(row);
}

// Load family header
async function loadFamily() {
  if (!familyId) return;

  const r = await fetch(`/api/families/${encodeURIComponent(familyId)}`);
  if (!r.ok) return;

  const fam = await r.json();

  if (elFamilyName) elFamilyName.textContent = fam.name || "Famille";

  // Avatar couleur si tu as `color`
  if (elFamilyAvatar) {
    elFamilyAvatar.style.background = fam.color || "#d9d9d9";
  }

  // status basé sur lastMessageAt si dispo
  const last = fam.lastMessageAt || fam.createdAt;
  if (elFamilyStatus) elFamilyStatus.textContent = timeAgo(last);
}

// Load messages
async function loadMessages() {
  if (!familyId) {
    if (messagesEl) messagesEl.innerHTML = `<p style="color:#e10600;margin:0;">familyId manquant.</p>`;
    return;
  }

  const r = await fetch(`/api/families/${encodeURIComponent(familyId)}/messages`);
  if (!r.ok) {
    if (messagesEl) messagesEl.innerHTML = `<p style="color:#e10600;margin:0;">Erreur de chargement.</p>`;
    return;
  }

  const messages = await r.json();
  messagesEl.innerHTML = "";

  (Array.isArray(messages) ? messages : []).forEach(renderMessage);

  scrollToBottom(false);
}

// Send message
async function sendMessage() {
  const text = (msgInput?.value || "").trim();
  if (!text) return;

  const name = ensureNameOrAsk();
  if (!name) {
    alert("Choisis un nom pour envoyer un message.");
    return;
  }

  sendBtn.disabled = true;

  const payload = {
    author: name,
    text,
    deviceId: DEVICE_ID,
  };

  const r = await fetch(`/api/families/${encodeURIComponent(familyId)}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  sendBtn.disabled = false;

  if (!r.ok) {
    alert("Impossible d’envoyer le message.");
    return;
  }

  const msg = await r.json();
  msgInput.value = "";

  // Ajoute directement + scroll smooth
  renderMessage(msg);
  scrollToBottom(true);

  // update status
  if (elFamilyStatus) elFamilyStatus.textContent = "actif à l’instant";
}

// Events
if (sendBtn) {
  sendBtn.addEventListener("click", sendMessage);
}
if (msgInput) {
  msgInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  });
}
if (changeNameBtn) {
  changeNameBtn.addEventListener("click", () => {
    const n = prompt("Nouveau nom à afficher :");
    if (n && n.trim()) {
      setMyName(n.trim());
      alert(`Nom mis à jour : ${n.trim()}`);
    }
  });
}

// init
(async function init() {
  await loadFamily();
  await loadMessages();
  // refresh auto (MVP)
  setInterval(async () => {
    await loadFamily();
    await loadMessages();
  }, 4000);
})();
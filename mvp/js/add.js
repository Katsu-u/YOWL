const form = document.getElementById("addPostForm");
const msg = document.getElementById("postMsg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const author = document.getElementById("postAuthor").value.trim();
  const text = document.getElementById("postText").value.trim();
  const imageInput = document.getElementById("postImage");
  const image = imageInput?.files?.[0] ?? null;

  if (!author || !text) {
    msg.textContent = "Auteur et texte sont requis.";
    return;
  }

  // UI lock
  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  msg.textContent = "Publication…";

  const formData = new FormData();
  formData.append("author", author);
  formData.append("text", text);
  if (image) formData.append("image", image);

  // Timeout pour éviter "Publication..." infini
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch("/api/posts", {
      method: "POST",
      body: formData,
      signal: controller.signal
    });

    clearTimeout(timer);

    // Debug utile
    console.log("POST /api/posts =>", res.status);

    if (!res.ok) {
      let err;
      try {
        err = await res.json();
      } catch {
        err = { error: await res.text() };
      }
      msg.textContent = err.error || `Erreur (${res.status})`;
      submitBtn.disabled = false;
      return;
    }

    msg.textContent = "Post publié ✅ Redirection…";
    window.location.href = "index.html";
  } catch (err) {
    clearTimeout(timer);
    console.error(err);

    msg.textContent =
      err.name === "AbortError"
        ? "Le serveur met trop de temps à répondre (timeout)."
        : "Erreur réseau.";
    submitBtn.disabled = false;
  }
});
const Slayer = (() => {
  const R = document.body.dataset.root || "";
  const C = SITE_CONFIG;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 4000);
  }
  function initImages(root = document) {
    $$(".ph", root).forEach(ph => {
      if (ph.dataset.done) return; ph.dataset.done = 1;
      const src = ph.dataset.src || C.images[ph.dataset.img];
      if (!src) return;
      const img = new Image(); img.alt = ph.dataset.label || "";
      img.onload = () => { ph.classList.add("loaded"); ph.append(img); };
      img.src = R + src;
    });
    $$("[data-bg]", root).forEach(el => {
      const src = C.images[el.dataset.bg]; if (!src) return;
      const i = new Image(); i.onload = () => { el.style.setProperty("--bg-img", `url("${i.src}")`); el.classList.add("has-bg"); }; i.src = R + src;
    });
    $$("h1[data-title-img]", root).forEach(h => {
      if (h.dataset.done) return; h.dataset.done = 1;
      const src = C.images[h.dataset.titleImg]; if (!src) return;
      const i = new Image(); i.alt = h.textContent.trim(); i.className = "title-img";
      i.onload = () => { h.classList.add("has-title-img"); h.prepend(i); }; i.src = R + src;
    });
    $$(".logo", root).forEach(a => {
      if (a.dataset.done) return; a.dataset.done = 1;
      const i = new Image(); i.alt = "Slayer Esports"; i.onload = () => { a.classList.add("has-img"); a.prepend(i); }; i.src = R + C.images.logo;
    });
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-social]"); if (!a) return;
    e.preventDefault();
    const pid = a.dataset.player, k = a.dataset.social;
    const p = pid && (window.SLAYER_PLAYERS || C.players).find(x => x.id === pid);
    const url = p ? p.social[k] : C.social[k];
    if (!url) return toast(`No ${k} URL set yet. Add it in js/config.js (${p ? "players → social" : "social"}).`);
    window.open(url, "_blank", "noopener");
  });
  function render() {
    $$("[data-stats]").forEach(el => el.innerHTML = C.stats.map(s =>
      `<div class="stat"><i class="fa-solid ${s.icon}"></i><strong>${s.value}</strong><span>${s.label}</span></div>`).join(""));
    $$("[data-achievements]").forEach(el => {
      const list = el.dataset.achievements === "row" ? C.achievements.slice(0, 3) : C.achievements;
      el.classList.add("ach-row");
      el.innerHTML = list.map(a => {
        const n = (a.photos || []).length;
        return `<a class="ach reveal in" href="${R}achievement.html?id=${encodeURIComponent(a.id)}"><i class="fa-solid ${a.icon || "fa-trophy"}"></i><div>
          <h3>${a.title}</h3><p>${a.sub || ""}</p><small>${[a.year, n + (n === 1 ? " photo" : " photos")].filter(Boolean).join(" · ")}</small></div></a>`;
      }).join("");
    });
    const det = document.querySelector("[data-achievement-detail]");
    if (det) {
      const a = C.achievements.find(x => x.id === new URLSearchParams(location.search).get("id"));
      if (!a) det.innerHTML = `<p class="note">Achievement not found. <a href="${R}achievements.html"><b>Back to achievements</b></a></p>`;
      else {
        document.title = `${a.title} — Slayer Esports`;
        const ph = a.photos || [];
        det.innerHTML = `<p class="eyebrow">${a.sub || ""}</p><h1 class="brush navy">${a.title}</h1>
          <p class="ameta">${[a.year, a.placement].filter(Boolean).join(" · ")}</p>${a.desc ? `<p>${a.desc}</p>` : ""}
          <h2 class="h-sm">Photos</h2>
          ${ph.length ? `<div class="agallery">${ph.map((s, i) => `<a href="${R}${s}" target="_blank" rel="noopener" aria-label="Open photo ${i + 1}"><div class="ph" data-src="${s}" data-label="Missing ${s.split("/").pop()}"></div></a>`).join("")}</div>` : `<p class="note">No photos yet. Add paths to photos: [ ] in js/config.js.</p>`}
          <p style="margin-top:24px"><a class="btn btn-light" href="${R}achievements.html"><i class="fa-solid fa-arrow-left"></i> BACK TO ACHIEVEMENTS</a></p>`;
      }
    }
  }
  function validate(form) {
    let ok = true;
    $$("[required]", form).forEach(f => {
      const err = f.closest(".field").querySelector(".err"); let m = "";
      if (f.type === "checkbox" ? !f.checked : !f.value.trim()) m = "This field is required.";
      else if (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value)) m = "Enter a valid email address.";
      err.textContent = m; f.setAttribute("aria-invalid", !!m); if (m) ok = false;
    });
    return ok;
  }
  document.addEventListener("submit", async e => {
    const f = e.target.closest("[data-form]"); if (!f) return;
    e.preventDefault();
    const out = f.querySelector(".form-msg");
    if (!validate(f)) { out.className = "form-msg bad"; out.textContent = "Please fix the highlighted fields."; f.querySelector("[aria-invalid=true]")?.focus(); return; }
    const ep = f.dataset.endpoint;
    if (!ep) { out.className = "form-msg ok"; out.textContent = "Form is valid, but nothing was sent (no endpoint set)."; return; }
    out.className = "form-msg"; out.textContent = "Sending...";
    try {
      const r = await fetch(R + "api/" + ep, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(f))) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Something went wrong.");
      f.reset(); out.className = "form-msg ok"; out.textContent = d.message || "Sent.";
    } catch (err) {
      out.className = "form-msg bad";
      out.textContent = err instanceof TypeError ? "Could not reach the server. Open the site through the server (http://localhost:3000)." : err.message;
    }
  });
  function reveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return els.forEach(e => e.classList.add("in"));
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: .1 });
    els.forEach(e => io.observe(e));
  }
  const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  async function loadNews() {
    const el = document.querySelector("[data-news]"); if (!el) return;
    try {
      const r = await fetch(R + "api/news"); if (!r.ok) return; const d = await r.json(); if (!d.length) return;   // otherwise keep the static cards
      el.innerHTML = d.map(n => `<article class="card news-card">${n.image ? `<img class="news-img" src="${R}${esc(n.image)}" alt="${esc(n.title)}">` : ""}<h3>${esc(n.title)}</h3>${n.date ? `<p>${esc(n.date)}</p>` : ""}<p class="news-body">${esc(n.body)}</p></article>`).join("");
    } catch (e) {}
  }
  const ytId = u => { const x = String(u).match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/); return x ? x[1] : ""; };
  function lightbox(el, d) {
    let i = 0, box = null;
    const show = n => { i = (n + d.length) % d.length; box.querySelector("img").src = R + d[i].url; box.querySelector("p").textContent = [d[i].title, d[i].caption].filter(Boolean).join(" \u2014 "); };
    const key = e => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); };
    const close = () => { if (box) box.remove(); box = null; document.removeEventListener("keydown", key); };
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-lb]"); if (!b) return;
      box = document.createElement("div"); box.className = "lb"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
      box.innerHTML = '<button class="lb-x" aria-label="Close">&times;</button><button class="lb-p" aria-label="Previous">&#8249;</button><img alt=""><button class="lb-n" aria-label="Next">&#8250;</button><p></p>';
      box.onclick = ev => { if (ev.target === box || ev.target.closest(".lb-x")) close(); else if (ev.target.closest(".lb-p")) show(i - 1); else if (ev.target.closest(".lb-n")) show(i + 1); };
      document.body.append(box); document.addEventListener("keydown", key); show(+b.dataset.lb); box.querySelector(".lb-x").focus();
    });
  }
  async function loadMedia() {
    const el = document.querySelector("[data-media]"); if (!el) return; const type = el.dataset.media; let d;
    try { const r = await fetch(R + "api/media?type=" + type); if (!r.ok) return; d = await r.json(); } catch (e) { return; }   // server off: keep the static page
    el.removeAttribute("style");
    if (!d.length) { el.className = ""; el.innerHTML = '<p class="note">Nothing here yet. Check back soon.</p>'; return; }
    if (type === "photo") {
      el.className = "mgrid";
      el.innerHTML = d.map((m, i) => `<figure class="mph"><button type="button" data-lb="${i}" aria-label="Open photo"><img loading="lazy" src="${R}${esc(m.url)}" alt="${esc(m.title || m.caption || "Slayer Esports photo")}"></button>${m.title || m.caption ? `<figcaption><b>${esc(m.title)}</b>${esc(m.caption)}</figcaption>` : ""}</figure>`).join("");
      lightbox(el, d); return;
    }
    el.className = "vgrid";
    el.innerHTML = d.map((m, i) => { const id = ytId(m.url), th = m.thumb ? `<img loading="lazy" src="${R}${esc(m.thumb)}" alt="">` : id ? `<img loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="">` : `<video preload="metadata" muted src="${R}${esc(m.url)}#t=0.5"></video>`;
      return `<article class="vcard"><button type="button" class="vthumb" data-play="${i}" aria-label="Play ${esc(m.title)}">${th}<span class="vplay"><i class="fa-solid fa-play"></i></span></button><div class="vinfo"><h3>${esc(m.title)}</h3>${m.caption ? `<p>${esc(m.caption)}</p>` : ""}</div></article>`; }).join("");
    el.querySelectorAll("[data-play]").forEach(b => b.onclick = () => { const m = d[b.dataset.play], id = ytId(m.url);
      b.outerHTML = id ? `<iframe class="vframe" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${esc(m.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>` : `<video class="vframe" controls autoplay src="${R}${esc(m.url)}"></video>`; });
  }
  async function loadAchievements() {
    if (!document.querySelector("[data-achievements],[data-achievement-detail]")) return;
    try { const r = await fetch(R + "api/achievements"); if (r.ok) { const d = await r.json(); if (d.length) C.achievements = d; } } catch (e) {}   // fallback: config.js
  }
  document.addEventListener("DOMContentLoaded", async () => { await loadAchievements(); await loadNews(); await loadMedia(); render(); initImages(); reveal(); });
  return { R, initImages };
})();
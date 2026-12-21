document.addEventListener("DOMContentLoaded", async () => {
  const C = SITE_CONFIG, R = Slayer.R;
  const roster = document.querySelector("[data-roster]"), prof = document.querySelector("[data-player-profile]");
  if (!roster && !prof) return;
  let players = C.players;                       // fallback when the server is not running
  try { const res = await fetch(R + "api/players"); if (res.ok) { const d = await res.json(); if (d.length) players = d; } } catch (e) {}
  window.SLAYER_PLAYERS = players;
  const icons = ["instagram", "youtube"];
  const soc = p => icons.filter(k => p.social && p.social[k]).map(k => `<a href="${R}contact.html" data-social="${k}" data-player="${p.id}" aria-label="${p.name} ${k}"><i class="fa-brands fa-${k === "twitter" ? "x-twitter" : k}"></i></a>`).join("");
  if (roster) {
    const list = roster.dataset.limit ? players.slice(0, +roster.dataset.limit) : players;
    roster.innerHTML = list.map(p => `<article class="pcard reveal in">
      <div class="pimg"><div class="ph" data-src="${p.img}" data-label="Insert ${p.img.split("/").pop()}"></div><span class="corner"></span></div>
      <span class="role">${p.role}</span>
      <h3><a href="${R}${p.page}">${p.name}</a></h3>
      <div class="socials sm">${soc(p)}</div></article>`).join("");
    Slayer.initImages(roster);
  }
  if (prof) {
    const pid = prof.dataset.playerProfile || new URLSearchParams(location.search).get("id");
    const p = players.find(x => x.id === pid);
    if (!p) { prof.innerHTML = `<p class="note">Player not found. <a href="${R}roster.html"><b>Back to roster</b></a></p>`; return; }
    document.title = `${p.name} — Slayer Esports`;
    const big = p.profileImg || p.img;
    const info = [["UID", p.uid], ["Real name", p.realName], ["City", p.city], ["State", p.state]].filter(x => x[1]);
    prof.innerHTML = `<div class="profile-img"><div class="ph tall" data-src="${big}" data-label="Insert ${big.split("/").pop()}"></div></div>
      <div><p class="eyebrow">${p.role}</p><h1 class="brush navy">${p.name}</h1>
      ${p.quote ? `<blockquote class="quote">“${p.quote}”</blockquote>` : ""}
      ${info.length ? `<h2 class="h-sm">Player info</h2><dl class="pinfo">${info.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join("")}</dl>` : ""}
      <h2 class="h-sm">Statistics</h2><div class="pstats">${p.stats.map(s => `<div><strong>${s[1]}</strong><span>${s[0]}</span></div>`).join("")}</div>
      <div class="socials">${soc(p)}</div>
      <a class="btn btn-light" href="${R}roster.html"><i class="fa-solid fa-arrow-left"></i> BACK TO ROSTER</a></div>`;
    Slayer.initImages(prof);
  }
});

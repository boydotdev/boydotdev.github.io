// boy.dev studio catalogue: category filter, screenshot viewer, Finboy theme switch.
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const dataEl = $("#viewer-data");
  const projects = dataEl ? JSON.parse(dataEl.textContent) : {};

  /* ---------- category filter ---------- */
  const sels = $$(".sel");
  const cards = $$(".card");
  const status = $("#filter-status");
  function applyFilter(cat, { scroll = false } = {}) {
    const run = () => {
      let shown = 0;
      for (const c of cards) {
        const on = cat === "all" || c.dataset.cat === cat;
        c.hidden = !on;
        if (on) shown++;
      }
      const end = $("[data-endplate]");
      if (end) end.hidden = cat !== "all";
      for (const b of sels) b.setAttribute("aria-pressed", String(b.dataset.filter === cat));
      const active = sels.find((b) => b.dataset.filter === cat);
      const bar = active?.parentElement;
      if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: active.offsetLeft - 16, behavior: "smooth" });
      if (status) status.textContent = `Showing ${shown} of ${cards.length} projects`;
    };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduce) document.startViewTransition(run);
    else run();
    if (scroll) $("#catalogue")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    const url = new URL(location.href);
    if (cat === "all") url.searchParams.delete("cat"); else url.searchParams.set("cat", cat);
    history.replaceState(null, "", url);
  }
  sels.forEach((b) => b.addEventListener("click", () => applyFilter(b.dataset.filter)));
  $$("[data-filter-link]").forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); applyFilter(a.dataset.filterLink, { scroll: true }); }));
  const initial = new URL(location.href).searchParams.get("cat");
  if (initial && sels.some((b) => b.dataset.filter === initial)) applyFilter(initial);

  /* ---------- viewer ---------- */
  const dlg = $(".viewer");
  if (dlg && typeof dlg.showModal === "function") {
    const img = $(".viewer-img", dlg);
    const prev = $(".viewer-prev", dlg), next = $(".viewer-next", dlg);
    const thumbs = $(".viewer-thumbs", dlg);
    let cur = null, idx = 0, opener = null;
    const arrow = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>';
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

    function show(i) {
      const n = cur.shots.length;
      idx = (i + n) % n;
      const s = cur.shots[idx];
      img.src = s.src; img.width = s.w; img.height = s.h;
      img.alt = `${cur.name}: ${s.caption}`;
      $(".viewer-caption", dlg).innerHTML = `${esc(s.caption)}<small>${idx + 1} / ${n}</small>`;
      $$("button", thumbs).forEach((t, j) => t.setAttribute("aria-current", String(j === idx)));
      const nb = cur.shots[(idx + 1) % n]; if (n > 1) new Image().src = nb.src;
    }
    function open(id, i = 0, from = null) {
      cur = projects[id];
      if (!cur) return;
      opener = from;
      dlg.dataset.color = cur.color;
      $(".viewer-no", dlg).textContent = cur.no;
      $(".viewer-cat", dlg).textContent = cur.cat;
      $(".viewer-title", dlg).textContent = cur.name;
      $(".viewer-pitch", dlg).textContent = cur.pitch;
      $(".viewer-stack", dlg).innerHTML = [cur.license, ...cur.stack].map((t, j) => `<li${j === 0 ? ' class="license"' : ""}>${esc(t)}</li>`).join("");
      const links = [`<a class="btn-mini" href="${cur.repo}">Source on GitHub</a>`];
      if (cur.cta) links.push(`<a class="btn-mini btn-mini--hot" href="${cur.cta.href}">${esc(cur.cta.label)}</a>`);
      if (cur.page) links.push(`<a class="btn-mini" href="${cur.page}">Gallery &amp; guide</a>`);
      if (cur.live) links.push(`<a class="btn-mini btn-mini--hot" href="${cur.live}">${esc(new URL(cur.live).host)} ${arrow}</a>`);
      $(".viewer-links", dlg).innerHTML = links.join("");
      thumbs.innerHTML = cur.shots.map((s, j) =>
        `<button type="button" data-i="${j}" aria-label="Show screenshot ${j + 1}: ${esc(s.caption)}"><img src="${s.src}" alt="" loading="lazy" decoding="async"></button>`).join("");
      const many = cur.shots.length > 1;
      prev.hidden = next.hidden = !many;
      thumbs.hidden = !many;
      show(i);
      dlg.showModal();
      document.documentElement.style.overflow = "hidden";
      $(".viewer-close", dlg).focus();
    }
    const BLANK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E";
    dlg.addEventListener("close", () => {
      document.documentElement.style.overflow = "";
      img.src = BLANK; img.width = 1; img.height = 1;
      opener?.focus();
    });
    prev.addEventListener("click", () => show(idx - 1));
    next.addEventListener("click", () => show(idx + 1));
    $(".viewer-close", dlg).addEventListener("click", () => dlg.close());
    thumbs.addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) show(+b.dataset.i); });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", (e) => {
      if (!cur || cur.shots.length < 2) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
    });
    let x0 = null;
    const stage = $(".viewer-stage", dlg);
    stage.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (x0 === null || !cur || cur.shots.length < 2) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-open]");
      if (!t) return;
      e.preventDefault();
      open(t.dataset.open, +(t.dataset.index || 0), t);
    });
  }

  /* ---------- Finboy theme switch ---------- */
  const themeBtns = $$("[data-theme-set]");
  themeBtns.forEach((b) => b.addEventListener("click", () => {
    const t = b.dataset.themeSet;
    document.body.dataset.theme = t;
    themeBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $('meta[name="theme-color"]')?.setAttribute("content", t === "milk" ? "#f6f2fb" : "#110d22");
  }));
})();

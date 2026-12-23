{
const $ = id => document.getElementById(id), root = document.documentElement;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const both = (en, ko) => `<span lang="en">${en}</span><span lang="ko">${ko}</span>`;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const morph = f => !calm && document.startViewTransition ? document.startViewTransition(f) : f();

// 문장을 단어별로 나눔 (<br>은 그대로 둠)
const words = el => {
  let n = 0;
  const walk = e => [...e.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) return f.append(w); const i = document.createElement("i"); i.textContent = w; i.style.setProperty("--n", n++); f.append(i); });
      c.replaceWith(f);
    } else if (c.nodeName !== "BR") walk(c);
  });
  walk(el);
};

/* ---- 첫 화면: 스크롤하면 고리가 150도 돌고, 이어서 고리 안으로 들어감 ----
   images/ring-1~5.webp: 3도 간격 장면 51개 (한 장에 12개, 가로 4 x 세로 3) */
const SHOTS = 51, W = 855, H = 817, sheets = [];
let shown = -1;
const hero = () => {
  const ring = $("ring"); if (!ring) return;
  const p = clamp(scrollY / ($("hero").offsetHeight - innerHeight || 1));
  const i = Math.round(clamp(p / .66) * (SHOTS - 1)), s = sheets[Math.floor(i / 12)], n = i % 12;
  if (i !== shown && s?.ok) { ring.getContext("2d").drawImage(s, n % 4 * W, Math.floor(n / 4) * H, W, H, 0, 0, W, H); shown = i; }
  const z = clamp((p - .62) / .38);
  ring.style.setProperty("--z", 1 + z * z * 5.5); ring.style.setProperty("--f", 1 - clamp((z - .55) / .4));
  $("title").style.setProperty("--t", 1 - clamp(z / .45));
};
const say = () => {
  const el = $("say"); if (!el) return;
  const h = innerHeight, r = el.getBoundingClientRect(), t = (h * .86 - r.top) / (h * .42 + r.height * .4);
  el.querySelectorAll(":scope > span").forEach(s => s.querySelectorAll("i").forEach((w, i, a) => w.style.setProperty("--o", clamp((t * (a.length + 3) - i) / 3, .16))));
};
let q = 0;
const move = () => { q = 0; $("bar").style.setProperty("--p", clamp(scrollY / (root.scrollHeight - innerHeight || 1))); if (!calm) { hero(); say(); } };
const tick = () => { if (!q) q = requestAnimationFrame(move); };
addEventListener("scroll", tick, { passive: true }); addEventListener("resize", tick);

const seen = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); e.target.classList.add("on"); if (e.target.id === "nums") count(e.target); }), { threshold: .25 });
const count = el => {
  if (calm) return;
  const bs = [...el.querySelectorAll("b")].map(b => [b, b.textContent, +b.textContent.replace(/,/g, "")]), t0 = performance.now();
  const step = t => { const k = clamp((t - t0) / 1100), e = 1 - (1 - k) ** 4; bs.forEach(([b, s, v]) => b.textContent = k < 1 ? Math.round(v * e).toLocaleString("en") : s); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};

/* ---- 논문 ---- */
let filter = "all";
const pubs = () => {
  const list = PUBLICATIONS.filter(p => filter === "all" || p.role === filter), years = [...new Set(list.map(p => p.year))];
  $("pubList").innerHTML = years.map(y => `<div class="year"><h2>${esc(y)}</h2><ol>${list.filter(p => p.year === y).map(p => `<li${p.n ? ` id="pub-${p.n}"` : ""}>${p.doi ? `<a href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : `<b>${esc(p.title)}</b>`}${p.authors ? `<p>${esc(p.authors).replace(/(Jaehoon Kim|Jae Hoon Kim)[*†]?/, "<strong>$&</strong>")}</p>` : ""}<p>${p.role === "submitted" ? `<em>${both("Submitted", "투고")}</em>` : `${esc(p.journal)}, ${esc(p.ref)}`}${p.cover ? `. <em>${both("Cover article", "표지 논문")}</em>` : ""}</p></li>`).join("")}</ol></div>`).join("");
  document.querySelectorAll("[data-f]").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === filter));
};

// 표지를 누르면 아래 목록의 해당 논문으로 이동하고 잠깐 강조함
const find = n => {
  if (filter !== "all") { filter = "all"; pubs(); }
  const li = $(`pub-${n}`); if (!li) return;
  li.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  li.querySelector("a").focus({ preventScroll: true });
  li.classList.remove("hit"); void li.offsetWidth; li.classList.add("hit");
};
// 표지: images/covers/ 에 있는 그림만 보임 (파일이 없으면 자리도 생기지 않음)
const covers = () => PUBLICATIONS.filter(p => p.cover).forEach(p => {
  const a = document.createElement("a"), m = new Image();
  a.href = `#pub-${p.n}`; a.title = p.title; a.hidden = true;
  a.onclick = e => { e.preventDefault(); find(p.n); };
  m.alt = `${p.journal} ${p.year} cover: ${p.title}`;
  m.onload = () => { a.hidden = false; if ($("covers")) $("covers").hidden = false; };
  a.append(m); a.insertAdjacentHTML("beforeend", `<b>${esc(p.journal)}</b><span>${esc(p.year)}</span>`);
  $("covers").append(a); m.src = `images/covers/${p.cover}`;
});

/* ---- 페이지를 열 때마다 실행 ---- */
const start = () => {
  shown = -1;
  document.querySelectorAll(".r > span, #say > span").forEach(words);
  document.querySelectorAll(".r").forEach(e => seen.observe(e));
  if ($("ring") && !sheets.length) for (let k = 0; k < 5; k++) { const m = new Image(); m.onload = () => { m.ok = true; hero(); }; m.src = `images/ring-${k + 1}.webp`; sheets[k] = m; }
  if ($("nums")) { $("nums").innerHTML = NUMBERS.map(n => `<div><b>${esc(n.value)}</b>${both(esc(n.en), esc(n.ko))}</div>`).join(""); seen.observe($("nums")); }
  const row = r => `<li><time>${both(esc(r.when), esc(r.ko_when))}</time><div>${both(`<b>${esc(r.en[0])}</b>${esc(r.en[1])}`, `<b>${esc(r.ko[0])}</b>${esc(r.ko[1])}`)}</div></li>`;
  if ($("career")) { $("career").innerHTML = CAREER.map(row).join(""); $("education").innerHTML = EDUCATION.map(row).join(""); }
  if ($("recordList")) $("recordList").innerHTML = RECORD.map(g => `<div><h3>${both(esc(g.en), esc(g.ko))}</h3><ol>${g.items.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join("")}</ol></div>`).join("");
  if ($("mail")) $("mail").innerHTML = `<a href="mailto:${esc(LAB.email)}">${esc(LAB.email)}</a>` + (LAB.affiliation.en ? `<br>${both(esc(LAB.affiliation.en), esc(LAB.affiliation.ko))}` : "");
  if ($("covers")) covers();
  if ($("pubList")) { filter = "all"; pubs(); document.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => { filter = b.dataset.f; morph(pubs); })); }
  hero(); move();
};

/* ---- 페이지 이동: 다음 페이지를 불러와 모핑으로 전환. 불러올 수 없으면 보통 링크로 이동 ---- */
const PAGES = ["index", "research", "jaehoon-kim", "publications", "record", "contact"], cache = {};
const framed = self !== top, here = () => document.querySelector("main").dataset.page;
const get = p => cache[p] ??= fetch(`${p}.html`).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => new DOMParser().parseFromString(t, "text/html")).catch(e => { delete cache[p]; throw e; });
const go = async (p, part, y = 0) => {
  const d = await get(p);
  await Promise.race([Promise.all([...d.querySelectorAll('main img[style*="view-transition"]')].map(m => { const i = new Image(); i.src = m.getAttribute("src"); return i.decode().catch(() => {}); })), new Promise(r => setTimeout(r, 500))]);
  morph(() => {
    document.querySelector("main").replaceWith(document.importNode(d.querySelector("main"), true));
    document.title = d.title;
    document.querySelectorAll(".top nav a").forEach(a => a.getAttribute("href") === `${p}.html` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    start();
    if (part && $(part)) $(part).scrollIntoView(); else scrollTo(0, y);
  });
};
document.addEventListener("click", e => {
  const a = e.target.closest?.("a[href]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const m = a.getAttribute("href").match(/^([\w-]+)\.html(?:#([\w-]+))?$/); if (!m || !PAGES.includes(m[1]) || location.protocol === "file:") return;
  e.preventDefault();
  if (m[1] === here() && !m[2]) return scrollTo({ top: 0, behavior: "smooth" });
  go(m[1], m[2]).then(() => { try { history.pushState({ p: m[1] }, "", framed ? `#${m[1]}` : m[0]); } catch {} }, () => { location.href = a.href; });
});
const sync = () => { const p = framed ? location.hash.slice(1) || "index" : (location.pathname.match(/([\w-]+)\.html$/)?.[1] || "index"); if (PAGES.includes(p) && p !== here()) go(p).catch(() => {}); };
addEventListener("popstate", sync); if (framed) addEventListener("hashchange", sync);

// 언어 전환
const setLang = l => { root.lang = l; try { localStorage.setItem("lang", l); } catch {} };
let saved = "en"; try { saved = localStorage.getItem("lang") || "en"; } catch {}
setLang(saved === "ko" ? "ko" : "en");
$("lang").addEventListener("click", () => { setLang(root.lang === "en" ? "ko" : "en"); tick(); });

start();
if (framed) sync();
}

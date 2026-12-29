(function () {
"use strict";
const ADMIN = new URLSearchParams(location.search).has("admin");
window.OP_ADMIN = ADMIN;
if (ADMIN) document.documentElement.classList.add("es-admin");
const KEY = "op_config_draft_v1", GH = "op_github_cfg_v1";
const CUENTA = "https://abacus.jasoncameron.dev/", ESPACIO = "olavarria-politica.github.io";
function claves() {
  const dia = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
  return [["Hoy", "d-" + dia], ["Este mes", "m-" + dia.slice(0, 7)], ["En total", "total"]];
}
// Cuenta una visita por sesión. No cuenta los navegadores donde se abrió el menú de administración.
try {
  if (ADMIN) localStorage.setItem("op_soy_duenio", "1");
  else if (location.protocol.startsWith("http") && !localStorage.getItem("op_soy_duenio") && !sessionStorage.getItem("op_visita")) {
    sessionStorage.setItem("op_visita", "1");
    for (const [, k] of claves()) fetch(`${CUENTA}hit/${ESPACIO}/${k}`).catch(() => {});
  }
} catch (_) {}
async function mostrarVisitas(caja) {
  const partes = await Promise.all(claves().map(async ([nombre, k]) => {
    try {
      const res = await fetch(`${CUENTA}get/${ESPACIO}/${k}`, { cache: "no-store" });
      if (res.status === 404) return `${nombre}: 0`;
      return `${nombre}: ${(await res.json()).value ?? "sin dato"}`;
    } catch (_) { return `${nombre}: sin dato`; }
  }));
  caja.textContent = "Visitas (solo las ves vos). " + partes.join(" · ");
}
const BASE = { nombre: "Olavarría Política", monograma: "OP", bajada: "", pie: "", aviso: "", newsletter: "", colores: {}, banners: [] };
const ZONAS = { encabezado: "Debajo del título", antes: "Antes de las notas", final: "Al final de la página" };
const COLORES = [["--bg", "Fondo", "#f8f7f3"], ["--accent", "Color destacado", "#9b1d26"], ["--navy", "Barra superior y pie", "#0a1628"], ["--ink", "Títulos", "#0f1724"]];
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
const publicado = () => Object.assign(structuredClone(BASE), structuredClone(window.OP_CONFIG || {}));
const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const $ = s => document.querySelector(s);
let cfg;
const style = el("style"), aviso = el("div", { className: "op-aviso" }), zonas = {}, orig = {};
const estado = el("p", { role: "status" });

const css = `html:not(.es-admin) :is(#openAdminBtn,#footerAdminBtn,#bannerAdminBtn){display:none!important}
.op-aviso{background:var(--accent);color:#fff;text-align:center;padding:8px 16px;font-weight:600}
.op-zona figure{margin:16px auto;max-width:970px;padding:0 16px;text-align:center}
.op-zona img{margin:auto;max-height:280px}.op-zona figcaption{font-size:.7rem;color:var(--ink-faint)}
#opAbrir{position:fixed;right:16px;bottom:16px;z-index:1100}
#opPanel{position:fixed;top:0;bottom:0;right:0;width:min(340px,100%);overflow:auto;background:var(--surface);color:var(--ink);border-left:1px solid var(--rule);padding:16px;z-index:1101}
#opPanel[hidden],.op-aviso[hidden]{display:none}
#opPanel label{display:grid;gap:4px;margin:10px 0;font-size:.85rem}
#opPanel :is(input,textarea,select){width:100%;font:inherit;padding:6px}
#opPanel input[type=color]{height:38px;padding:2px}#opPanel button{margin:4px 4px 4px 0}
#opPanel summary{font-weight:700;padding:10px 0;cursor:pointer}`;

function retitular() {
  const t = document.title.replace(BASE.nombre, cfg.nombre);
  if (t !== document.title) document.title = t;
}
function cajaNewsletter() {
  let caja = $("#opNews");
  if (!/^https:\/\/script\.google\.com\//.test(cfg.newsletter || "")) { if (caja) caja.remove(); return; }
  if (caja) return;
  const mail = el("input", { type: "email", required: true, placeholder: "tu@mail.com" });
  const trampa = el("input", { name: "web", tabIndex: -1, autocomplete: "off" }); trampa.style.cssText = "position:absolute;left:-9999px";
  const msg = el("p", { role: "status" });
  mail.style.cssText = "flex:1;min-width:200px;padding:12px;font:inherit;border:1px solid var(--rule);border-radius:6px";
  const form = el("form", {}, mail, trampa, el("button", { type: "submit", className: "btn-primary", textContent: "Suscribirme" }));
  form.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
  form.onsubmit = async e => {
    e.preventDefault(); msg.textContent = "Enviando…";
    try {
      await fetch(cfg.newsletter, { method: "POST", mode: "no-cors", body: new URLSearchParams({ email: mail.value, web: trampa.value }) });
      msg.textContent = "Revisá tu mail (también Spam) para confirmar la suscripción."; form.reset();
    } catch (_) { msg.textContent = "No se pudo enviar. Probá de nuevo en un rato."; }
  };
  caja = el("section", { id: "opNews" }, el("h2", { textContent: "Recibí las noticias en tu mail" }), el("p", { textContent: "Cada nota nueva y un resumen semanal. Usamos tu mail solo para esto y podés darte de baja cuando quieras." }), form, msg);
  caja.style.cssText = "max-width:640px;margin:32px auto;padding:20px 16px;border-top:3px solid var(--accent)";
  $("#appMain").after(caja);
}
function aplicar() {
  const vars = COLORES.filter(([v]) => cfg.colores[v]).map(([v]) => `${v}:${cfg.colores[v]}`);
  if (cfg.colores["--accent"]) vars.push(`--accent-hover:${cfg.colores["--accent"]}`);
  style.textContent = css + `:root:not([data-theme="dark"]){${vars.join(";")}}html:not([data-theme="dark"]) .op-monogram{background:var(--navy)}`;
  const palabras = cfg.nombre.trim().split(/\s+/), ultima = palabras.length > 1 ? palabras.pop() : "";
  $("#mastheadTitle").replaceChildren(palabras.join(" ") + " ", el("span", { textContent: ultima }));
  const mini = $("#navMiniBrand");
  mini.replaceChildren(mini.querySelector(".op-monogram"), cfg.nombre);
  $(".footer-brand strong").textContent = cfg.nombre;
  document.querySelectorAll(".op-monogram").forEach(m => m.textContent = cfg.monograma);
  $(".masthead-tagline").textContent = cfg.bajada || orig.bajada;
  $(".footer-desc").textContent = cfg.pie || orig.pie;
  aviso.textContent = cfg.aviso; aviso.hidden = !cfg.aviso;
  for (const [z, caja] of Object.entries(zonas)) {
    caja.replaceChildren(...cfg.banners.filter(b => b.pos === z && b.img).map(b => {
      let nodo = el("img", { src: b.img, alt: b.alt || "Publicidad" });
      if (b.link) nodo = el("a", { href: /^https?:\/\//i.test(b.link) ? b.link : "https://" + b.link, target: "_blank", rel: "noopener sponsored" }, nodo);
      return el("figure", {}, el("figcaption", { textContent: "Publicidad" }), nodo);
    }));
  }
  cajaNewsletter();
  retitular();
}
function cambio() {
  aplicar();
  try { localStorage.setItem(KEY, JSON.stringify(cfg)); estado.textContent = "Borrador guardado. Falta publicar."; }
  catch (_) { estado.textContent = "No hay espacio en el navegador. Publicá antes de sumar más banners."; }
}
function campo(texto, value, alCambiar, type = "text") {
  const i = type === "area" ? el("textarea", { value, rows: 3 }) : el("input", { type, value });
  i.addEventListener("input", () => alCambiar(i.value));
  return el("label", {}, texto, i);
}
const boton = (textContent, onclick, className = "btn-secondary") => el("button", { type: "button", textContent, onclick, className });
const seccion = (titulo, ...kids) => el("details", {}, el("summary", { textContent: titulo }), ...kids);

async function achicar(archivo) {
  const bmp = await createImageBitmap(archivo), w = Math.min(1200, bmp.width);
  const c = el("canvas", { width: w, height: Math.round(bmp.height * w / bmp.width) }), x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .82);
}
function listaBanners(caja) {
  caja.replaceChildren(...cfg.banners.map((b, i) => {
    const sel = el("select", {}, ...Object.entries(ZONAS).map(([value, textContent]) => el("option", { value, textContent })));
    sel.value = b.pos; sel.onchange = () => { b.pos = sel.value; cambio(); };
    const file = el("input", { type: "file", accept: "image/*" });
    file.onchange = async () => {
      try { b.img = await achicar(file.files[0]); cambio(); } catch (_) { estado.textContent = "No se pudo leer esa imagen. Probá con un JPG o PNG."; }
    };
    return el("fieldset", {}, el("legend", { textContent: `Banner ${i + 1}` }),
      el("label", {}, "Imagen", file), el("label", {}, "Ubicación", sel),
      campo("Link al tocarlo", b.link || "", v => { b.link = v; cambio(); }),
      boton("Quitar banner", () => { cfg.banners.splice(i, 1); cambio(); listaBanners(caja); }));
  }));
}
async function publicar() {
  const g = read(GH) || {}, branch = g.branch || "main";
  const repo = (g.repo || "").replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
  if (!repo.includes("/") || !g.token) { estado.textContent = "Completá el repositorio y el token en “Publicación”."; return; }
  const headers = { Authorization: `Bearer ${g.token}`, Accept: "application/vnd.github+json" };
  async function subir(path, content) {
    const url = `https://api.github.com/repos/${repo}/contents/${path}`;
    const antes = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers, cache: "no-store" });
    if (!antes.ok && antes.status !== 404) throw new Error(`GitHub respondió ${antes.status}`);
    const sha = antes.ok ? (await antes.json()).sha : undefined;
    const r = await fetch(url, { method: "PUT", headers, body: JSON.stringify({ message: "Actualizar diseño", content, branch, sha }) });
    if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
  }
  try {
    estado.textContent = "Publicando…";
    const salida = structuredClone(cfg);
    for (const [i, b] of salida.banners.entries()) {
      if (!b.img || !b.img.startsWith("data:")) continue;
      const path = `assets/banners/${Date.now()}-${i}.jpg`;
      await subir(path, b.img.split(",")[1]); b.img = path;
    }
    const bytes = new TextEncoder().encode("window.OP_CONFIG = " + JSON.stringify(salida) + ";\n");
    await subir("data/config.js", btoa(Array.from(bytes, n => String.fromCharCode(n)).join("")));
    window.OP_CONFIG = salida;
    try { localStorage.removeItem(KEY); } catch (_) {}
    estado.textContent = "Publicado. Puede tardar unos minutos en verse en el sitio.";
  } catch (err) { estado.textContent = `No se pudo publicar: ${err.message}`; }
}
function armar(panel) {
  const set = k => v => { cfg[k] = v; cambio(); };
  const banners = el("div"); listaBanners(banners);
  const g = read(GH) || {};
  const gh = k => v => { g[k] = v.trim(); try { localStorage.setItem(GH, JSON.stringify(g)); } catch (_) {} };
  const visitas = el("p", { textContent: "Cargando visitas…" }); mostrarVisitas(visitas);
  panel.replaceChildren(
    boton("Cerrar", () => panel.hidden = true),
    visitas,
    boton("Escribir o editar notas", () => { panel.hidden = true; $("#openAdminBtn").click(); }, "btn-primary"),
    seccion("Títulos y textos", campo("Nombre del sitio", cfg.nombre, set("nombre")), campo("Iniciales del logo", cfg.monograma, set("monograma")),
      campo("Bajada", cfg.bajada || orig.bajada, set("bajada"), "area"), campo("Texto del pie", cfg.pie || orig.pie, set("pie"), "area"),
      campo("Aviso destacado arriba (vacío = oculto)", cfg.aviso, set("aviso"))),
    seccion("Colores (tema claro)", ...COLORES.map(([v, t, d]) => campo(t, cfg.colores[v] || d, c => { cfg.colores[v] = c; cambio(); }, "color"))),
    seccion("Banners publicitarios", banners, boton("Agregar banner", () => { cfg.banners.push({ pos: "antes", img: "", link: "" }); cambio(); listaBanners(banners); })),
    seccion("Newsletter", campo("Link de la aplicación de Google", cfg.newsletter || "", v => { cfg.newsletter = v.trim(); cambio(); })),
    seccion("Publicación", campo("Repositorio (usuario/repo)", g.repo || "", gh("repo")), campo("Rama", g.branch || "main", gh("branch")), campo("Token de GitHub", g.token || "", gh("token"), "password")),
    boton("Publicar diseño", publicar, "btn-primary"),
    boton("Descartar borrador", () => { try { localStorage.removeItem(KEY); } catch (_) {} cfg = publicado(); aplicar(); armar(panel); estado.textContent = "Borrador descartado."; }),
    estado);
}
document.addEventListener("DOMContentLoaded", () => {
  cfg = Object.assign(publicado(), (ADMIN && read(KEY)) || {});
  orig.bajada = $(".masthead-tagline").textContent.trim();
  orig.pie = $(".footer-desc").textContent.trim();
  document.head.append(style);
  document.body.prepend(aviso);
  for (const z of Object.keys(ZONAS)) zonas[z] = el("div", { className: "op-zona" });
  $(".masthead").after(zonas.encabezado);
  $("#appMain").before(zonas.antes);
  $("#appMain").after(zonas.final);
  aplicar();
  new MutationObserver(retitular).observe($("#appMain"), { childList: true });
  if (ADMIN) {
    const panel = el("aside", { id: "opPanel", hidden: true });
    armar(panel);
    document.body.append(panel, el("button", { id: "opAbrir", type: "button", className: "btn-primary", textContent: "Personalizar", onclick: () => panel.hidden = false }));
  }
});
})();

#!/usr/bin/env node
// AI Factory - instala o actualiza la fábrica dentro de un proyecto.
// Funciona igual en Windows, Linux y macOS. Solo copia archivos: no ejecuta git ni nada más.
//
// Instalar:
//   node install.mjs <ruta-del-proyecto> [--stack cloudflare] [--model proveedor/modelo]
//                    [--name nombre] [--base develop] [--prod main] [--move-legacy]
// Actualizar (reemplaza solo lo que es del kit; recuerda las opciones de la instalación):
//   node install.mjs <ruta-del-proyecto> --update [--model proveedor/modelo]
//
// Opciones:
//   --stack cloudflare   añade políticas y bloqueos de Cloudflare (wrangler, .dev.vars, d1)
//   --model X            modelo para los 6 agentes (p. ej. opencode-go/deepseek-v4.1-flash#high).
//                        Sin --model, los agentes usan el modelo por defecto de opencode.
//   --name X             nombre del proyecto (memoria de Engram y carpeta de worktrees).
//                        Por defecto: el nombre de la carpeta del proyecto.
//   --base X             rama a la que van las PRs (por defecto: develop)
//   --prod X             rama que despliega a producción (por defecto: main)
//   --move-legacy        mueve agentes antiguos de .opencode/ a .opencode/_legacy-agents/
//   --update             actualiza una fábrica ya instalada

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KIT = path.dirname(fileURLToPath(import.meta.url));
const TPL = path.join(KIT, "template");
const VERSION = fs.readFileSync(path.join(KIT, "VERSION"), "utf8").trim();
const STACKS = ["cloudflare"];
const FACTORY_AGENTS = ["po", "orchestrator", "dev", "dev-pro", "reviewer", "integrator"];

// ---------- argumentos ----------
function parseArgs(argv) {
  const opts = { flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--update" || a === "--move-legacy" || a === "--help" || a === "-h") opts.flags[a.replace(/^-+/, "")] = true;
    else if (["--stack", "--model", "--name", "--base", "--prod"].includes(a)) {
      const v = argv[++i];
      if (!v || v.startsWith("--")) fail(`Falta el valor de ${a}`);
      opts[a.slice(2)] = v;
    } else if (a.startsWith("--")) fail(`Opción desconocida: ${a}`);
    else if (!opts.project) opts.project = a;
    else fail(`Argumento de más: ${a}`);
  }
  return opts;
}
function fail(msg) { console.error(`\nERROR: ${msg}\n`); process.exit(1); }
function usage() {
  const head = fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 22).map((l) => l.replace(/^\/\/ ?/, ""));
  console.log(head.join("\n"));
}

const opts = parseArgs(process.argv.slice(2));
if (opts.flags.help || opts.flags.h || !opts.project) { usage(); process.exit(opts.project ? 0 : 1); }

const ROOT = path.resolve(opts.project);
if (!fs.existsSync(ROOT) || !fs.statSync(ROOT).isDirectory()) fail(`No existe la carpeta del proyecto: ${ROOT}`);
const UPDATE = !!opts.flags.update;
const kitJsonPath = path.join(ROOT, ".factory", "kit.json");
const previous = fs.existsSync(kitJsonPath) ? JSON.parse(fs.readFileSync(kitJsonPath, "utf8")) : null;
if (UPDATE && !previous) fail(`No encuentro ${kitJsonPath}. ¿La fábrica está instalada en esa carpeta? Instálala primero (sin --update).`);

const cfg = {
  name: opts.name ?? previous?.name ?? path.basename(ROOT),
  stack: opts.stack ?? previous?.stack ?? "",
  model: opts.model ?? previous?.model ?? "",
  base: opts.base ?? previous?.base ?? "develop",
  prod: opts.prod ?? previous?.prod ?? "main",
};
if (cfg.stack && !STACKS.includes(cfg.stack)) fail(`--stack desconocido: ${cfg.stack}. Disponibles: ${STACKS.join(", ")}`);

// ---------- utilidades ----------
const log = [];
const say = (sym, msg) => { log.push(`  ${sym} ${msg}`); console.log(`  ${sym} ${msg}`); };
const rel = (p) => path.relative(ROOT, p) || ".";

function render(text) {
  let out = text
    .replaceAll("{{NAME}}", cfg.name)
    .replaceAll("{{BASE}}", cfg.base)
    .replaceAll("{{PROD}}", cfg.prod);
  out = cfg.model ? out.replaceAll("{{MODEL}}", cfg.model) : out.replace(/^model: \{\{MODEL\}\}\r?\n/gm, "");
  // Bloques de stack: se conservan si coinciden con --stack; las líneas marcadoras se quitan siempre.
  const lines = out.split("\n");
  const kept = [];
  let skip = null;
  for (const line of lines) {
    const start = line.match(/>>> stack:([\w-]+)/);
    const end = line.match(/<<< stack:([\w-]+)/);
    if (start) { if (start[1] !== cfg.stack) skip = start[1]; continue; }
    if (end) { if (skip === end[1]) skip = null; continue; }
    if (!skip) kept.push(line);
  }
  return kept.join("\n");
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

function write(dst, content) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, content);
}

// Archivos del kit: en --update se reemplazan; en instalación no pisan uno distinto.
function placeKit(dst, content) {
  const exists = fs.existsSync(dst);
  if (exists && fs.readFileSync(dst, "utf8") === content) return say("=", rel(dst));
  if (exists && !UPDATE) {
    write(dst + ".factory", content);
    return say("!", `${rel(dst)} ya existe y es distinto (¿agente antiguo con el mismo nombre?). Revisa ${rel(dst)}.factory`);
  }
  write(dst, content);
  say(exists ? "~" : "+", rel(dst));
}

// Archivos tuyos: nunca se sobrescriben.
function placeUser(dst, content) {
  if (fs.existsSync(dst)) {
    if (fs.readFileSync(dst, "utf8") === content) return say("=", rel(dst));
    write(dst + ".factory", content);
    return say("!", `${rel(dst)} ya existe: no lo toco. Si quieres la versión nueva, compárala con ${rel(dst)}.factory`);
  }
  write(dst, content);
  say("+", rel(dst));
}

function moveLegacy() {
  const oc = path.join(ROOT, ".opencode");
  if (!fs.existsSync(oc)) return;
  const legacy = path.join(oc, "_legacy-agents");
  const move = (src) => {
    fs.mkdirSync(legacy, { recursive: true });
    let dst = path.join(legacy, path.basename(src));
    let n = 1;
    while (fs.existsSync(dst)) dst = path.join(legacy, `${path.parse(src).name}-${n++}${path.extname(src)}`);
    fs.renameSync(src, dst);
    say(">", `${rel(src)} -> ${rel(dst)}`);
  };
  for (const d of ["agent", "mode", "modes"]) {
    const dir = path.join(oc, d);
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) move(path.join(dir, f));
      fs.rmdirSync(dir);
    }
  }
  const agents = path.join(oc, "agents");
  if (fs.existsSync(agents)) {
    for (const f of fs.readdirSync(agents)) {
      if (f.endsWith(".md") && !FACTORY_AGENTS.includes(f.slice(0, -3))) move(path.join(agents, f));
    }
  }
}

function warnLegacy() {
  const oc = path.join(ROOT, ".opencode");
  for (const d of ["agent", "mode", "modes"]) {
    if (fs.existsSync(path.join(oc, d))) say("!", `Hay agentes antiguos en .opencode/${d} (opencode los sigue cargando). Usa --move-legacy o muévelos a mano.`);
  }
  const agents = path.join(oc, "agents");
  if (fs.existsSync(agents)) {
    for (const f of fs.readdirSync(agents)) {
      if (f.endsWith(".md") && !FACTORY_AGENTS.includes(f.slice(0, -3))) say("!", `Agente que no es de la fábrica: .opencode/agents/${f} (usa --move-legacy si es antiguo).`);
    }
  }
}

function agentsBlock() {
  const block = fs.readFileSync(path.join(TPL, "agents-block.md"), "utf8").trimEnd();
  const file = path.join(ROOT, "AGENTS.md");
  if (!fs.existsSync(file)) { write(file, block + "\n"); return say("+", "AGENTS.md (solo con el bloque de la fábrica; añade arriba las reglas de tu proyecto)"); }
  const cur = fs.readFileSync(file, "utf8");
  const re = /<!-- ai-factory:start -->[\s\S]*?<!-- ai-factory:end -->/;
  if (re.test(cur)) {
    const next = cur.replace(re, block);
    if (next === cur) return say("=", "AGENTS.md (bloque de la fábrica)");
    fs.writeFileSync(file, next);
    return say("~", "AGENTS.md (bloque de la fábrica actualizado; el resto no se toca)");
  }
  fs.writeFileSync(file, cur.trimEnd() + "\n\n" + block + "\n");
  say("+", "AGENTS.md (bloque de la fábrica añadido al final)");
}

function gitignore() {
  const file = path.join(ROOT, ".gitignore");
  const wanted = fs.readFileSync(path.join(TPL, "gitignore.txt"), "utf8").split(/\r?\n/).filter(Boolean);
  const cur = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const have = new Set(cur.split(/\r?\n/).map((l) => l.trim()));
  const missing = wanted.filter((l) => l.startsWith("#") ? !cur.includes(l) : !have.has(l));
  if (!missing.some((l) => !l.startsWith("#"))) return say("=", ".gitignore");
  fs.writeFileSync(file, (cur && !cur.endsWith("\n") ? cur + "\n" : cur) + (cur ? "\n" : "") + missing.join("\n") + "\n");
  say("+", `.gitignore (${missing.filter((l) => !l.startsWith("#")).join(", ")})`);
}

// ---------- ejecución ----------
console.log(`\nAI Factory ${VERSION} — ${UPDATE ? "actualizar" : "instalar"} en ${ROOT}`);
console.log(`  nombre=${cfg.name}  stack=${cfg.stack || "genérico"}  modelo=${cfg.model || "(por defecto de opencode)"}  base=${cfg.base}  prod=${cfg.prod}\n`);
if (!fs.existsSync(path.join(ROOT, "package.json")) && !fs.existsSync(path.join(ROOT, ".git"))) {
  say("!", "Esta carpeta no tiene package.json ni .git. ¿Seguro que es la raíz del proyecto?");
}

if (!UPDATE && opts.flags["move-legacy"]) moveLegacy();

// Del kit
for (const f of walk(path.join(TPL, "opencode"))) {
  placeKit(path.join(ROOT, ".opencode", path.relative(path.join(TPL, "opencode"), f)), render(fs.readFileSync(f, "utf8")));
}
placeKit(path.join(ROOT, ".factory", "README.md"), render(fs.readFileSync(path.join(TPL, "factory", "README.md"), "utf8")));
placeKit(path.join(ROOT, ".factory", "DRILL.md"), render(fs.readFileSync(path.join(TPL, "factory", "DRILL.md"), "utf8")));
placeKit(path.join(ROOT, ".factory", "bin", "main-only.mjs"), fs.readFileSync(path.join(TPL, "factory", "bin", "main-only.mjs"), "utf8"));
agentsBlock();

// Tuyos (solo en instalación)
if (!UPDATE) {
  placeUser(path.join(ROOT, "opencode.jsonc"), render(fs.readFileSync(path.join(TPL, "opencode.jsonc"), "utf8")));
  placeUser(path.join(ROOT, ".factory", "profile.md"), render(fs.readFileSync(path.join(TPL, "factory", "profile.md"), "utf8")));
  for (const f of ["sesiones.md", "backlog.md"]) {
    placeUser(path.join(ROOT, ".factory", "state", f), fs.readFileSync(path.join(TPL, "factory", "state", f), "utf8"));
  }
  for (const d of ["dispatch", "reports", "reviews", "stories"]) fs.mkdirSync(path.join(ROOT, ".factory", "state", d), { recursive: true });
  const dec = path.join(ROOT, ".factory", "state", "decisions.jsonl");
  if (!fs.existsSync(dec)) write(dec, "");
  placeUser(path.join(ROOT, ".engram", "config.json"), JSON.stringify({ project_name: cfg.name }, null, 2) + "\n");
  gitignore();
  warnLegacy();
}

write(kitJsonPath, JSON.stringify({ version: VERSION, ...cfg }, null, 2) + "\n");
say("~", `.factory/kit.json (versión ${VERSION} y opciones de esta instalación)`);

console.log("\nLeyenda: + creado · ~ actualizado · = sin cambios · > movido · ! revisar");
if (UPDATE) {
  console.log("\nNo se han tocado: opencode.jsonc, .factory/profile.md, .factory/state/ ni tus reglas de AGENTS.md.");
} else {
  console.log(`
Siguiente:
  1. Rellena .factory/profile.md (comandos reales de tu package.json).
  2. Escribe las reglas de tu proyecto en AGENTS.md (encima del bloque de la fábrica)
     y, si es un monorepo, un AGENTS.md por app o paquete.
  3. Opcional: guardia en los scripts pesados del package.json raíz:
     "test:e2e": "node .factory/bin/main-only.mjs && playwright test"
  4. Abre opencode en la raíz del proyecto y haz el simulacro: .factory/DRILL.md`);
}
console.log("");

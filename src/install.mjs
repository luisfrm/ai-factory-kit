#!/usr/bin/env node
// AI Factory - instala o actualiza la fábrica dentro de un proyecto.
// Igual en Windows, Linux y macOS. Solo copia archivos: no ejecuta git ni nada más.
//
// Cómo se ejecuta (elige una):
//   ai-factory-kit <ruta>          comando global (una vez: `pnpm link --global` en la carpeta del kit)
//   pnpm factory <ruta>            desde la carpeta del kit
//
// Instalar (te pregunta el stack; propone lo que detecta en tu package.json):
//   ai-factory-kit <ruta-del-proyecto>
//
// Sin preguntas (todo por opciones; lo que falte se toma de lo detectado):
//   ai-factory-kit <ruta> --yes --frontend react-router --backend hono --db d1 --orm drizzle
//                  --deploy cloudflare --pm pnpm --e2e playwright --monorepo yes
//                  --model opencode-go/deepseek-v4.1-flash#high
//
// Actualizar (reemplaza solo lo del kit; reutiliza las respuestas guardadas en .factory/kit.json
// y conserva el `model:` que tenga cada agente; --model lo cambia en todos):
//   ai-factory-kit <ruta> --update [--model otro/modelo]
//
// Agentes con agy: --agy si activa dev-agy, dev-agy-pro y reviewer-agy con sus modelos por defecto
// (gemini-helium-high, gemini-pro-orchestrator-neon, gemini-helium-high) y configura agy para el proyecto.
// Para cambiar un modelo o quitar uno: --agy-model <m>, --agy-pro-model <m|no>, --agy-reviewer-model <m|no>.
//
// Opciones:  --frontend next,react-router,none   --backend hono,nest,express,none
//            --db d1,neon,none   --orm drizzle,prisma,none   --e2e playwright,cypress,none
//            --deploy cloudflare,vercel,railway,fly,docker,none   --pm pnpm,npm,yarn,bun
//            --monorepo yes,no   --entrega por-tarea,una-pr,sin-pr   --confirmar si,no
//            --agy si,no   --agy-model <m>   --agy-pro-model <m|no>   --agy-reviewer-model <m|no>
//            --sin-config-agy (no toca la configuración global de agy)
//            --model X   --name X   --base X   --prod X
//            --move-legacy   --yes   --update   --help

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

const KIT = path.dirname(fileURLToPath(import.meta.url));
const TPL = path.join(KIT, "template");
const VERSION = JSON.parse(fs.readFileSync(path.join(KIT, "..", "package.json"), "utf8")).version; // la versión vive en package.json
const FACTORY_AGENTS = ["po", "orchestrator", "dev", "dev-pro", "dev-agy", "dev-agy-pro", "reviewer", "reviewer-agy", "integrator"];
// Archivos del kit que ya no existen en versiones nuevas: se borran del proyecto al instalar o actualizar.
const OBSOLETE = [
  ".opencode/skills/ai-factory/references/plantilla-historia.md",
  ".opencode/commands/integrate.md",
  ".opencode/commands/comparar.md",
  ".opencode/commands/audit-perform.md",
  ".factory/bin/servicios.mjs",
];

// ---------- catálogo de preguntas ----------
const CHOICES = {
  frontend: { multi: true, label: "Frontend", options: { next: "Next.js 16", "react-router": "React Router v8", none: "Ninguno" } },
  backend: { multi: true, label: "Backend", options: { hono: "Hono", nest: "NestJS", express: "Express", none: "Ninguno" } },
  db: { multi: true, label: "Base de datos", options: { d1: "Cloudflare D1", neon: "Neon (Postgres)", none: "Ninguna" } },
  orm: { multi: false, label: "ORM / migraciones", options: { drizzle: "Drizzle", prisma: "Prisma", none: "Ninguno" } },
  deploy: { multi: true, label: "Despliegue", options: { cloudflare: "Cloudflare Workers", vercel: "Vercel", railway: "Railway", fly: "Fly.io", docker: "Docker / VPS (ssh)", none: "Ninguno / otro" } },
  pm: { multi: false, label: "Gestor de paquetes", options: { pnpm: "pnpm", npm: "npm", yarn: "yarn", bun: "bun" } },
  e2e: { multi: false, label: "Tests end-to-end", options: { playwright: "Playwright", cypress: "Cypress", none: "Ninguno" } },
  monorepo: { multi: false, label: "¿Es un monorepo?", options: { yes: "Sí", no: "No" } },
  entrega: { multi: false, label: "Entrega por defecto de cada tarea", options: { "por-tarea": "Una PR por tarea (la crea su dev)", "una-pr": "Una sola PR para todo el encargo (la crea el orquestador)", "sin-pr": "Sin PR (solo ramas revisadas)" } },
  confirmar: { multi: false, label: "¿El orquestador te pregunta antes de crear cada PR?", options: { no: "No: entrega en cuanto está revisada y verificada", si: "Sí: me pregunta antes de cada PR" } },
  agy: { multi: false, label: "¿Añadir agentes con Antigravity CLI (dev-agy, y opcionalmente dev-agy-pro y reviewer-agy)?", options: { no: "No", si: "Sí (necesitas agy instalado y con sesión iniciada)" } },
};
const PM = {
  pnpm: { install: "pnpm install --frozen-lockfile", run: "pnpm", mono: "pnpm --filter <paquete> test -- <patrón>", single: "pnpm test -- <patrón>" },
  npm: { install: "npm ci", run: "npm run", mono: "npm test -w <paquete> -- <patrón>", single: "npm test -- <patrón>" },
  yarn: { install: "yarn install --frozen-lockfile", run: "yarn", mono: "yarn workspace <paquete> test <patrón>", single: "yarn test <patrón>" },
  bun: { install: "bun install --frozen-lockfile", run: "bun run", mono: "bun --filter <paquete> test <patrón>", single: "bun test <patrón>" },
};
const E2E_CMD = { playwright: "playwright test", cypress: "cypress run", none: "" };

// ---------- argumentos ----------
function fail(msg) { console.error(`\nERROR: ${msg}\n`); process.exit(1); }
function parseArgs(argv) {
  const o = { flags: {}, values: {} };
  const valued = ["frontend", "backend", "db", "orm", "deploy", "pm", "e2e", "monorepo", "entrega", "confirmar", "agy", "agy-model", "agy-pro-model", "agy-reviewer-model", "model", "name", "base", "prod", "stack"];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const key = a.replace(/^--/, "");
    if (["--update", "--move-legacy", "--yes", "--sin-config-agy", "--help", "-h"].includes(a)) o.flags[key.replace(/^-/, "")] = true;
    else if (a.startsWith("--") && valued.includes(key)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) fail(`Falta el valor de ${a}`);
      o.values[key] = v;
    } else if (a.startsWith("-")) fail(`Opción desconocida: ${a}`);
    else if (!o.project) o.project = a;
    else fail(`Argumento de más: ${a}`);
  }
  return o;
}
function usage() {
  const src = fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n");
  const head = []; for (const l of src.slice(1)) { if (!l.startsWith("//")) break; head.push(l.replace(/^\/\/ ?/, "")); }
  console.log(head.join("\n"));
}
function parseChoice(key, raw) {
  const c = CHOICES[key];
  const vals = String(raw).split(",").map((s) => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")).filter(Boolean);
  for (const v of vals) if (!(v in c.options)) fail(`Valor no válido para --${key}: "${v}". Opciones: ${Object.keys(c.options).join(", ")}`);
  if (!c.multi && vals.length !== 1) fail(`--${key} admite un solo valor`);
  if (c.multi && vals.length > 1 && vals.includes("none")) fail(`--${key}: "none" no se combina con otros valores`);
  return c.multi ? vals : vals[0];
}

const args = parseArgs(process.argv.slice(2));
if (args.flags.help || args.flags.h || !args.project) { usage(); process.exit(args.project ? 0 : 1); }

// Con `pnpm factory`, pnpm ejecuta desde la carpeta del kit: las rutas relativas se resuelven desde donde lanzaste el comando.
const ROOT = path.resolve(process.env.INIT_CWD || process.cwd(), args.project);
if (!fs.existsSync(ROOT) || !fs.statSync(ROOT).isDirectory()) fail(`No existe la carpeta del proyecto: ${ROOT}`);
const UPDATE = !!args.flags.update;
const kitJsonPath = path.join(ROOT, ".factory", "kit.json");
let previous = fs.existsSync(kitJsonPath) ? JSON.parse(fs.readFileSync(kitJsonPath, "utf8")) : null;
if (UPDATE && !previous) fail(`No encuentro ${kitJsonPath}. Instala primero (sin --update).`);
if (previous && previous.stack && !previous.deploy) { // kit.json de versiones anteriores
  previous = { ...previous, deploy: previous.stack === "cloudflare" ? ["cloudflare"] : ["none"], db: previous.stack === "cloudflare" ? ["d1"] : ["none"] };
}

// ---------- detección ----------
function readJson(p) { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } }
// Ramas del repo leyendo los archivos de .git (sin ejecutar git).
function gitBranches() {
  let gd = path.join(ROOT, ".git");
  try {
    if (fs.statSync(gd).isFile()) {
      const m = fs.readFileSync(gd, "utf8").match(/gitdir:\s*(.+)/);
      if (!m) return null;
      gd = path.resolve(ROOT, m[1].trim());
      const common = path.join(gd, "commondir");
      if (fs.existsSync(common)) gd = path.resolve(gd, fs.readFileSync(common, "utf8").trim());
    }
  } catch { return null; }
  if (!fs.existsSync(gd)) return null;
  const names = new Set();
  const walk = (dir, prefix) => {
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      if (fs.statSync(full).isDirectory()) walk(full, `${prefix}${f}/`);
      else if (f !== "HEAD") names.add(`${prefix}${f}`);
    }
  };
  walk(path.join(gd, "refs", "heads"), "");
  walk(path.join(gd, "refs", "remotes", "origin"), "");
  try {
    for (const l of fs.readFileSync(path.join(gd, "packed-refs"), "utf8").split(/\r?\n/)) {
      const m = l.match(/ refs\/(?:heads|remotes\/origin)\/(.+)$/);
      if (m && m[1] !== "HEAD") names.add(m[1]);
    }
  } catch { /* sin packed-refs */ }
  let remoteHead = null;
  try { remoteHead = (fs.readFileSync(path.join(gd, "refs", "remotes", "origin", "HEAD"), "utf8").match(/refs\/remotes\/origin\/(.+)/) || [])[1]?.trim() || null; } catch { /* sin origin/HEAD */ }
  return { names, remoteHead };
}

function detectBranches() {
  const b = gitBranches();
  if (!b) return { base: "develop", prod: "main", known: null };
  const prod = (b.remoteHead && b.remoteHead !== "develop" && b.remoteHead) || ["main", "master"].find((n) => b.names.has(n)) || "main";
  const base = b.names.has("develop") ? "develop" : prod;
  return { base, prod, known: b.names };
}

function detect() {
  const pkgs = [];
  const root = readJson(path.join(ROOT, "package.json"));
  if (root) pkgs.push(root);
  for (const dir of ["apps", "packages", "services"]) {
    const d = path.join(ROOT, dir);
    if (!fs.existsSync(d)) continue;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) { const p = readJson(path.join(d, e.name, "package.json")); if (p) pkgs.push(p); }
    }
  }
  const deps = new Set(pkgs.flatMap((p) => Object.keys({ ...p.dependencies, ...p.devDependencies })));
  const has = (...n) => n.some((x) => deps.has(x));
  const exists = (f) => fs.existsSync(path.join(ROOT, f));
  const anyFile = (re) => [ROOT, ...["apps", "packages", "services"].flatMap((d) => {
    const p = path.join(ROOT, d); return fs.existsSync(p) ? fs.readdirSync(p).map((x) => path.join(p, x)) : [];
  })].some((d) => { try { return fs.readdirSync(d).some((f) => re.test(f)); } catch { return false; } });

  const frontend = [has("next") && "next", has("react-router", "@react-router/dev") && "react-router"].filter(Boolean);
  const backend = [has("hono") && "hono", has("@nestjs/core") && "nest", has("express") && "express"].filter(Boolean);
  const db = [anyFile(/^wrangler\.(jsonc?|toml)$/) && (has("drizzle-orm") || has("@cloudflare/d1")) && "d1", has("@neondatabase/serverless") && "neon"].filter(Boolean);
  const deploy = [(has("wrangler") || anyFile(/^wrangler\.(jsonc?|toml)$/)) && "cloudflare", (exists("vercel.json") || exists(".vercel")) && "vercel",
    exists("railway.json") && "railway", exists("fly.toml") && "fly", exists("Dockerfile") && "docker"].filter(Boolean);
  return {
    frontend: frontend.length ? frontend : ["none"],
    backend: backend.length ? backend : ["none"],
    db: db.length ? db : ["none"],
    orm: has("drizzle-orm", "drizzle-kit") ? "drizzle" : has("prisma", "@prisma/client") ? "prisma" : "none",
    deploy: deploy.length ? deploy : ["none"],
    pm: exists("pnpm-lock.yaml") ? "pnpm" : exists("bun.lockb") || exists("bun.lock") ? "bun" : exists("yarn.lock") ? "yarn" : "npm",
    e2e: has("@playwright/test", "playwright") ? "playwright" : has("cypress") ? "cypress" : "none",
    monorepo: exists("pnpm-workspace.yaml") || (root && root.workspaces) ? "yes" : "no",
    entrega: "por-tarea", confirmar: "no", agy: "no", agyModel: "gemini-helium-high", agyProModel: "gemini-pro-orchestrator-neon", agyReviewerModel: "gemini-helium-high",
    name: path.basename(ROOT), base: BR.base, prod: BR.prod, model: "",
    found: pkgs.length > 0,
  };
}

const BR = detectBranches();

// ---------- preguntas ----------
async function ask() {
  const det = detect();
  const base = previous ? { ...det, ...previous } : det;
  const answers = {};
  const fromFlags = {};
  for (const k of Object.keys(CHOICES)) if (args.values[k] !== undefined) fromFlags[k] = parseChoice(k, args.values[k]);
  if (args.values.stack) {
    if (args.values.stack !== "cloudflare") fail(`--stack desconocido: ${args.values.stack}`);
    fromFlags.deploy ??= ["cloudflare"]; fromFlags.db ??= ["d1"];
  }
  for (const k of ["model", "name", "base", "prod"]) if (args.values[k] !== undefined) fromFlags[k] = args.values[k];
  if (args.values["agy-model"] !== undefined) fromFlags.agyModel = args.values["agy-model"];
  if (args.values["agy-pro-model"] !== undefined) fromFlags.agyProModel = args.values["agy-pro-model"];
  if (args.values["agy-reviewer-model"] !== undefined) fromFlags.agyReviewerModel = args.values["agy-reviewer-model"];

  // En --update solo se pregunta lo que aún no tiene respuesta en kit.json (preguntas nuevas del kit).
  const pending = UPDATE ? Object.keys(CHOICES).filter((k) => !(k in fromFlags) && (!previous || previous[k] === undefined)) : null;
  // Modelos de agy nuevos (dev-agy-pro, reviewer-agy) que aún no tienen respuesta, si agy está activado.
  const agyActive = (fromFlags.agy ?? previous?.agy) === "si";
  const textPending = UPDATE && agyActive ? ["agyProModel", "agyReviewerModel"].filter((k) => !(k in fromFlags) && (!previous || previous[k] === undefined)) : [];
  const interactive = !args.flags.yes && (!UPDATE || pending.length > 0 || textPending.length > 0);
  // Lector de líneas robusto (funciona con teclado y con respuestas por tubería).
  const queue = [];
  const waiters = [];
  let closed = false;
  let rl = null;
  if (interactive) {
    rl = readline.createInterface({ input: process.stdin, terminal: false });
    rl.on("line", (l) => { const w = waiters.shift(); w ? w(l) : queue.push(l); });
    rl.on("close", () => { closed = true; while (waiters.length) waiters.shift()(""); });
    if (UPDATE) { const nn = pending.length + textPending.length; console.log(`Esta versión del kit tiene ${nn === 1 ? "una pregunta nueva" : `${nn} preguntas nuevas`}. Lo demás se mantiene como está en .factory/kit.json.`); }
    console.log(`Responde con el número (o varios separados por comas). Enter = lo que va entre [corchetes]${det.found && !UPDATE ? ", detectado en tu package.json" : ""}.\n`);
  }
  const prompt = (q) => {
    process.stdout.write(q);
    if (queue.length) { const l = queue.shift(); if (!process.stdin.isTTY) process.stdout.write(l + "\n"); return Promise.resolve(l.trim()); }
    if (closed) { process.stdout.write("\n"); return Promise.resolve(""); }
    return new Promise((res) => waiters.push((l) => { if (!process.stdin.isTTY) process.stdout.write(l + "\n"); res(l.trim()); }));
  };

  for (const [key, c] of Object.entries(CHOICES)) {
    if (key in fromFlags) { answers[key] = fromFlags[key]; continue; }
    const def = base[key];
    if (!interactive || (UPDATE && !pending.includes(key))) { answers[key] = def; continue; }
    const keys = Object.keys(c.options);
    console.log(`${c.label}${c.multi ? " (puedes elegir varios)" : ""}:`);
    keys.forEach((k, i) => console.log(`  ${i + 1}. ${c.options[k]}`));
    const defNums = (Array.isArray(def) ? def : [def]).map((d) => keys.indexOf(d) + 1).join(",");
    for (;;) {
      const raw = await prompt(`> [${defNums}] `);
      if (!raw) { answers[key] = def; console.log(`  → ${label(key, def)}`); break; }
      const tokens = raw.split(/[\s,;]+/).filter(Boolean);
      if (tokens.some((t) => !/^\d+$/.test(t))) { console.log("  Escribe solo números, separados por comas (ej. 1,2)."); continue; }
      const vals = tokens.map((t) => keys[Number(t) - 1]);
      if (vals.some((v) => !v)) { console.log("  Número no válido, prueba otra vez."); continue; }
      if (!c.multi && vals.length > 1) { console.log("  Aquí solo se elige uno."); continue; }
      if (c.multi && vals.length > 1 && vals.includes("none")) { console.log("  'Ninguno' no se combina con otros."); continue; }
      answers[key] = c.multi ? [...new Set(vals)] : vals[0];
      console.log(`  → ${label(key, answers[key])}`);
      break;
    }
    console.log("");
  }
  const texts = [
    ["name", "Nombre del proyecto (memoria de Engram y carpeta de worktrees)"],
    ["model", "Modelo para los agentes (vacío = el de opencode por defecto)"],
    ["base", "Rama a la que irán las PRs"],
    ["prod", "Rama que despliega a producción"],
  ];
  if (answers.agy === "si") texts.push(
    ["agyModel", "Modelo de agy para dev-agy (agy models)"],
    ["agyProModel", "Modelo de agy para dev-agy-pro, tareas pesadas ('no' = sin dev-agy-pro)"],
    ["agyReviewerModel", "Modelo de agy para reviewer-agy, segundo revisor de otra familia ('no' = sin reviewer-agy)"]);
  // En --update, de los textos solo se preguntan los modelos de agy que aún no tienen respuesta en kit.json.
  const AGY_TEXTS = ["agyModel", "agyProModel", "agyReviewerModel"];
  const askText = (key) => !UPDATE || (AGY_TEXTS.includes(key) && (!previous || previous[key] === undefined || (key === "agyModel" && pending.includes("agy"))));
  for (const [key, label] of texts) {
    if (key in fromFlags) { answers[key] = fromFlags[key]; continue; }
    const def = base[key] ?? "";
    if (!interactive || !askText(key)) { answers[key] = def; continue; }
    const raw = await prompt(`${label} [${def}]: `);
    answers[key] = raw || def;
  }

  // De una instalación anterior a 0.6.0: el único dev-agy usaba gemini-pro-orchestrator-neon por defecto.
  // Ese modelo pasa a dev-agy-pro y dev-agy toma el nuevo por defecto (salvo que se indique otro).
  if (UPDATE && previous && previous.agy === "si" && previous.agyProModel === undefined && previous.agyModel === "gemini-pro-orchestrator-neon"
      && fromFlags.agyModel === undefined && answers.agyModel === "gemini-pro-orchestrator-neon") {
    answers.agyModel = "gemini-helium-high";
    if (fromFlags.agyProModel === undefined && answers.agyProModel === undefined) answers.agyProModel = "gemini-pro-orchestrator-neon";
    say("~", "dev-agy pasa a gemini-helium-high y gemini-pro-orchestrator-neon queda para dev-agy-pro (cámbialo con --agy-model / --agy-pro-model)");
  }
  answers.agyModel ??= fromFlags.agyModel ?? base.agyModel ?? "gemini-helium-high";
  answers.agyProModel ??= fromFlags.agyProModel ?? base.agyProModel ?? "gemini-pro-orchestrator-neon";
  answers.agyReviewerModel ??= fromFlags.agyReviewerModel ?? base.agyReviewerModel ?? "gemini-helium-high";
  for (const k of ["agyProModel", "agyReviewerModel"]) if (!String(answers[k] || "").trim() || /^no$/i.test(String(answers[k]).trim())) answers[k] = "no";
  let moveLegacy = !!args.flags["move-legacy"];
  if (interactive && !UPDATE && !moveLegacy && legacyFound().length) {
    console.log(`\nHay agentes que no son de la fábrica: ${legacyFound().join(", ")}`);
    const raw = (await prompt("¿Moverlos a .opencode/_legacy-agents/ para que opencode no los cargue? (s/n) [s]: ")).toLowerCase();
    moveLegacy = raw === "" || raw.startsWith("s") || raw.startsWith("y");
  }

  if (interactive) {
    console.log("\nResumen:");
    console.log(summary(answers).map((l) => "  " + l).join("\n"));
    const ok = (await prompt(`\n¿${UPDATE ? "Actualizar" : "Instalar"} con esto? (s/n) [s]: `)).toLowerCase();
    rl.close(); process.stdin.pause();
    if (ok && !ok.startsWith("s") && !ok.startsWith("y")) { console.log("Cancelado. No se ha copiado nada."); process.exit(0); }
  }
  return { answers, moveLegacy };
}

function label(key, v) { return (Array.isArray(v) ? v : [v]).map((x) => CHOICES[key].options[x]).join(", "); }
function summary(a) {
  return [
    `Frontend: ${label("frontend", a.frontend)}`,
    `Backend: ${label("backend", a.backend)}`,
    `Base de datos: ${label("db", a.db)}`,
    `ORM / migraciones: ${label("orm", a.orm)}`,
    `Despliegue: ${label("deploy", a.deploy)}`,
    `Gestor de paquetes: ${label("pm", a.pm)}`,
    `Tests e2e: ${label("e2e", a.e2e)}`,
    `Monorepo: ${label("monorepo", a.monorepo)}`,
    `Entrega: ${label("entrega", a.entrega)}`,
    `Confirmar antes de cada PR: ${label("confirmar", a.confirmar)}`,
    `Agentes con agy: ${a.agy === "si" ? `dev-agy (${a.agyModel}) · dev-agy-pro (${a.agyProModel}) · reviewer-agy (${a.agyReviewerModel})` : "no"}`,
    `Nombre: ${a.name}   Modelo: ${a.model || "(por defecto)"}   Rama PRs: ${a.base}   Rama producción: ${a.prod}`,
  ];
}

// ---------- render ----------
function tagsOf(a) {
  const t = new Set();
  for (const k of ["frontend", "backend", "db", "deploy"]) for (const v of a[k]) t.add(`${{ frontend: "fe", backend: "be", db: "db", deploy: "deploy" }[k]}:${v}`);
  t.add(`orm:${a.orm}`); t.add(`e2e:${a.e2e}`); t.add(`pm:${a.pm}`); t.add(`monorepo:${a.monorepo}`); t.add(`agy:${a.agy || "no"}`); t.add(`agypro:${a.agy === "si" && a.agyProModel !== "no" ? "si" : "no"}`); t.add(`agyrev:${a.agy === "si" && a.agyReviewerModel !== "no" ? "si" : "no"}`);
  return t;
}
function makeRender(a) {
  const tags = tagsOf(a);
  const pm = PM[a.pm];
  const vars = {
    NAME: a.name, BASE: a.base, PROD: a.prod, MODEL: a.model,
    // Un dev no abre PRs contra ramas protegidas, salvo contra la rama base del proyecto (aunque sea main o master).
    DENY_PR_BASES: [...new Set(["main", "master", a.prod])].filter((b) => b !== a.base)
      .flatMap((b) => [`  - { action: shell, resource: "gh pr*--base ${b}*", effect: deny }`, `  - { action: shell, resource: "gh pr*-B ${b}*", effect: deny }`]).join("\n"),
    INSTALL: pm.install, RUN: pm.run, TEST_TARGETED: a.monorepo === "yes" ? pm.mono : pm.single,
    E2E_CMD: E2E_CMD[a.e2e], MONOREPO: a.monorepo === "yes" ? "sí" : "no",
    STACK_NOTES: summary(a).slice(0, 8).map((l) => `- ${l}`).join("\n"),
    ENTREGA: a.entrega, CONFIRMAR: a.confirmar === "si" ? "sí" : "no", AGY_MODEL: a.agyModel || "gemini-helium-high", AGY_PRO_MODEL: a.agyProModel, AGY_REV_MODEL: a.agyReviewerModel,
  };
  return (text) => {
    let out = a.model ? text : text.replace(/^model: \{\{MODEL\}\}\r?\n/gm, "");
    for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{{${k}}}`, v);
    // Bloques condicionales dentro de una misma línea: <!-- >>> when:x -->texto<!-- <<< when:x -->
    out = out.replace(/<!-- >>> when:([\w:|.-]+) -->([^\n]*?)<!-- <<< when:\1 -->/g, (_, c, body) => (c.split("|").some((x) => tags.has(x)) ? body : ""));
    const kept = [];
    const stack = [];
    for (const line of out.split("\n")) {
      const m = line.match(/(>>>|<<<) when:([\w:|.-]+)/);
      if (m) {
        if (m[1] === ">>>") stack.push(m[2].split("|").some((c) => tags.has(c)));
        else stack.pop();
        continue;
      }
      if (stack.every(Boolean)) kept.push(line);
    }
    return kept.join("\n");
  };
}

// ---------- archivos ----------
const rel = (p) => path.relative(ROOT, p) || ".";
const say = (sym, msg) => console.log(`  ${sym} ${msg}`);
function walk(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])); }
function write(dst, content) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, content); }
function placeKit(dst, content) {
  const exists = fs.existsSync(dst);
  if (exists && fs.readFileSync(dst, "utf8") === content) return say("=", rel(dst));
  if (exists && !UPDATE) { write(dst + ".factory", content); return say("!", `${rel(dst)} ya existe y es distinto. Revisa ${rel(dst)}.factory`); }
  write(dst, content); say(exists ? "~" : "+", rel(dst));
}
function placeUser(dst, content) {
  if (fs.existsSync(dst)) {
    if (fs.readFileSync(dst, "utf8") === content) return say("=", rel(dst));
    write(dst + ".factory", content);
    return say("!", `${rel(dst)} ya existe: no lo toco. Versión nueva para comparar: ${rel(dst)}.factory`);
  }
  write(dst, content); say("+", rel(dst));
}
function legacyFound() {
  const oc = path.join(ROOT, ".opencode");
  const out = [];
  for (const d of ["agent", "mode", "modes"]) if (fs.existsSync(path.join(oc, d))) out.push(`.opencode/${d}/`);
  const ag = path.join(oc, "agents");
  if (fs.existsSync(ag)) for (const f of fs.readdirSync(ag)) if (f.endsWith(".md") && !FACTORY_AGENTS.includes(f.slice(0, -3))) out.push(`.opencode/agents/${f}`);
  return out;
}
function moveLegacy() {
  const oc = path.join(ROOT, ".opencode");
  const legacy = path.join(oc, "_legacy-agents");
  const move = (src) => {
    fs.mkdirSync(legacy, { recursive: true });
    let dst = path.join(legacy, path.basename(src)); let n = 1;
    while (fs.existsSync(dst)) dst = path.join(legacy, `${path.parse(src).name}-${n++}${path.extname(src)}`);
    fs.renameSync(src, dst); say(">", `${rel(src)} -> ${rel(dst)}`);
  };
  for (const d of ["agent", "mode", "modes"]) {
    const dir = path.join(oc, d);
    if (fs.existsSync(dir)) { for (const f of fs.readdirSync(dir)) move(path.join(dir, f)); fs.rmdirSync(dir); }
  }
  const ag = path.join(oc, "agents");
  if (fs.existsSync(ag)) for (const f of fs.readdirSync(ag)) if (f.endsWith(".md") && !FACTORY_AGENTS.includes(f.slice(0, -3))) move(path.join(ag, f));
}
function agentsBlock() {
  const block = fs.readFileSync(path.join(TPL, "agents-block.md"), "utf8").trimEnd();
  const file = path.join(ROOT, "AGENTS.md");
  if (!fs.existsSync(file)) { write(file, block + "\n"); return say("+", "AGENTS.md (solo el bloque de la fábrica; añade encima las reglas de tu proyecto)"); }
  const cur = fs.readFileSync(file, "utf8");
  const re = /<!-- ai-factory:start -->[\s\S]*?<!-- ai-factory:end -->/;
  if (re.test(cur)) {
    const next = cur.replace(re, block);
    if (next === cur) return say("=", "AGENTS.md (bloque de la fábrica)");
    fs.writeFileSync(file, next); return say("~", "AGENTS.md (bloque de la fábrica actualizado; lo demás no se toca)");
  }
  fs.writeFileSync(file, cur.trimEnd() + "\n\n" + block + "\n");
  say("+", "AGENTS.md (bloque de la fábrica añadido al final)");
}
function gitignore() {
  const file = path.join(ROOT, ".gitignore");
  const wanted = fs.readFileSync(path.join(TPL, "gitignore.txt"), "utf8").split(/\r?\n/).filter(Boolean);
  const cur = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const have = new Set(cur.split(/\r?\n/).map((l) => l.trim()));
  const missing = wanted.filter((l) => !l.startsWith("#") && !have.has(l));
  if (!missing.length) return say("=", ".gitignore");
  const header = cur.includes(wanted[0]) ? "" : wanted[0] + "\n";
  fs.writeFileSync(file, cur + (cur && !cur.endsWith("\n") ? "\n" : "") + (cur ? "\n" : "") + header + missing.join("\n") + "\n");
  say("+", `.gitignore (${missing.join(", ")})`);
}

// ---------- ejecución ----------
console.log(`\nAI Factory ${VERSION} — ${UPDATE ? "actualizar" : "instalar"} en ${ROOT}\n`);
if (!fs.existsSync(path.join(ROOT, "package.json")) && !fs.existsSync(path.join(ROOT, ".git"))) {
  console.log("  ! Esta carpeta no tiene package.json ni .git. ¿Seguro que es la raíz del proyecto?\n");
}
const { answers, moveLegacy: doMove } = await ask();
if (BR.known) for (const [k, label] of [["base", "La rama de las PRs"], ["prod", "La rama de producción"]]) {
  if (!BR.known.has(answers[k])) console.log(`\n  ! ${label} es "${answers[k]}", pero esa rama no existe en tu repo (ramas: ${[...BR.known].filter((n) => !n.includes("/")).slice(0, 8).join(", ")}).\n    Si no es correcta, vuelve a ejecutar con --${k} <rama>${UPDATE ? " y cámbiala también en .factory/profile.md" : ""}.`);
}
const render = makeRender(answers);

console.log(`\nCopiando...\n`);
if (!UPDATE && doMove) moveLegacy();
const keptModels = {};
// Agentes: se conserva el `model:` que ya tenga cada uno en el proyecto, salvo que pases --model.
function placeAgent(dst, content) {
  if (args.values.model === undefined && fs.existsSync(dst)) {
    const cur = fs.readFileSync(dst, "utf8").match(/^model:\s*(\S.*?)\s*$/m);
    if (cur) {
      const line = `model: ${cur[1]}`;
      content = /^model:.*$/m.test(content) ? content.replace(/^model:.*$/m, line) : content.replace(/^(mode:.*)$/m, `$1\n${line}`);
      keptModels[path.basename(dst, ".md")] = cur[1];
    }
  }
  placeKit(dst, content);
}
for (const f of walk(path.join(TPL, "opencode"))) {
  const dst = path.join(ROOT, ".opencode", path.relative(path.join(TPL, "opencode"), f));
  // Agentes con agy: solo los elegidos; los que se quitan se borran del proyecto.
  const agyOn = answers.agy === "si", proOn = agyOn && answers.agyProModel !== "no", revOn = agyOn && answers.agyReviewerModel !== "no";
  const drop = (file, why) => { if (fs.existsSync(file)) { fs.rmSync(file); say("-", `${path.relative(ROOT, file)} (${why})`); } };
  if (/agents[\\/]dev-agy\.md$/.test(f)) {
    const tpl = render(fs.readFileSync(f, "utf8"));
    const pro = path.join(path.dirname(dst), "dev-agy-pro.md");
    if (!agyOn) { drop(dst, "agy desactivado"); drop(pro, "agy desactivado"); continue; }
    placeAgent(dst, tpl.replaceAll("{{AGY_AGENT}}", "dev-agy").replaceAll("{{AGY_AGENT_MODEL}}", answers.agyModel)
      .replaceAll("{{AGY_AGENT_DESC}}", "Dev externo de la AI Factory con Antigravity CLI (agy). Para las tareas que reparto.md o el dueño le asignen. Es un puente - no programa - lanza agy con el encargo en la carpeta de la tarea, espera, devuelve su informe y, cuando se lo piden, hace push y crea la PR con un script que bloquea ramas protegidas."));
    if (proOn) placeAgent(pro, tpl.replaceAll("{{AGY_AGENT}}", "dev-agy-pro").replaceAll("{{AGY_AGENT_MODEL}}", answers.agyProModel)
      .replaceAll("{{AGY_AGENT_DESC}}", "Dev externo de la AI Factory con Antigravity CLI (agy) y un modelo más potente. Para las tareas más pesadas, según reparto.md o el dueño. Es un puente - no programa - lanza agy con el encargo en la carpeta de la tarea, espera, devuelve su informe y, cuando se lo piden, hace push y crea la PR con un script que bloquea ramas protegidas."));
    else drop(pro, "dev-agy-pro desactivado");
    continue;
  }
  if (/agents[\\/]reviewer-agy\.md$/.test(f) || /references[\\/]agy-revision\.md$/.test(f)) {
    if (!revOn) { drop(dst, "reviewer-agy desactivado"); continue; }
  }
  if (/references[\\/]agy-reglas\.md$/.test(f) && !agyOn) { drop(dst, "agy desactivado"); continue; }
  let content = render(fs.readFileSync(f, "utf8"));
  if (path.basename(path.dirname(f)) === "agents" && f.endsWith(".md")) placeAgent(dst, content);
  else placeKit(dst, content);
}
for (const f of ["README.md", "DRILL.md"]) placeKit(path.join(ROOT, ".factory", f), render(fs.readFileSync(path.join(TPL, "factory", f), "utf8")));
for (const f of ["main-only.mjs", "clean-task.mjs", "metricas.mjs", "services.mjs"]) placeKit(path.join(ROOT, ".factory", "bin", f), fs.readFileSync(path.join(TPL, "factory", "bin", f), "utf8"));
if (answers.agy === "si") {
  placeKit(path.join(ROOT, ".factory", "bin", "agy-dev.mjs"), fs.readFileSync(path.join(TPL, "factory", "bin", "agy-dev.mjs"), "utf8"));
  const jsonPath = (p) => JSON.stringify(p).slice(1, -1); // ruta absoluta escapada para JSON (barras de Windows)
  const agyRef = fs.readFileSync(path.join(TPL, "factory", "agy-permisos.json"), "utf8")
    .replaceAll("{{ROOT_JSON}}", jsonPath(ROOT)).replaceAll("{{WORKTREES_JSON}}", jsonPath(path.resolve(ROOT, "..", `${answers.name}.worktrees`)));
  const agyPerms = JSON.parse(agyRef);
  agyPerms.permissions.allow.push(...agyCommands(answers).map((c) => `command(${c})`));
  placeKit(path.join(ROOT, ".factory", "agy-permisos.json"), JSON.stringify(agyPerms, null, 2) + "\n");
  if (!args.flags["sin-config-agy"]) mergeAgySettings(agyPerms);
} else for (const f of [path.join(".factory", "bin", "agy-dev.mjs"), path.join(".factory", "agy-permisos.json")]) {
  if (fs.existsSync(path.join(ROOT, f))) { fs.rmSync(path.join(ROOT, f)); say("-", `${f} (dev-agy desactivado)`); }
}
agentsBlock();
for (const o of OBSOLETE) {
  const f = path.join(ROOT, o);
  if (fs.existsSync(f)) { fs.rmSync(f); say("-", `${o} (ya no se usa)`); }
}

if (!UPDATE) {
  placeUser(path.join(ROOT, "opencode.jsonc"), render(fs.readFileSync(path.join(TPL, "opencode.jsonc"), "utf8")));
  placeUser(path.join(ROOT, ".factory", "profile.md"), render(fs.readFileSync(path.join(TPL, "factory", "profile.md"), "utf8")));
  for (const f of ["sesiones.md", "backlog.md"]) placeUser(path.join(ROOT, ".factory", "state", f), fs.readFileSync(path.join(TPL, "factory", "state", f), "utf8"));
  for (const d of ["dispatch", "reports", "reviews", "stories"]) fs.mkdirSync(path.join(ROOT, ".factory", "state", d), { recursive: true });
  placeUser(path.join(ROOT, ".engram", "config.json"), JSON.stringify({ project_name: answers.name }, null, 2) + "\n");
  gitignore();
  const left = legacyFound();
  if (left.length) say("!", `Siguen agentes que no son de la fábrica (opencode los carga): ${left.join(", ")}`);
}

// Comandos del proyecto que agy puede ejecutar en modo sin interfaz (lo que no está en allow se deniega).
// Los del gestor de paquetes elegido y los scripts del contrato: test:all, test:e2e y db:migrate:local llevan
// la guardia (fallan en un worktree); db:migrate, db:push y db:seed* no se permiten nunca.
function agyCommands(a) {
  const run = PM[a.pm].run; // "pnpm", "npm run", "yarn", "bun run"
  const base = {
    pnpm: ["pnpm install", "pnpm test", "pnpm --filter", "pnpm exec vitest", "pnpm exec tsc", "pnpm exec eslint"],
    npm: ["npm ci", "npm install", "npm test", "npm run test", "npx vitest", "npx tsc", "npx eslint"],
    yarn: ["yarn install", "yarn test", "yarn workspace", "yarn vitest", "yarn tsc", "yarn eslint"],
    bun: ["bun install", "bun test", "bun run test", "bun --filter", "bunx vitest", "bunx tsc", "bunx eslint"],
  }[a.pm];
  const scripts = ["lint", "typecheck", "test:all"];
  if (a.e2e !== "none") scripts.push("test:e2e");
  const hasDb = (v) => [].concat(v || []).flatMap((x) => String(x).split(",")).some((x) => x && x !== "none");
  if (hasDb(a.db) || hasDb(a.orm)) scripts.push("db:generate", "db:migrate:local");
  return [...base, ...scripts.map((x) => `${run} ${x}`)];
}

// Fusiona en la configuración GLOBAL de agy lo que necesita la fábrica: confianza en la carpeta del
// proyecto y en la de sus worktrees, y las reglas deny/allow. Solo añade (nunca quita nada tuyo) y guarda
// una copia de seguridad antes de cambiar el archivo. agy solo lee permisos y confianza de ahí.
function mergeAgySettings(ref) {
  const file = path.join(os.homedir(), ".gemini", "antigravity-cli", "settings.json");
  let cur = {};
  if (fs.existsSync(file)) {
    try { cur = JSON.parse(fs.readFileSync(file, "utf8")); }
    catch { say("!", `No toco ${file}: no es un JSON válido. Copia a mano lo de .factory/agy-permisos.json.`); return; }
  }
  const key = (s) => (process.platform === "win32" ? String(s).toLowerCase().replace(/\//g, "\\") : String(s));
  const added = [];
  const union = (target, items, label) => {
    const have = new Set(target.map(key));
    for (const it of items) if (!have.has(key(it))) { target.push(it); have.add(key(it)); added.push(`${label} ${it}`); }
  };
  cur.trustedWorkspaces = Array.isArray(cur.trustedWorkspaces) ? cur.trustedWorkspaces : [];
  union(cur.trustedWorkspaces, ref.trustedWorkspaces, "trustedWorkspaces +");
  cur.permissions = cur.permissions && typeof cur.permissions === "object" ? cur.permissions : {};
  for (const list of ["deny", "allow"]) {
    cur.permissions[list] = Array.isArray(cur.permissions[list]) ? cur.permissions[list] : [];
    union(cur.permissions[list], ref.permissions[list], `permissions.${list} +`);
  }
  if (!added.length) { say("=", `${file} (agy ya tenía lo necesario)`); return; }
  if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.ai-factory.bak`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(cur, null, 2) + "\n");
  const n = (pre) => added.filter((a) => a.startsWith(pre)).length;
  say("~", `${file} (copia en settings.json.ai-factory.bak)`);
  for (const a of added.filter((x) => x.startsWith("trustedWorkspaces"))) console.log(`      ${a}`);
  if (n("permissions.deny")) console.log(`      permissions.deny + ${n("permissions.deny")} reglas`);
  if (n("permissions.allow")) console.log(`      permissions.allow + ${n("permissions.allow")} reglas`);
}

// Reparto de agentes: archivo del proyecto. Se crea si falta (también en --update); nunca se pisa.
{
  const dst = path.join(ROOT, ".factory", "reparto.md");
  if (!fs.existsSync(dst)) {
    write(dst, render(fs.readFileSync(path.join(TPL, "factory", "reparto.md"), "utf8")));
    say("+", `${rel(dst)} (plantilla: ejecuta /reparto en opencode para adaptarlo a este proyecto)`);
  }
}

if (fs.existsSync(path.join(ROOT, ".factory", "state", "decisions.jsonl"))) say("!", ".factory/state/decisions.jsonl ya no se usa (las decisiones van al issue y a Engram). Puedes borrarlo.");
write(kitJsonPath, JSON.stringify({ version: VERSION, ...answers, ...(Object.keys(keptModels).length ? { agentModels: keptModels } : {}) }, null, 2) + "\n");
say("~", `.factory/kit.json (versión ${VERSION} y tus respuestas)`);

console.log("\nLeyenda: + creado · ~ actualizado · = sin cambios · - borrado (obsoleto) · > movido · ! revisar");
if (UPDATE) {
  console.log("\nNo se han tocado: opencode.jsonc, .factory/profile.md, .factory/state/ ni tus reglas de AGENTS.md.");
  console.log("Si cambiaste el stack, el opencode.jsonc nuevo no se aplica solo: compáralo con template/opencode.jsonc del kit.");
} else {
  console.log(`
Siguiente:
  1. Revisa .factory/profile.md: cambia cada VERIFICAR/CREAR/TODO por el dato real.
  2. Escribe las reglas de tu proyecto en AGENTS.md (encima del bloque de la fábrica)
     y, si es un monorepo, un AGENTS.md por app o paquete.
  3. Abre opencode en la raíz del proyecto y pregúntale al orquestador:
     "¿Qué subagentes puedes lanzar?". Después, el simulacro: .factory/DRILL.md`);
}
console.log("");

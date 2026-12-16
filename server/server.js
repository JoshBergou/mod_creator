// Serveur local unique : page statique + ecriture du mod dans un dossier.
// Aucune telemetrie, aucun compte, aucune requete sortante.
const express = require("express");
const path = require("path");
const fs = require("fs");
const os = require("os");

const app = express();
const PORT = 5173;
const HOST = "127.0.0.1";

app.use(express.json({ limit: "30mb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

// Les generateurs de src/ sont partages entre le navigateur et Vitest ;
// sans build, il faut donc les servir tels quels.
app.use("/src", express.static(path.join(__dirname, "..", "src")));

// Dans le navigateur, les imports relatifs des generateurs resolvent
// public/js/escape.js en URL /public/js/escape.js : servir aussi le
// dossier public sous /public (meme contenu qu'a la racine).
app.use("/public", express.static(path.join(__dirname, "..", "public")));

// JSZip servi depuis node_modules pour l'export ZIP cote navigateur.
app.get("/vendor/jszip.min.js", (req, res) => {
  res.sendFile(require.resolve("jszip/dist/jszip.min.js"));
});

// js-yaml sert a la validation YAML cote navigateur (onglet Apercu).
app.get("/vendor/js-yaml.min.js", (req, res) => {
  const pkg = path.dirname(require.resolve("js-yaml/package.json"));
  res.sendFile(path.join(pkg, "dist", "js-yaml.min.js"));
});

// Dossier de donnees de l'application Ragnarok Offline, selon l'OS.
function appDataDir() {
  const home = os.homedir();
  if (process.platform === "win32" && process.env.APPDATA) return path.join(process.env.APPDATA, "Ragnarok Offline");
  if (process.platform === "darwin") return path.join(home, "Library", "Application Support", "Ragnarok Offline");
  return path.join(home, ".local", "share", "Ragnarok Offline");
}

// Chemin relatif sur : refuse absolu, "..", lettres de lecteur, antislashs.
function safeRel(p) {
  if (typeof p !== "string" || !p.trim()) return null;
  if (/^[a-z]:/i.test(p)) return null;
  const norm = path.posix.normalize(p.replace(/\\/g, "/"));
  if (norm.startsWith("/") || norm.split("/").some((s) => s === "..")) return null;
  return norm;
}

// POST /api/write  { name, files: { "chemin/relatif": "contenu" } }
// Ecrit les fichiers du mod dans <app data>/state/mods/<name>.
// Un basePath absolu peut remplacer la destination (usage avance).
app.post("/api/write", (req, res) => {
  const { name, basePath, files } = req.body || {};
  let base;
  if (typeof basePath === "string" && basePath.trim()) {
    base = path.resolve(basePath.trim());
    if (!path.isAbsolute(base)) return res.status(400).json({ error: "basePath doit etre un chemin absolu" });
  } else {
    if (typeof name !== "string" || !/^[a-z0-9][a-z0-9_-]*$/.test(name))
      return res.status(400).json({ error: "nom de mod invalide (minuscules, chiffres, tirets, underscores)" });
    base = path.join(appDataDir(), "state", "mods", name);
  }

  // Creer le dossier cible s'il manque : cas normal d'un nouveau mod.
  if (!fs.existsSync(base)) {
    try {
      fs.mkdirSync(base, { recursive: true });
    } catch (e) {
      return res.status(400).json({ error: "dossier non creable : " + String((e && e.message) || e) });
    }
  }

  const entries = Object.entries(files || {});
  if (entries.length > 2000)
    return res.status(400).json({ error: "plus de 2000 fichiers" });

  let written = 0;
  try {
    for (const [rel, content] of entries) {
      const safe = safeRel(rel);
      if (!safe) return res.status(400).json({ error: "chemin interdit : " + rel });
      if (typeof content !== "string" || content.length > 8 * 1024 * 1024)
        return res.status(400).json({ error: "contenu invalide : " + rel });
      const target = path.join(base, safe);
      // Le chemin resolu doit rester sous base (garde-fou supplementaire).
      if (path.relative(base, target).startsWith(".."))
        return res.status(400).json({ error: "sortie du dossier : " + rel });
      fs.mkdirSync(path.dirname(target), { recursive: true });
      // Fins de ligne normalisees en \n, quel que soit l'OS.
      fs.writeFileSync(target, content.replace(/\r\n/g, "\n"), "utf8");
      written++;
    }
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
  res.json({ ok: true, written, dir: base });
});

app.listen(PORT, HOST, () => {
  console.log("RO Mod Creator pret : http://" + HOST + ":" + PORT);
});

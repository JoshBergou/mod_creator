// Onglet Sprites (GRF) : ouvrir un .grf local (data.grf ou GRF perso),
// chercher un sprite, le previsualiser (SPR statique ou animation ACT),
// l'extraire, et copier son nom pour les champs Sprite / AegisName /
// resource. Lecteur adapte de character-forge-npc (MIT). Lecture 100 %
// locale : le fichier n'est envoye nulle part.
import { h, field, input } from "../form.js";
import { openGrf, readGrfEntry } from "../../../src/grf/grf-archive.js";
import { createPart, composeAction, drawComposition, enumerateActions, rgbaImage, parseSpr } from "../../../src/grf/sprite-engine.js";

const ENCODINGS = ["euc-kr", "windows-1252", "utf-8"];
let previewTimer = null;

export const grfTab = {
  render(el) {
    if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
    let grf = null;
    let filter = "";
    let prefix = "";
    let selected = null;
    const LIMIT = 400;

    const panel = h("section", { class: "panel" }, h("h2", { text: "Sprites depuis un .grf" }));
    const status = h("p", { class: "hint", text: "Ouvrez votre data.grf (ou un GRF personnalise). Lecture locale : rien ne quitte votre machine." });
    const warn = h("p", { class: "warn", style: "display:none" });
    const fileInput = h("input", { type: "file", accept: ".grf" });
    const searchInput = input("", (v) => { filter = v.toLowerCase(); drawList(); });
    const quickDiv = h("div", { class: "actions" });
    const listDiv = h("ul", { class: "filelist" });
    const detailMsg = h("p", { class: "hint" });
    const previewMsg = h("p", { class: "hint" });
    const previewDiv = h("div");
    const detail = h("div", { class: "panel", style: "display:none" });

    fileInput.addEventListener("change", () => onFile(fileInput.files[0]));

    panel.appendChild(field("Fichier .grf", fileInput));
    panel.appendChild(status);
    panel.appendChild(warn);
    panel.appendChild(field("Recherche (dans le nom de fichier)", searchInput, "ex : kafra, poring, apple"));
    panel.appendChild(quickDiv);
    panel.appendChild(h("p", { class: "hint", text: "Un sprite de PNJ se reference par son nom de fichier (sans extension) dans le champ Sprite. Pour un monstre, l'AegisName doit correspondre au nom du fichier dans sprite/ (sans extension, en MAJUSCULES). Pour un objet, utilisez le nom du fichier comme resource dans l'onglet Objet." }));
    panel.appendChild(listDiv);
    panel.appendChild(detail);
    el.appendChild(panel);

    for (const q of [
      { label: "Tout sprite/", prefix: "sprite/" },
      { label: "NPC", prefix: "sprite/NPC/" },
      { label: "Textures", prefix: "data/texture/" },
      { label: "System/Lua", prefix: "System/" },
    ]) {
      quickDiv.appendChild(h("button", { text: q.label, onclick: () => { prefix = q.prefix; drawList(); } }));
    }

    async function openWithEncoding(file) {
      let lastError = null;
      for (const encoding of ENCODINGS) {
        try {
          const archive = await openGrf(file, encoding);
          return archive;
        } catch (e) {
          lastError = e;
          if (!/decode GRF filenames/i.test(e.message)) throw e;
        }
      }
      throw lastError;
    }

    async function onFile(file) {
      if (!file) return;
      status.textContent = "Lecture de " + file.name + "...";
      warn.style.display = "none";
      try {
        grf = await openWithEncoding(file);
        status.textContent = file.name + " : " + grf.entries.length + " entrees listees (version GRF 0x" + grf.version.toString(16) + ", encodage " + grf.encoding + ").";
        if (grf.problems.length) {
          warn.style.display = "";
          const shown = grf.problems.slice(0, 5);
          warn.textContent = grf.problems.length + " entrees ignorees (protection ou chemin non supporte) : " + shown.join(" | ") + (grf.problems.length > shown.length ? " ..." : "");
        }
        selected = null;
        drawList();
        drawDetail();
      } catch (e) {
        status.textContent = "";
        warn.style.display = "";
        warn.textContent = "Lecture impossible : " + e.message;
      }
    }

    function matches(path) {
      return path.toLowerCase().startsWith(prefix) && (!filter || path.toLowerCase().includes(filter));
    }

    function drawList() {
      listDiv.textContent = "";
      if (!grf) {
        listDiv.appendChild(h("li", { text: "Aucun .grf ouvert." }));
        return;
      }
      let shown = 0, total = 0;
      for (const en of grf.entries) {
        if (!matches(en.path)) continue;
        total++;
        if (shown >= LIMIT) continue;
        shown++;
        const li = h("li", { text: en.path + "  (" + en.size + " o)" });
        if (selected && selected.path === en.path) li.classList.add("active");
        li.addEventListener("click", () => { selected = en; drawList(); drawDetail(); });
        listDiv.appendChild(li);
      }
      if (total > LIMIT) listDiv.appendChild(h("li", { text: "... " + (total - LIMIT) + " autres : affinez avec la recherche." }));
      if (!total) listDiv.appendChild(h("li", { text: "Aucun fichier pour ce filtre." }));
    }

    function spriteName(path) {
      const base = path.split("/").pop();
      const i = base.lastIndexOf(".");
      return i > 0 ? base.slice(0, i) : base;
    }

    function copy(text, label) {
      const done = () => { detailMsg.textContent = label + " copie : " + text; };
      const fallback = () => {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); }
        catch (e) { detailMsg.textContent = "Copie impossible, notez le nom a la main : " + text; }
        ta.remove();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    }

    async function extract(entry) {
      const bytes = await readGrfEntry(grf, entry);
      const blob = new Blob([bytes]);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = entry.path.split("/").pop();
      a.click();
      URL.revokeObjectURL(a.href);
      detailMsg.textContent = "Extrait : " + entry.path;
    }

    function drawDetail() {
      if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
      detail.textContent = "";
      detail.style.display = selected ? "" : "none";
      previewDiv.textContent = "";
      previewMsg.textContent = "";
      if (!selected) return;
      detail.appendChild(h("h2", { text: selected.path }));
      detail.appendChild(h("p", { text: "Taille : " + selected.size + " octets - type d'entree : 0x" + (selected.flags || 0).toString(16) }));
      detail.appendChild(detailMsg);
      detail.appendChild(h("div", { class: "actions" },
        h("button", { class: "primary", text: "Copier le nom (" + spriteName(selected.path) + ")", onclick: () => copy(spriteName(selected.path), "Nom") }),
        h("button", { text: "Copier le chemin complet", onclick: () => copy(selected.path, "Chemin") }),
        h("button", { text: "Extraire le fichier", onclick: () => extract(selected).catch((e) => { detailMsg.textContent = "Extraction impossible : " + e.message; }) })));
      detail.appendChild(h("p", { class: "hint", text: "Collez ensuite le nom dans le champ Sprite (onglet NPC ou Quete) ou comme resource (onglet Objet). Pour un monstre, utilisez ce nom en MAJUSCULES comme AegisName (onglet Mob), le client retrouve le sprite tout seul." }));
      const lower = selected.path.toLowerCase();
      if (lower.endsWith(".spr")) showSpritePreview(selected);
      else if (lower.endsWith(".act")) showActNote(selected);
    }

    function findPair(entry, ext) {
      const base = entry.path.slice(0, -4).toLowerCase();
      return grf.entries.find((e) => e.path.toLowerCase() === base + ext);
    }

    async function loadPair(sprEntry) {
      const actEntry = findPair(sprEntry, ".act");
      const sprBytes = await readGrfEntry(grf, sprEntry);
      const actBytes = actEntry ? await readGrfEntry(grf, actEntry) : null;
      return { actEntry, sprBytes, actBytes };
    }

    function showActNote(actEntry) {
      const sprEntry = findPair(actEntry, ".spr");
      previewMsg.textContent = sprEntry
        ? "Cliquez sur le fichier .spr associe (" + sprEntry.path + ") pour voir l'animation."
        : "Aucun .spr associe dans cette archive : impossible de previsualiser.";
      detail.appendChild(previewMsg);
    }

    function showSpritePreview(sprEntry) {
      detail.appendChild(previewDiv);
      detail.appendChild(previewMsg);
      previewMsg.textContent = "Chargement de l'apercu...";
      loadPair(sprEntry).then(({ actEntry, sprBytes, actBytes }) => {
        if (!grf || !selected || selected.path !== sprEntry.path) return;
        previewDiv.textContent = "";
        if (actBytes) showAnimated(sprBytes, actBytes, sprEntry.path);
        else showStatic(sprBytes);
        previewMsg.textContent = actEntry
          ? "Apercu : " + sprEntry.path + " + " + actEntry.path + "."
          : "SPR sans ACT associe : images affichees sans animation.";
      }).catch((e) => { previewMsg.textContent = "Apercu impossible : " + e.message; });
    }

    function showStatic(sprBytes) {
      const spr = parseSpr(sprBytes);
      let drawn = 0;
      for (const image of spr.images) {
        if (drawn >= 12) break;
        const canvas = document.createElement("canvas");
        canvas.width = image.width; canvas.height = image.height;
        canvas.style.cssText = "image-rendering:pixelated;margin:2px;vertical-align:top;background:#222;";
        const ctx = canvas.getContext("2d"), pixels = ctx.createImageData(image.width, image.height);
        pixels.data.set(rgbaImage(spr, image));
        ctx.putImageData(pixels, 0, 0);
        previewDiv.appendChild(canvas);
        drawn++;
      }
      if (!drawn) previewMsg.textContent = "Ce SPR ne contient aucune image affichable.";
    }

    function showAnimated(sprBytes, actBytes, path) {
      const part = createPart(sprBytes, actBytes, { kind: "body", name: spriteName(path) });
      const actions = enumerateActions([part]);
      if (!actions.length) { previewMsg.textContent = "Cet ACT ne contient aucune action."; return; }
      let actionIndex = 0, direction = 0, frameIndex = 0, playing = false;

      const canvas = document.createElement("canvas");
      canvas.style.cssText = "image-rendering:pixelated;background:#222;border:1px solid #555;max-width:100%;";
      const controls = h("div", { class: "actions" });
      const frameInfo = h("span", { class: "hint" });
      const slider = h("input", { type: "range", min: "0", max: "0", value: "0", style: "vertical-align:middle" });
      slider.addEventListener("input", () => { stop(); frameIndex = Number(slider.value); draw(); });
      const playBtn = h("button", { text: "Lecture", onclick: () => (playing ? stop() : play()) });

      function stop() {
        playing = false;
        playBtn.textContent = "Lecture";
        if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
      }
      function play() {
        stop();
        const count = composition ? composition.frames.length : 1;
        if (count < 2) return;
        playing = true;
        playBtn.textContent = "Pause";
        previewTimer = setInterval(() => {
          frameIndex = (frameIndex + 1) % count;
          draw();
        }, Math.max(40, Math.round(composition.delay)) || 100);
      }
      function draw() {
        if (!composition) return;
        const count = composition.frames.length || 1;
        frameIndex = ((frameIndex % count) + count) % count;
        slider.max = String(count - 1);
        slider.value = String(frameIndex);
        frameInfo.textContent = " frame " + (frameIndex + 1) + "/" + count;
        try {
          const maxDim = Math.max(composition.bounds.width, composition.bounds.height);
          const scale = Math.max(1, Math.min(8, Math.floor(300 / Math.max(1, maxDim))));
          drawComposition(canvas, composition, { frameIndex, scale, background: "#222222" });
        } catch (e) {
          previewMsg.textContent = "Rendu impossible : " + e.message;
        }
      }
      function rebuild() {
        try {
          composition = composeAction([part], { actionIndex: actionIndex * 8 + direction });
          frameIndex = 0;
          draw();
        } catch (e) {
          composition = null;
          previewMsg.textContent = e.message;
          canvas.width = 1; canvas.height = 1;
        }
      }
      let composition = null;

      const actionSel = h("select");
      for (const a of actions) {
        const opt = h("option", { text: a.index + " - " + a.label });
        opt.value = String(a.index);
        actionSel.appendChild(opt);
      }
      actionSel.addEventListener("change", () => { actionIndex = Number(actionSel.value); rebuild(); });
      const dirSel = h("select");
      for (let d = 0; d < 8; d++) {
        const opt = h("option", { text: ["Sud", "Sud-Ouest", "Ouest", "Nord-Ouest", "Nord", "Nord-Est", "Est", "Sud-Est"][d] });
        opt.value = String(d);
        dirSel.appendChild(opt);
      }
      dirSel.addEventListener("change", () => { direction = Number(dirSel.value); rebuild(); });

      controls.appendChild(h("span", { text: "Action : " }));
      controls.appendChild(actionSel);
      controls.appendChild(h("span", { text: " Direction : " }));
      controls.appendChild(dirSel);
      controls.appendChild(playBtn);
      controls.appendChild(slider);
      controls.appendChild(frameInfo);
      previewDiv.appendChild(canvas);
      previewDiv.appendChild(controls);
      rebuild();
    }

    drawList();
  },
};

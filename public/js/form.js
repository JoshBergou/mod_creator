// Helpers de formulaire partages par tous les onglets.
import { state } from "./state.js";
import { t } from "./i18n.js";
import { escapeHtml } from "./escape.js";

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (const c of children) el.appendChild(c);
  return el;
}

export function field(label, input, hint) {
  const wrap = h("div", { class: "field" }, h("label", { text: label }));
  wrap.appendChild(input);
  if (hint) wrap.appendChild(h("div", { class: "hint", text: hint }));
  return wrap;
}

export function input(value, onchange, type = "text") {
  const el = h("input", { type });
  el.value = value === undefined || value === null ? "" : value;
  if (onchange) el.addEventListener("change", () => onchange(el.value));
  return el;
}

export function select(value, options, onchange) {
  const el = h("select");
  for (const o of options) {
    const opt = h("option", { value: o.v });
    opt.textContent = o.l;
    el.appendChild(opt);
  }
  el.value = value;
  if (onchange) el.addEventListener("change", () => onchange(el.value));
  return el;
}

// Editeur de liste d'objets : colonnes [{key,label,type}], lignes = rows.
export function tableEditor(columns, rows, onChange) {
  const table = h("table", { class: "editor" });
  const trh = h("tr");
  for (const c of columns) trh.appendChild(h("th", { text: c.label }));
  trh.appendChild(h("th"));
  table.appendChild(trh);
  rows.forEach((row, i) => {
    const tr = h("tr");
    for (const c of columns) {
      const td = h("td");
      td.appendChild(input(row[c.key], (v) => { row[c.key] = c.type === "number" ? Number(v) || 0 : v; onChange(); }, c.type || "text"));
      tr.appendChild(td);
    }
    const td = h("td");
    td.appendChild(h("button", { text: "x", onclick: () => { rows.splice(i, 1); onChange(); } }));
    tr.appendChild(td);
    table.appendChild(tr);
  });
  return table;
}

// Coloration simple : chaines double-quote + commentaires //, tout echappe.
export function highlightCode(src) {
  return String(src).split("\n").map((line) => {
    let rest = line, comment = "";
    const ci = rest.indexOf("//");
    if (ci >= 0) { comment = rest.slice(ci); rest = rest.slice(0, ci); }
    rest = rest.replace(/("[^"]*")/g, (m) => "\u0001" + m + "\u0002");
    let out = escapeHtml(rest).replace(/\u0001/g, '<span class="c-str">').replace(/\u0002/g, "</span>");
    if (comment) out += '<span class="c-com">' + escapeHtml(comment) + "</span>";
    return out;
  }).join("\n");
}

// Bloc d'apercu code ; update(content) le rafraichit.
export function previewBlock(titleKey) {
  const pre = h("pre", { class: "code" });
  const wrap = h("section", { class: "panel" }, h("h2", { text: t(titleKey, "Apercu genere") }), pre);
  return { el: wrap, update: (content) => { pre.innerHTML = highlightCode(content); } };
}

// Abonnement au store nettoye quand l'onglet quitte le DOM.
export function onStateChange(fn) {
  const un = state.subscribe(() => { if (document.contains(document.getElementById("tab-content"))) fn(); });
  return un;
}

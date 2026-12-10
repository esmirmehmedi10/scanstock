/* ScanStock admin: import a whole inventory from a spreadsheet (.xlsx or .csv).
   Uses helpers from admin.html (t, esc, api, ico, toast, S, loadSum, money). */
"use strict";
window.IMP_T = {
en: {"imp.btn":"Import","imp.title":"Import your stock","imp.d":"Add all your items at once from a spreadsheet. Excel, Google Sheets, Numbers and till exports (CSV) all work.",
"imp.s1":"1. Download the template","imp.s1d":"One row per colour and size. Replace the example rows with your items.","imp.tpl":"Download template",
"imp.s2":"2. Upload your file","imp.s2d":".xlsx or .csv, including product exports from SumUp, Lightspeed or Zettle.","imp.pick":"Choose a file",
"imp.read":"Reading file…","imp.bad":"This file couldn't be read. Save it as .xlsx or .csv and try again.","imp.empty":"No rows found in this file.",
"imp.map":"Check the columns","imp.mapD":"We matched your columns automatically. Change any that are wrong.","imp.none":"— not in file —",
"f.name":"Name","f.price":"Price","f.ref":"Reference","f.color":"Colour","f.size":"Size","f.qty":"Quantity",
"imp.sum":"{i} items · {v} colour/size lines · {q} pieces in stock","imp.new":"New","imp.upd":"Update","imp.skip":"{n} rows without a name will be skipped.","imp.more":"and {n} more","imp.needName":"Choose which column holds the item name.",
"imp.go":"Import {n} items","imp.doing":"Importing… {p}%","imp.updNote":"Items with the same name as an existing item get their stock updated.","imp.after":"Print QR labels for all items","imp.again":"Import another file","imp.ok":"Done! {a} items added, {u} updated.","imp.ver":"{n} versions","imp.file":"File",
"tpl.h":"Name|Price|Reference|Colour|Size|Quantity","tpl.ex":"Wool coat|189|WC-01|Camel|S|2\nWool coat|189|WC-01|Camel|M|1\nWool coat|189|WC-01|Navy|M|3\nLeather belt|45|LB-02|||5","tpl.file":"scanstock-template.xlsx"},
fr: {"imp.btn":"Importer","imp.title":"Importez votre stock","imp.d":"Ajoutez tous vos articles en une fois depuis un tableur. Excel, Google Sheets, Numbers et les exports de caisse (CSV) fonctionnent.",
"imp.s1":"1. Téléchargez le modèle","imp.s1d":"Une ligne par couleur et taille. Remplacez les lignes d'exemple par vos articles.","imp.tpl":"Télécharger le modèle",
"imp.s2":"2. Envoyez votre fichier","imp.s2d":".xlsx ou .csv, y compris les exports produits de SumUp, Lightspeed ou Zettle.","imp.pick":"Choisir un fichier",
"imp.read":"Lecture du fichier…","imp.bad":"Ce fichier n'a pas pu être lu. Enregistrez-le en .xlsx ou .csv et réessayez.","imp.empty":"Aucune ligne trouvée dans ce fichier.",
"imp.map":"Vérifiez les colonnes","imp.mapD":"Nous avons associé vos colonnes automatiquement. Corrigez celles qui sont fausses.","imp.none":"— absent du fichier —",
"f.name":"Nom","f.price":"Prix","f.ref":"Référence","f.color":"Couleur","f.size":"Taille","f.qty":"Quantité",
"imp.sum":"{i} articles · {v} lignes couleur/taille · {q} pièces en stock","imp.new":"Nouveau","imp.upd":"Mise à jour","imp.skip":"{n} lignes sans nom seront ignorées.","imp.more":"et {n} autres","imp.needName":"Choisissez la colonne qui contient le nom de l'article.",
"imp.go":"Importer {n} articles","imp.doing":"Import en cours… {p} %","imp.updNote":"Les articles portant le même nom qu'un article existant voient leur stock mis à jour.","imp.after":"Imprimer les étiquettes QR de tous les articles","imp.again":"Importer un autre fichier","imp.ok":"Terminé ! {a} articles ajoutés, {u} mis à jour.","imp.ver":"{n} versions","imp.file":"Fichier",
"tpl.h":"Nom|Prix|Référence|Couleur|Taille|Quantité","tpl.ex":"Manteau en laine|189|WC-01|Camel|S|2\nManteau en laine|189|WC-01|Camel|M|1\nManteau en laine|189|WC-01|Marine|M|3\nCeinture en cuir|45|LB-02|||5","tpl.file":"scanstock-modele.xlsx"},
de: {"imp.btn":"Importieren","imp.title":"Bestand importieren","imp.d":"Fügen Sie alle Artikel auf einmal aus einer Tabelle hinzu. Excel, Google Sheets, Numbers und Kassen-Exporte (CSV) funktionieren.",
"imp.s1":"1. Vorlage herunterladen","imp.s1d":"Eine Zeile pro Farbe und Größe. Ersetzen Sie die Beispielzeilen durch Ihre Artikel.","imp.tpl":"Vorlage herunterladen",
"imp.s2":"2. Datei hochladen","imp.s2d":".xlsx oder .csv, auch Produkt-Exporte von SumUp, Lightspeed oder Zettle.","imp.pick":"Datei auswählen",
"imp.read":"Datei wird gelesen…","imp.bad":"Diese Datei konnte nicht gelesen werden. Speichern Sie sie als .xlsx oder .csv und versuchen Sie es erneut.","imp.empty":"In dieser Datei wurden keine Zeilen gefunden.",
"imp.map":"Spalten prüfen","imp.mapD":"Wir haben Ihre Spalten automatisch zugeordnet. Korrigieren Sie falsche Zuordnungen.","imp.none":"— nicht in der Datei —",
"f.name":"Name","f.price":"Preis","f.ref":"Referenz","f.color":"Farbe","f.size":"Größe","f.qty":"Menge",
"imp.sum":"{i} Artikel · {v} Farb-/Größenzeilen · {q} Stück auf Lager","imp.new":"Neu","imp.upd":"Aktualisieren","imp.skip":"{n} Zeilen ohne Namen werden übersprungen.","imp.more":"und {n} weitere","imp.needName":"Wählen Sie die Spalte mit dem Artikelnamen.",
"imp.go":"{n} Artikel importieren","imp.doing":"Wird importiert… {p} %","imp.updNote":"Artikel mit gleichem Namen wie ein vorhandener Artikel bekommen ihren Bestand aktualisiert.","imp.after":"QR-Etiketten für alle Artikel drucken","imp.again":"Weitere Datei importieren","imp.ok":"Fertig! {a} Artikel hinzugefügt, {u} aktualisiert.","imp.ver":"{n} Ausführungen","imp.file":"Datei",
"tpl.h":"Name|Preis|Referenz|Farbe|Größe|Menge","tpl.ex":"Wollmantel|189|WC-01|Camel|S|2\nWollmantel|189|WC-01|Camel|M|1\nWollmantel|189|WC-01|Marine|M|3\nLedergürtel|45|LB-02|||5","tpl.file":"scanstock-vorlage.xlsx"},
pt: {"imp.btn":"Importar","imp.title":"Importe o seu stock","imp.d":"Adicione todos os artigos de uma vez a partir de uma folha de cálculo. Excel, Google Sheets, Numbers e exportações de caixa (CSV) funcionam.",
"imp.s1":"1. Descarregue o modelo","imp.s1d":"Uma linha por cor e tamanho. Substitua as linhas de exemplo pelos seus artigos.","imp.tpl":"Descarregar modelo",
"imp.s2":"2. Envie o seu ficheiro","imp.s2d":".xlsx ou .csv, incluindo exportações de produtos do SumUp, Lightspeed ou Zettle.","imp.pick":"Escolher ficheiro",
"imp.read":"A ler o ficheiro…","imp.bad":"Não foi possível ler este ficheiro. Guarde-o como .xlsx ou .csv e tente novamente.","imp.empty":"Não foram encontradas linhas neste ficheiro.",
"imp.map":"Verifique as colunas","imp.mapD":"Associámos as suas colunas automaticamente. Corrija as que estiverem erradas.","imp.none":"— não está no ficheiro —",
"f.name":"Nome","f.price":"Preço","f.ref":"Referência","f.color":"Cor","f.size":"Tamanho","f.qty":"Quantidade",
"imp.sum":"{i} artigos · {v} linhas de cor/tamanho · {q} peças em stock","imp.new":"Novo","imp.upd":"Atualizar","imp.skip":"{n} linhas sem nome serão ignoradas.","imp.more":"e mais {n}","imp.needName":"Escolha a coluna com o nome do artigo.",
"imp.go":"Importar {n} artigos","imp.doing":"A importar… {p} %","imp.updNote":"Os artigos com o mesmo nome de um artigo existente ficam com o stock atualizado.","imp.after":"Imprimir etiquetas QR de todos os artigos","imp.again":"Importar outro ficheiro","imp.ok":"Concluído! {a} artigos adicionados, {u} atualizados.","imp.ver":"{n} versões","imp.file":"Ficheiro",
"tpl.h":"Nome|Preço|Referência|Cor|Tamanho|Quantidade","tpl.ex":"Casaco de lã|189|WC-01|Camelo|S|2\nCasaco de lã|189|WC-01|Camelo|M|1\nCasaco de lã|189|WC-01|Azul-marinho|M|3\nCinto de couro|45|LB-02|||5","tpl.file":"scanstock-modelo.xlsx"}
};

/* ---------- column detection ---------- */
const IMP_FIELDS = ["name", "price", "ref", "color", "size", "qty"];
const IMP_SYN = {
  name: ["name", "item name", "product name", "product", "item", "article", "title", "description", "nom", "nom du produit", "produit", "désignation", "designation", "libellé", "libelle", "artikel", "artikelname", "bezeichnung", "produktname", "produkt", "nome", "nome do produto", "produto", "designação"],
  price: ["price", "sale price", "retail price", "unit price", "selling price", "price incl. vat", "prix", "prix de vente", "prix ttc", "preis", "verkaufspreis", "vk", "vk-preis", "preço", "preco", "preço de venda", "pvp"],
  ref: ["reference", "ref", "sku", "article number", "item number", "product code", "code", "barcode", "ean", "gtin", "référence", "référence article", "code article", "code-barres", "referenz", "artikelnummer", "art.-nr.", "art-nr", "artnr", "referência", "referencia", "código", "codigo"],
  color: ["colour", "color", "couleur", "coloris", "farbe", "cor", "variant colour", "variant color"],
  size: ["size", "taille", "pointure", "größe", "groesse", "grosse", "tamanho", "variant", "variant name", "variante", "option", "option value", "option 1 value", "variation"],
  qty: ["quantity", "qty", "stock", "in stock", "stock level", "inventory", "on hand", "available", "count", "quantité", "quantite", "qté", "qte", "menge", "bestand", "lagerbestand", "anzahl", "quantidade", "qtd", "existências", "existencias"],
};
const impNorm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[:*]/g, "");
function impDetect(headers) {
  const map = {}, used = new Set();
  const hs = headers.map(impNorm);
  for (const pass of ["exact", "contains"]) {
    for (const f of IMP_FIELDS) {
      if (map[f] !== undefined) continue;
      for (const syn of IMP_SYN[f]) {
        const i = hs.findIndex((h, j) => !used.has(j) && h && (pass === "exact" ? h === syn : syn.length > 3 && h.includes(syn)));
        if (i >= 0) { map[f] = i; used.add(i); break; }
      }
    }
  }
  if (map.name === undefined) { const i = hs.findIndex((h, j) => !used.has(j) && h); if (i >= 0) map.name = i; }
  return map;
}

/* ---------- number parsing ---------- */
function impMoney(v) {
  if (typeof v === "number") return Math.round(v * 100);
  let s = String(v || "").replace(/[^\d.,-]/g, "");
  if (!s) return 0;
  const c = s.lastIndexOf(","), d = s.lastIndexOf(".");
  if (c > -1 && d > -1) s = c > d ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (c > -1) s = /,\d{3}$/.test(s) && s.split(",").length > 2 ? s.replace(/,/g, "") : s.replace(",", ".");
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}
function impQty(v) {
  if (typeof v === "number") return Math.max(0, Math.round(v));
  const n = parseFloat(String(v || "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
}

/* ---------- CSV ---------- */
function impCSV(text) {
  text = text.replace(/^﻿/, "");
  if (/^sep=.\r?\n/i.test(text)) text = text.replace(/^sep=.\r?\n/i, "");
  const first = text.split(/\r?\n/)[0] || "";
  const delim = [";", "\t", ",", "|"].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
function impDecode(buf) {
  const u = new TextDecoder("utf-8").decode(buf);
  return u.includes("�") ? new TextDecoder("windows-1252").decode(buf) : u;
}

/* ---------- XLSX (zip) reading ---------- */
async function impUnzip(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf), files = {};
  let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("zip");
  let p = v.getUint32(e + 16, true);
  const n = v.getUint16(e + 10, true);
  for (let k = 0; k < n; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    files[name] = { method, csize, off };
    p += 46 + nl + xl + cl;
  }
  return async (name) => {
    const f = files[name]; if (!f) return null;
    const ln = v.getUint16(f.off + 26, true), lx = v.getUint16(f.off + 28, true);
    const data = b.subarray(f.off + 30 + ln + lx, f.off + 30 + ln + lx + f.csize);
    if (f.method === 0) return new TextDecoder().decode(data);
    const out = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
    return new TextDecoder().decode(out);
  };
}
async function impXLSX(buf) {
  const get = await impUnzip(buf);
  const P = (s) => new DOMParser().parseFromString(s, "application/xml");
  let sheet = "xl/worksheets/sheet1.xml";
  const wb = await get("xl/workbook.xml"), rels = await get("xl/_rels/workbook.xml.rels");
  if (wb && rels) {
    const first = P(wb).getElementsByTagName("sheet")[0];
    const rid = first && (first.getAttribute("r:id") || first.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id"));
    const rel = [...P(rels).getElementsByTagName("Relationship")].find((r) => r.getAttribute("Id") === rid);
    if (rel) { const tg = rel.getAttribute("Target"); sheet = tg.startsWith("/") ? tg.slice(1) : "xl/" + tg.replace(/^\.\//, ""); }
  }
  const ssx = await get("xl/sharedStrings.xml");
  const shared = ssx ? [...P(ssx).getElementsByTagName("si")].map((si) => [...si.getElementsByTagName("t")].map((t) => t.textContent).join("")) : [];
  const sx = await get(sheet); if (!sx) throw new Error("sheet");
  const rows = [];
  for (const r of P(sx).getElementsByTagName("row")) {
    const ri = (+r.getAttribute("r") || rows.length + 1) - 1, row = [];
    let ci = 0;
    for (const c of r.getElementsByTagName("c")) {
      const ref = c.getAttribute("r");
      if (ref) { ci = 0; for (const ch of ref.replace(/\d+/g, "")) ci = ci * 26 + ch.charCodeAt(0) - 64; ci--; }
      const tp = c.getAttribute("t"), vEl = c.getElementsByTagName("v")[0];
      let val = "";
      if (tp === "s") val = shared[+(vEl && vEl.textContent)] ?? "";
      else if (tp === "inlineStr") val = [...c.getElementsByTagName("t")].map((t) => t.textContent).join("");
      else if (tp === "str" || tp === "b" || tp === "e") val = vEl ? vEl.textContent : "";
      else if (vEl) { const n = Number(vEl.textContent); val = Number.isFinite(n) ? n : vEl.textContent; }
      row[ci] = val; ci++;
    }
    rows[ri] = row;
  }
  return rows.filter(Boolean).map((r) => Array.from(r, (x) => x ?? ""));
}

/* ---------- XLSX (zip) writing: the template ---------- */
const impCRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (d) => { let c = 0xffffffff; for (const x of d) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
function impZip(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const [name, text] of files) {
    const nb = enc.encode(name), d = enc.encode(text), crc = impCRC(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, d);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + d.length;
  }
  const size = central.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function impTemplate() {
  const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const head = t("tpl.h").split("|"), ex = t("tpl.ex").split("\n").map((l) => l.split("|"));
  const col = (i) => String.fromCharCode(65 + i);
  const cell = (v, r, i, s) => v === "" ? "" : (/^\d+(\.\d+)?$/.test(v) && i !== 2 ? `<c r="${col(i)}${r}"${s}><v>${v}</v></c>` : `<c r="${col(i)}${r}" t="inlineStr"${s}><is><t>${x(v)}</t></is></c>`);
  const rows = [head, ...ex].map((r, ri) => `<row r="${ri + 1}">${r.map((v, i) => cell(v, ri + 1, i, ri ? "" : ' s="1"')).join("")}</row>`).join("");
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="3" width="13" customWidth="1"/><col min="4" max="4" width="16" customWidth="1"/><col min="5" max="6" width="12" customWidth="1"/></cols><sheetData>${rows}</sheetData></worksheet>`;
  const files = [
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="ScanStock" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ["xl/worksheets/sheet1.xml", sheet],
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(impZip(files)); a.download = t("tpl.file");
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- grouping rows into items ---------- */
function impGroup(rows, map) {
  const get = (r, f) => (map[f] === undefined ? "" : r[map[f]]);
  const items = new Map(); let skipped = 0;
  for (const r of rows) {
    if (!r || r.every((c) => String(c).trim() === "")) continue;
    const name = String(get(r, "name")).trim();
    if (!name) { skipped++; continue; }
    const key = name.toLowerCase();
    if (!items.has(key)) items.set(key, { name, price_cents: 0, ref: "", variants: new Map() });
    const it = items.get(key);
    if (!it.price_cents) it.price_cents = impMoney(get(r, "price"));
    if (!it.ref) it.ref = String(get(r, "ref")).trim().slice(0, 40);
    const color = String(get(r, "color")).trim().slice(0, 40), size = String(get(r, "size")).trim().slice(0, 20);
    const vk = color.toLowerCase() + "|" + size.toLowerCase();
    const qty = map.qty === undefined ? 0 : impQty(get(r, "qty"));
    const prev = it.variants.get(vk);
    if (prev) prev.qty += qty; else it.variants.set(vk, { color, size, qty });
  }
  return { items: [...items.values()].map((i) => ({ ...i, variants: [...i.variants.values()] })), skipped };
}

/* ---------- screen ---------- */
const IMP = { rows: null, headers: null, map: null, file: "" };
async function renderImport(m) {
  await loadItems();
  m.innerHTML = `<a class="back" href="#items">${ico("left")}${t("e.back")}</a>
  <div class="head"><h1>${t("imp.title")}</h1></div>
  <p class="hint" style="margin:-8px 0 16px">${t("imp.d")}</p>
  <div id="impBody"></div>`;
  impDraw();
}
function impDraw() {
  const box = document.getElementById("impBody"); if (!box) return;
  if (!IMP.rows) {
    box.innerHTML = `
    <div class="panel"><h2>${t("imp.s1")}</h2><p class="hint" style="margin:2px 0 12px">${t("imp.s1d")}</p>
      <button type="button" class="btn btn-g" id="impTpl">${ico("dl")}${t("imp.tpl")}</button></div>
    <div class="panel"><h2>${t("imp.s2")}</h2><p class="hint" style="margin:2px 0 12px">${t("imp.s2d")}</p>
      <label class="btn btn-p">${ico("plus")}${t("imp.pick")}<input type="file" id="impFile" class="sr" accept=".xlsx,.csv,.txt,.tsv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
      <p class="err" id="impErr" role="alert"></p></div>`;
    document.getElementById("impTpl").onclick = impTemplate;
    document.getElementById("impFile").onchange = (e) => impRead(e.target.files[0]);
    return;
  }
  const { items, skipped } = impGroup(IMP.rows, IMP.map);
  const existing = new Set((S.items || []).map((i) => i.name.trim().toLowerCase()));
  const lines = items.reduce((a, i) => a + i.variants.length, 0), pieces = items.reduce((a, i) => a + i.variants.reduce((b, v) => b + v.qty, 0), 0);
  const opts = (f) => `<option value="">${esc(t("imp.none"))}</option>` + IMP.headers.map((h, i) => `<option value="${i}" ${IMP.map[f] === i ? "selected" : ""}>${esc(String(h).trim() || "#" + (i + 1))}</option>`).join("");
  const show = items.slice(0, 8);
  const hasUpd = items.some((i) => existing.has(i.name.toLowerCase()));
  box.innerHTML = `
  <div class="panel"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid var(--line)"><span style="font-weight:700;font-size:14.5px;overflow-wrap:anywhere">${esc(IMP.file)}</span><button type="button" class="btn btn-g btn-s" id="impRe">${t("imp.again")}</button></div>
    <h2>${t("imp.map")}</h2>
    <p class="hint" style="margin:0 0 4px">${t("imp.mapD")}</p>
    <div class="row2">${IMP_FIELDS.map((f) => `<div><label class="lbl" for="map-${f}">${t("f." + f)}${f === "name" ? " *" : ""}</label><select class="in" id="map-${f}" data-f="${f}">${opts(f)}</select></div>`).join("")}</div>
  </div>
  <div class="panel">
    <h2>${esc(t("imp.sum", { i: items.length, v: lines, q: pieces }))}</h2>
    ${skipped ? `<p class="hint" style="color:var(--low)">${t("imp.skip", { n: skipped })}</p>` : ""}
    ${IMP.map.name === undefined ? `<p class="err">${t("imp.needName")}</p>` : ""}
    <ul class="list" style="margin-top:10px">${show.map((i) => `<li><span>${esc(i.name)}<span class="sub">${i.variants.length > 1 || i.variants[0].color || i.variants[0].size ? esc(t("imp.ver", { n: i.variants.length })) + " · " : ""}${esc(t("i.stock", { n: i.variants.reduce((a, v) => a + v.qty, 0) }))}${i.price_cents ? " · " + money(i.price_cents) : ""}</span></span><span class="tag ${existing.has(i.name.toLowerCase()) ? "t-low" : "t-ok"}">${t(existing.has(i.name.toLowerCase()) ? "imp.upd" : "imp.new")}</span></li>`).join("")}</ul>
    ${items.length > show.length ? `<p class="hint">${t("imp.more", { n: items.length - show.length })}</p>` : ""}
    ${hasUpd ? `<p class="hint">${t("imp.updNote")}</p>` : ""}
  </div>
  <p class="err" id="impErr" role="alert"></p>
  <button class="btn btn-p btn-w" id="impGo" ${items.length && IMP.map.name !== undefined ? "" : "disabled"}>${t("imp.go", { n: items.length })}</button>`;
  box.querySelectorAll("select[data-f]").forEach((s) => s.onchange = () => {
    const f = s.dataset.f, v = s.value === "" ? undefined : +s.value;
    for (const k of IMP_FIELDS) if (k !== f && IMP.map[k] === v && v !== undefined) delete IMP.map[k];
    if (v === undefined) delete IMP.map[f]; else IMP.map[f] = v;
    impDraw();
  });
  document.getElementById("impRe").onclick = () => { IMP.rows = null; impDraw(); };
  document.getElementById("impGo").onclick = () => impRun(items);
}
async function impRead(file) {
  if (!file) return;
  const err = document.getElementById("impErr"); err.textContent = t("imp.read"); err.style.color = "var(--muted)";
  try {
    const buf = await file.arrayBuffer();
    const isZip = new Uint8Array(buf.slice(0, 2))[0] === 0x50 && new Uint8Array(buf.slice(0, 2))[1] === 0x4b;
    let rows = isZip ? await impXLSX(buf) : impCSV(impDecode(buf));
    rows = rows.filter((r) => r && r.some((c) => String(c).trim() !== ""));
    if (rows.length < 2) { err.style.color = ""; err.textContent = t("imp.empty"); return; }
    // header row = first row with at least 2 filled cells within the first 10 rows
    let h = rows.findIndex((r, i) => i < 10 && r.filter((c) => String(c).trim()).length >= 2);
    if (h < 0) h = 0;
    IMP.headers = rows[h].map((c) => String(c)); IMP.rows = rows.slice(h + 1); IMP.map = impDetect(IMP.headers); IMP.file = file.name;
    impDraw();
  } catch (e) { console.warn(e); err.style.color = ""; err.textContent = t("imp.bad"); }
}
async function impRun(items) {
  const btn = document.getElementById("impGo"), err = document.getElementById("impErr");
  btn.disabled = true; err.textContent = "";
  let added = 0, updated = 0;
  try {
    for (let i = 0; i < items.length; i += 50) {
      btn.textContent = t("imp.doing", { p: Math.round((i / items.length) * 100) });
      const r = await api("admin/import", { method: "POST", body: { items: items.slice(i, i + 50) } });
      added += r.added; updated += r.updated;
    }
  } catch (x) { err.textContent = errText(x); btn.disabled = false; btn.textContent = t("imp.go", { n: items.length }); if (!added && !updated) return; }
  S.items = null; S.sum = null; loadSum().catch(() => {});
  IMP.rows = null;
  document.getElementById("impBody").innerHTML = `<div class="panel cta"><span class="ic">${ico("tag")}</span><div><h2>${esc(t("imp.ok", { a: added, u: updated }))}</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><a class="btn btn-p" href="#labels">${ico("qr")}${t("imp.after")}</a><a class="btn btn-g" href="#items">${t("n.items")}</a></div></div></div>`;
}

// Ricava la collezione Postman dalla specifica OpenAPI (NFR-12, cap. 11.4): node postman/genera.cjs
// Si rilancia dopo ogni modifica dell'API; il controllo a ogni push si accorge se è rimasta indietro.
const { readFileSync, writeFileSync } = require("node:fs");
const path = require("node:path");
const { casi, esclusi } = require("./casi-negativi.cjs");

const spec = JSON.parse(readFileSync(path.join(__dirname, "../apps/api/openapi.json"), "utf8"));
const PREFISSO = "/api/v1";
const METODI = ["get", "post", "put", "patch", "delete"];
const NESSUN_ID = "00000000-0000-4000-8000-000000000000";

const risolvi = (schema) => (schema?.$ref ? spec.components.schemas[schema.$ref.split("/").pop()] : schema?.allOf ? risolvi(schema.allOf[0]) : schema);
function esempio(schema, giro = 0) {
  const s = risolvi(schema);
  if (!s || giro > 5) return null;
  if (s.example !== undefined) return s.example;
  if (s.default !== undefined) return s.default;
  if (s.enum) return s.enum[0];
  if (s.type === "array") return [esempio(s.items, giro + 1)];
  if (s.properties) return Object.fromEntries(Object.entries(s.properties).map(([nome, p]) => [nome, esempio(p, giro + 1)]));
  if (s.type === "number" || s.type === "integer") return s.minimum ?? 1;
  if (s.type === "boolean") return true;
  return s.type === "string" ? (s.format === "uuid" ? NESSUN_ID : "testo") : {};
}

const chiave = (chi) => `token${chi[0].toUpperCase()}${chi.slice(1)}`;
const accesso = (chi) => (chi ? { type: "bearer", bearer: [{ key: "token", value: `{{${chiave(chi)}}}`, type: "string" }] } : { type: "noauth" });
const indirizzo = (rotta, query = [], variabili = []) => ({
  raw: `{{indirizzo}}${PREFISSO}${rotta}`,
  host: ["{{indirizzo}}"],
  path: `${PREFISSO}${rotta}`.split("/").filter(Boolean),
  ...(query.length ? { query } : {}),
  ...(variabili.length ? { variable: variabili } : {}),
});
const json = (corpo) => ({ header: [{ key: "Content-Type", value: "application/json" }], body: { mode: "raw", raw: JSON.stringify(corpo, null, 2), options: { raw: { language: "json" } } } });
const prove = (righe) => [{ listen: "test", script: { type: "text/javascript", exec: righe } }];

// Ogni errore ha lo stesso formato (RFC 9457, NFR-13b).
const erroreAtteso = (stato) => [
  `pm.test("risponde ${stato}", () => pm.response.to.have.status(${stato}));`,
  `pm.test("errore nel formato RFC 9457", () => {`,
  `  pm.expect(pm.response.headers.get("Content-Type")).to.include("application/problem+json");`,
  `  pm.expect(pm.response.json()).to.include({ status: ${stato} });`,
  `});`,
];

const chiamate = Object.entries(spec.paths).flatMap(([percorso, voci]) =>
  METODI.filter((m) => voci[m]).map((m) => ({ metodo: m.toUpperCase(), rotta: percorso.slice(PREFISSO.length), dati: voci[m], bot: voci[m].security?.some((s) => s.bot), protetta: Boolean(voci[m].security?.length) })),
);

function documentata({ metodo, rotta, dati, bot, protetta }) {
  const parametri = dati.parameters ?? [];
  const query = parametri.filter((p) => p.in === "query").map((p) => ({ key: p.name, value: String(p.example ?? esempio(p.schema) ?? ""), description: p.description, disabled: !p.required }));
  const variabili = parametri.filter((p) => p.in === "path").map((p) => ({ key: p.name, value: "", description: p.description }));
  const [tipo, contenuto] = Object.entries(dati.requestBody?.content ?? {})[0] ?? [];
  const campi = tipo === "multipart/form-data" ? Object.entries(risolvi(contenuto.schema).properties ?? {}) : [];
  const corpo = campi.length
    ? { body: { mode: "formdata", formdata: campi.map(([key, s]) => (s.format === "binary" || s.items?.format === "binary" ? { key, type: "file", src: [] } : { key, type: "text", value: String(esempio(s)) })) } }
    : tipo ? json(esempio(contenuto.schema)) : {};
  const { header = [], ...resto } = corpo;
  if (bot) header.push({ key: "X-Telegram-Id", value: "{{telegramId}}" });
  return { name: `${metodo} ${rotta} · ${dati.summary ?? ""}`, request: { method: metodo, header, ...resto, url: indirizzo(rotta.replace(/\{(\w+)\}/g, ":$1"), query, variabili), auth: accesso(bot ? "bot" : protetta && "amministratore"), description: dati.description ?? "" } };
}

const senzaAccesso = (c) => ({
  name: `${c.metodo} ${c.rotta} · senza accesso`,
  request: { method: c.metodo, header: [], auth: accesso(null), url: indirizzo(c.rotta.replace(/\{\w+\}/g, NESSUN_ID)) },
  event: prove(erroreAtteso(401)),
});

function negativo(c) {
  const righe = c.stato >= 400 ? erroreAtteso(c.stato) : [`pm.test("risponde ${c.stato}", () => pm.response.to.have.status(${c.stato}));`];
  if (c.testo) righe.push(`pm.test("spiega il motivo", () => pm.expect(pm.response.json().detail.toLowerCase()).to.include(${JSON.stringify(c.testo.toLowerCase())}));`);
  if (c.campi) righe.push(`pm.test("indica i campi sbagliati", () => pm.expect(pm.response.json().errors.map((e) => e.campo)).to.include.members(${JSON.stringify(c.campi)}));`);
  if (c.comeQuella)
    righe.push(
      `pm.sendRequest({ url: pm.variables.replaceIn("{{indirizzo}}${PREFISSO}${c.rotta}"), method: "${c.metodo}", header: { "Content-Type": "application/json" }, body: { mode: "raw", raw: ${JSON.stringify(JSON.stringify(c.comeQuella))} } }, (errore, nuova) => {`,
      `  pm.test("stesso stato e stesso testo", () => { pm.expect(errore).to.equal(null); pm.expect(nuova.code).to.equal(pm.response.code); pm.expect(nuova.text()).to.equal(pm.response.text()); });`,
      `});`,
    );
  const corpo = c.corpo ? json(c.corpo) : c.file ? { body: { mode: "formdata", formdata: [...Object.entries(c.file).map(([key, src]) => ({ key, type: "file", src })), ...Object.entries(c.campiFile ?? {}).map(([key, value]) => ({ key, type: "text", value }))] } } : {};
  return { name: `${c.ac} · ${c.nome}`, request: { method: c.metodo, header: [], ...corpo, auth: accesso(c.chi), url: indirizzo(c.rotta) }, event: prove(righe) };
}

// I contratti: ogni lettura senza parametri obbligatori risponde bene a chi ne ha il diritto.
const DEL_SOSTENITORE = /^\/(checkout|me\/(dati-fiscali|donazioni|sostegni|crediti|riepiloghi))$/;
const letture = chiamate
  .filter((c) => c.metodo === "GET" && !c.rotta.includes("{") && !c.bot && !(c.dati.parameters ?? []).some((p) => p.required))
  .map((c) => ({
    name: `GET ${c.rotta} · ${c.dati.summary ?? ""}`,
    request: { method: "GET", header: [], auth: accesso(c.protetta && (DEL_SOSTENITORE.test(c.rotta) ? "sostenitore" : "amministratore")), url: indirizzo(c.rotta) },
    event: prove([
      `pm.test("risponde 200", () => pm.response.to.have.status(200));`,
      ...(c.rotta.endsWith("/csv") ? [`pm.test("è un file CSV", () => pm.expect(pm.response.headers.get("Content-Type")).to.include("text/csv"));`] : [`pm.test("è JSON", () => pm.response.to.be.json);`]),
    ]),
  }));

const perArgomento = [...new Set(chiamate.map((c) => c.dati.tags?.[0] ?? "altro"))].map((nome) => ({ name: nome, item: chiamate.filter((c) => (c.dati.tags?.[0] ?? "altro") === nome).map(documentata) }));

const collezione = {
  info: {
    name: "Gestionale Effatà",
    description: `Ricavata da apps/api/openapi.json con postman/genera.cjs: non si modifica a mano.\n\nLe cartelle 1, 2 e 3 sono i test eseguiti a ogni push con Newman; la 4 è l'elenco di tutte le chiamate, da provare a mano.\n\nCasi negativi del capitolo 5 che qui non ci sono:\n${esclusi.map((e) => `- ${e}`).join("\n")}`,
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  variable: [{ key: "indirizzo", value: "http://localhost:3000" }],
  item: [
    { name: "1. Letture principali", item: letture },
    { name: "2. Senza accesso", description: "Ogni rotta protetta rifiuta chi non è entrato (NFR-07).", item: chiamate.filter((c) => c.protetta).map(senzaAccesso) },
    { name: "3. Casi negativi", description: "Un test per ogni acceptance criteria negativo del capitolo 5 del PRD.", item: casi.map(negativo) },
    { name: "4. Tutte le chiamate", item: perArgomento },
  ],
};
writeFileSync(path.join(__dirname, "gestionale-effata.postman_collection.json"), JSON.stringify(collezione, null, 2) + "\n");
console.log(`Collezione scritta: ${chiamate.length} chiamate, ${letture.length} letture, ${collezione.item[1].item.length} rotte protette, ${casi.length} casi negativi.`);

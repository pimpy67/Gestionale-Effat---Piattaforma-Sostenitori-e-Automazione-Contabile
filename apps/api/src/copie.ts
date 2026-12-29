import { ConfigService } from "@nestjs/config";
import { ArchivioCopie } from "./moduli/copie/archivio-copie";

// Copie di sicurezza a mano (cap. 16), nell'immagine dell'API. Per ripristinare si usa rilascio/ripristina.sh, che ferma prima il gestionale.
//   node dist/copie.js adesso | elenco | ripristina <codice|latest>
async function main([comando, id]: string[]): Promise<void> {
  const copie = new ArchivioCopie(new ConfigService());
  if (comando === "adesso") await copie.copia();
  else if (comando === "ripristina" && id) await copie.ripristina(id);
  else if (comando === "elenco") for (const c of await copie.elenca()) console.log(`${c.id}  ${c.del.toLocaleString("it-IT", { timeZone: "Europe/Rome" })}`);
  else throw new Error("Uso: node dist/copie.js adesso | elenco | ripristina <codice|latest>");
  if (comando !== "elenco") console.log("Fatto.");
}

main(process.argv.slice(2)).catch((errore: Error) => {
  console.error(errore.message, errore.cause ?? "");
  process.exit(1);
});

import path from "node:path";
import { ConfigModuleOptions } from "@nestjs/config";

// Le variabili arrivano dal file .env nella radice del monorepo (cap. 13.5):
// mai valori reali nella repository, solo .env.example.
// L'applicazione non parte se manca una variabile obbligatoria o se un segreto è troppo corto.
export function validaVariabili(variabili: Record<string, unknown>): Record<string, unknown> {
  const errori: string[] = [];
  const obbligatoria = (nome: string) => {
    if (!variabili[nome]) errori.push(`${nome} mancante`);
  };
  const segreto = (nome: string) => {
    const valore = variabili[nome];
    if (!valore) errori.push(`${nome} mancante`);
    else if (String(valore).length < 32) errori.push(`${nome} troppo corto (almeno 32 caratteri)`);
  };

  obbligatoria("DATABASE_URL");
  obbligatoria("APP_URL");
  segreto("JWT_SEGRETO");
  segreto("TOTP_CHIAVE");
  segreto("CHIAVE_LINK_FIRMATI");

  if (errori.length) {
    throw new Error(`Configurazione non valida: ${errori.join("; ")}. Copia .env.example in .env e compilalo.`);
  }
  return variabili;
}

export const opzioniConfigurazione: ConfigModuleOptions = {
  isGlobal: true,
  envFilePath: path.resolve(__dirname, "../../../../.env"),
  validate: validaVariabili,
};

import createClient from "openapi-fetch";
import type { components, paths } from "./schema-api";
import { rinnova, tokenAccesso } from "./sessione";

// Client delle API generato dalla specifica OpenAPI (cap. 14.1): percorsi, parametri e risposte
// sono tipizzati. Per rigenerare i tipi dopo una modifica all'API: npm run api:openapi.
export type Schemi = components["schemas"];

function conToken(richiesta: Request): Request {
  const token = tokenAccesso();
  if (token) richiesta.headers.set("Authorization", `Bearer ${token}`);
  return richiesta;
}

// Aggiunge il token di accesso; se l'API risponde 401 a una richiesta che aveva il token
// (token scaduto), rinnova la sessione una volta e ripete la richiesta.
export async function fetchConSessione(richiesta: Request): Promise<Response> {
  const copia = richiesta.clone();
  const aveva = tokenAccesso() !== null;
  const risposta = await fetch(conToken(richiesta));
  if (risposta.status !== 401 || !aveva) return risposta;
  if (!(await rinnova())) return risposta;
  return fetch(conToken(copia));
}

export const api = createClient<paths>({ baseUrl: window.location.origin, fetch: fetchConSessione });

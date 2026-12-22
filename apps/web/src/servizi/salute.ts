// Controllo di salute pubblico dell'API (GET /api/v1/salute, cap. 11.1).
export async function apiRaggiungibile(): Promise<boolean> {
  try {
    const risposta = await fetch("/api/v1/salute");
    return risposta.ok;
  } catch {
    return false;
  }
}

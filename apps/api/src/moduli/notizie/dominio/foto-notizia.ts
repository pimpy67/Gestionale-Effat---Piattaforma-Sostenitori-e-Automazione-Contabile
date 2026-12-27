import { randomUUID } from "node:crypto";

// Il nome del file è l'id della foto: una foto nuova ha un id nuovo, e l'app non mostra mai quella vecchia.
export const percorsoFoto = (estensione: string): string => `notizie/${randomUUID()}.${estensione}`;
export const percorsiPossibili = (fotoId: string): string[] => [`notizie/${fotoId}.jpg`, `notizie/${fotoId}.png`];
export const idFoto = (percorso: string | null): string | null => percorso?.match(/^notizie\/([0-9a-f-]{36})\.(jpg|png)$/)?.[1] ?? null;

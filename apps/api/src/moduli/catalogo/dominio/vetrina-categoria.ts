import { randomUUID } from "node:crypto";

// Come si presenta una categoria in vetrina (FR-CAT-02).

// Il nome del file è l'id della foto: una foto nuova ha un id nuovo, e l'app non mostra mai quella vecchia.
export const percorsoFoto = (estensione: string): string => `categorie/${randomUUID()}.${estensione}`;
export const percorsiPossibili = (fotoId: string): string[] => [`categorie/${fotoId}.jpg`, `categorie/${fotoId}.png`];
export const idFoto = (percorso: string | null): string | null => percorso?.match(/^categorie\/([0-9a-f-]{36})\.(jpg|png)$/)?.[1] ?? null;

// L'ultimo giorno è compreso. "oggi" è la data italiana, AAAA-MM-GG.
export const inEvidenza = (finoAl: Date | null, oggi: string): boolean => finoAl !== null && finoAl.toISOString().slice(0, 10) >= oggi;

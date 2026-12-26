// Le categorie del catalogo (PRD FR-CAT-01, FR-INT-03, FR-INT-04, v3.5).

export const TIPI_CATEGORIA = ["richiesta_personale", "voce_fissa", "solo_social"] as const;
export type TipoCategoria = (typeof TIPI_CATEGORIA)[number];

// Una categoria si nasconde dalla vetrina; si cancella solo se nessuna richiesta, intervento, donazione,
// credito o carrello la usa, così lo storico resta leggibile.
export function puoCancellare(usi: number): boolean {
  return usi === 0;
}

// Il listino vuoto vuol dire importo libero; zero è vietato anche dal database (categoria_listino_positivo).
export function costoValido(centesimi: number | null | undefined): boolean {
  return centesimi === undefined || centesimi === null || (Number.isInteger(centesimi) && centesimi > 0);
}

import { createParamDecorator, ExecutionContext, SetMetadata, UnauthorizedException } from "@nestjs/common";
import type { Ruolo } from "@prisma/client";
import type { Request } from "express";
import type { AzioneVolontario, Identita } from "./identita";

export const CHIAVE_PUBBLICA = "effata:pubblica";
export const CHIAVE_RUOLI = "effata:ruoli";
export const CHIAVE_PERMESSO = "effata:permesso";

// Ogni route richiede un token, salvo quelle segnate come pubbliche (cap. 11, NFR-07).
export const Pubblica = () => SetMetadata(CHIAVE_PUBBLICA, true);

// Ruoli ammessi alla route (matrice del cap. 13.2).
export const Ruoli = (...ruoli: Ruolo[]) => SetMetadata(CHIAVE_RUOLI, ruoli);

// Azione che il volontario deve avere abilitata; l'amministratore la può sempre eseguire (FR-RUO-01).
export const Permesso = (azione: AzioneVolontario) => SetMetadata(CHIAVE_PERMESSO, azione);

export type RichiestaConIdentita = Request & { identita?: Identita };

// L'identità di chi chiama; su una route protetta c'è sempre.
export const IdentitaCorrente = createParamDecorator((_: unknown, contesto: ExecutionContext): Identita => {
  const identita = contesto.switchToHttp().getRequest<RichiestaConIdentita>().identita;
  if (!identita) throw new UnauthorizedException("Devi accedere per continuare.");
  return identita;
});

// Come sopra, ma su una route pubblica può mancare (es. la registrazione di un ospite).
export const IdentitaFacoltativa = createParamDecorator(
  (_: unknown, contesto: ExecutionContext): Identita | undefined =>
    contesto.switchToHttp().getRequest<RichiestaConIdentita>().identita,
);

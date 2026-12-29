import { Global, Module } from "@nestjs/common";
import { RepositoryImpostazioni } from "./dati/repository-impostazioni";
import { ImpostazioniController } from "./presentazione/impostazioni.controller";

// La lettura delle impostazioni serve a tutti i moduli, nell'API e nel worker.
@Global()
@Module({ providers: [RepositoryImpostazioni], exports: [RepositoryImpostazioni] })
export class ImpostazioniModule {}

// Le pagine dell'amministratore, solo nell'API (AMM-08).
@Module({ controllers: [ImpostazioniController] })
export class GestioneImpostazioniModule {}

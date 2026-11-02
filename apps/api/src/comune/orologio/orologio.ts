import { Global, Injectable, Module } from "@nestjs/common";

// Porta dell'orologio (cap. 14.2): le regole chiedono l'ora qui, mai a new Date(),
// così nei test si può spostare il tempo (scadenze di link, sessioni e blocchi).
export abstract class Orologio {
  abstract adesso(): Date;
}

@Injectable()
export class OrologioDiSistema extends Orologio {
  adesso(): Date {
    return new Date();
  }
}

@Global()
@Module({
  providers: [{ provide: Orologio, useClass: OrologioDiSistema }],
  exports: [Orologio],
})
export class OrologioModule {}

export const MINUTO = 60 * 1000;
export const ORA = 60 * MINUTO;
export const GIORNO = 24 * ORA;

export function dopo(da: Date, millisecondi: number): Date {
  return new Date(da.getTime() + millisecondi);
}

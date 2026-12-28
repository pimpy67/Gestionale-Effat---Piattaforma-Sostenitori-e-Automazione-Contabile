import { type CanActivate, createParamDecorator, type ExecutionContext, ForbiddenException, Injectable, SetMetadata } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { ServizioCollegamenti, type VolontarioBot } from "../applicazione/servizio-collegamenti";

const SENZA_VOLONTARIO = "effata:bot-senza-volontario";
export const INTESTAZIONE_TELEGRAM = "x-telegram-id";
type RichiestaBot = Request & { volontarioBot?: VolontarioBot };

// Solo il collegamento: chi scrive /collega non è ancora riconosciuto.
export const SenzaVolontario = () => SetMetadata(SENZA_VOLONTARIO, true);
export const Volontario = createParamDecorator((_: unknown, contesto: ExecutionContext): VolontarioBot => contesto.switchToHttp().getRequest<RichiestaBot>().volontarioBot!);

// Il bot non ha un login: porta il suo token e, in X-Telegram-Id, l'account del volontario (cap. 11.5 e 13.1).
@Injectable()
export class BotGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly collegamenti: ServizioCollegamenti,
  ) {}

  async canActivate(contesto: ExecutionContext): Promise<boolean> {
    const richiesta = contesto.switchToHttp().getRequest<RichiestaBot>();
    await this.collegamenti.verificaToken(/^Bearer (\S+)$/.exec(richiesta.headers.authorization ?? "")?.[1]);
    if (this.reflector.get<boolean>(SENZA_VOLONTARIO, contesto.getHandler())) return true;
    const telegramId = richiesta.params.telegramId ?? richiesta.headers[INTESTAZIONE_TELEGRAM];
    if (typeof telegramId !== "string" || !telegramId) throw new ForbiddenException("Manca l'identificativo Telegram del volontario (intestazione X-Telegram-Id).");
    richiesta.volontarioBot = await this.collegamenti.volontario(telegramId);
    return true;
  }
}

import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { Ruolo } from "@prisma/client";
import { CHIAVE_PERMESSO, CHIAVE_PUBBLICA, CHIAVE_RUOLI, RichiestaConIdentita } from "./decoratori";
import { AzioneVolontario, ContenutoTokenAccesso, FontePermessi, Identita, PUBBLICO_ACCESSO } from "./identita";

function leggiBearer(richiesta: RichiestaConIdentita): string | undefined {
  const intestazione = richiesta.headers.authorization;
  if (!intestazione?.startsWith("Bearer ")) return undefined;
  return intestazione.slice("Bearer ".length).trim() || undefined;
}

// Primo controllo (cap. 13.2): chi sei. Guardia globale, quindi ogni route nuova è protetta
// per impostazione; sulle route pubbliche l'identità viene letta solo se il token è valido.
@Injectable()
export class AutenticazioneGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(contesto: ExecutionContext): Promise<boolean> {
    const pubblica = this.reflector.getAllAndOverride<boolean>(CHIAVE_PUBBLICA, [contesto.getHandler(), contesto.getClass()]);
    const richiesta = contesto.switchToHttp().getRequest<RichiestaConIdentita>();
    const token = leggiBearer(richiesta);

    if (token) {
      try {
        const contenuto = await this.jwt.verifyAsync<ContenutoTokenAccesso>(token, { audience: PUBBLICO_ACCESSO });
        richiesta.identita = { id: contenuto.sub, tipo: contenuto.tipo, ruoli: contenuto.ruoli } satisfies Identita;
      } catch {
        if (!pubblica) throw new UnauthorizedException("La sessione è scaduta: accedi di nuovo.");
      }
    }
    if (!pubblica && !richiesta.identita) throw new UnauthorizedException("Devi accedere per continuare.");
    return true;
  }
}

// Secondo controllo: il ruolo è ammesso alla route?
@Injectable()
export class RuoliGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contesto: ExecutionContext): boolean {
    const ammessi = this.reflector.getAllAndOverride<Ruolo[] | undefined>(CHIAVE_RUOLI, [contesto.getHandler(), contesto.getClass()]);
    if (!ammessi?.length) return true;
    const identita = contesto.switchToHttp().getRequest<RichiestaConIdentita>().identita;
    if (!identita) throw new UnauthorizedException("Devi accedere per continuare.");
    if (!identita.ruoli.some((ruolo) => ammessi.includes(ruolo))) {
      throw new ForbiddenException("Non hai i permessi per questa operazione.");
    }
    return true;
  }
}

// Terzo controllo, per il volontario: l'azione è abilitata? Letta dal database a ogni richiesta.
@Injectable()
export class PermessoGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permessi: FontePermessi,
  ) {}

  async canActivate(contesto: ExecutionContext): Promise<boolean> {
    const azione = this.reflector.getAllAndOverride<AzioneVolontario | undefined>(CHIAVE_PERMESSO, [
      contesto.getHandler(),
      contesto.getClass(),
    ]);
    if (!azione) return true;
    const identita = contesto.switchToHttp().getRequest<RichiestaConIdentita>().identita;
    if (!identita) throw new UnauthorizedException("Devi accedere per continuare.");
    if (identita.ruoli.includes("amministratore")) return true;
    if (identita.tipo === "utente" && identita.ruoli.includes("volontario") && (await this.permessi.haPermesso(identita.id, azione))) {
      return true;
    }
    throw new ForbiddenException("Questa azione non è abilitata per il tuo account.");
  }
}

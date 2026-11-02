import { ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { CHIAVE_PERMESSO, CHIAVE_RUOLI } from "./decoratori";
import { PermessoGuard, RuoliGuard } from "./guardie";
import type { FontePermessi, Identita } from "./identita";

function contesto(identita: Identita, metadati: Record<string, unknown>): { ctx: ExecutionContext; reflector: Reflector } {
  const reflector = { getAllAndOverride: (chiave: string) => metadati[chiave] } as unknown as Reflector;
  const ctx = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ identita }) }),
  } as unknown as ExecutionContext;
  return { ctx, reflector };
}

const volontario: Identita = { id: "v", tipo: "utente", ruoli: ["volontario"] };
const amministratore: Identita = { id: "a", tipo: "utente", ruoli: ["amministratore"] };
const sostenitore: Identita = { id: "s", tipo: "utente", ruoli: ["sostenitore"] };

describe("Guardie dei ruoli e dei permessi (cap. 13.2)", () => {
  it("RuoliGuard lascia passare un ruolo ammesso e nega gli altri", () => {
    const ammessi = { [CHIAVE_RUOLI]: ["amministratore"] };
    let { ctx, reflector } = contesto(amministratore, ammessi);
    expect(new RuoliGuard(reflector).canActivate(ctx)).toBe(true);
    ({ ctx, reflector } = contesto(volontario, ammessi));
    expect(() => new RuoliGuard(reflector).canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("PermessoGuard: il volontario passa solo con l'azione abilitata, letta a ogni richiesta (FR-RUO-01)", async () => {
    const permessi = { haPermesso: jest.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false) } as unknown as FontePermessi;
    const { ctx, reflector } = contesto(volontario, { [CHIAVE_PERMESSO]: "carica_prove" });
    const guardia = new PermessoGuard(reflector, permessi);
    await expect(guardia.canActivate(ctx)).resolves.toBe(true);
    await expect(guardia.canActivate(ctx)).rejects.toBeInstanceOf(ForbiddenException); // permesso revocato
  });

  it("PermessoGuard: l'amministratore passa sempre, il sostenitore mai", async () => {
    const permessi = { haPermesso: jest.fn().mockResolvedValue(true) } as unknown as FontePermessi;
    let { ctx, reflector } = contesto(amministratore, { [CHIAVE_PERMESSO]: "carica_prove" });
    await expect(new PermessoGuard(reflector, permessi).canActivate(ctx)).resolves.toBe(true);
    ({ ctx, reflector } = contesto(sostenitore, { [CHIAVE_PERMESSO]: "carica_prove" }));
    await expect(new PermessoGuard(reflector, permessi).canActivate(ctx)).rejects.toBeInstanceOf(ForbiddenException);
  });
});

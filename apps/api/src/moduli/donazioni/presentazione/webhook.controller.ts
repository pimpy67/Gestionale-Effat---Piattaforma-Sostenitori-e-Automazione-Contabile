import { BadRequestException, Controller, Headers, HttpCode, Post, type RawBodyRequest, Req } from "@nestjs/common";
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { Pubblica } from "../../../comune/sicurezza/decoratori";
import { ServizioCarta } from "../applicazione/servizio-carta";

// Le conferme di Stripe (cap. 11.2, 13.1): non c'è un accesso, vale la firma. Se qualcosa va storto Stripe riprova.
@ApiTags("donazioni")
@Controller("webhook")
export class WebhookController {
  constructor(private readonly carta: ServizioCarta) {}

  @Post("stripe")
  @HttpCode(200)
  @Pubblica()
  @ApiOperation({ summary: "Conferma firmata da Stripe: registrata una sola volta, anche se arriva più volte" })
  @ApiOkResponse()
  @ApiBadRequestResponse({ description: "Firma non valida" })
  async stripe(@Req() richiesta: RawBodyRequest<Request>, @Headers("stripe-signature") firma?: string): Promise<void> {
    if (!firma || !richiesta.rawBody) throw new BadRequestException("Firma non valida.");
    await this.carta.notifica(richiesta.rawBody, firma);
  }
}

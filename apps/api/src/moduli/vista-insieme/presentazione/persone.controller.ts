import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Ruoli } from "../../../comune/sicurezza/decoratori";
import { nome, unisci } from "../dati/nomi";
import { RepositoryPersone, type Situazione } from "../dati/repository-persone";
import { RicercaDto, SituazioneRisposta, TrovatoRisposta } from "./dto-persone";

const ID = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException("Persona non trovata.") });

// Trovare subito una persona e vedere tutto quello che la riguarda (AMM-07, FR-REP-02).
@ApiTags("vista-insieme")
@ApiBearerAuth()
@Ruoli("amministratore")
@Controller()
export class PersoneController {
  constructor(private readonly repository: RepositoryPersone) {}

  @Get("ricerca")
  @ApiOperation({ summary: "Persone e beneficiari; al massimo 20 per tipo" })
  @ApiOkResponse({ type: [TrovatoRisposta] })
  cerca(@Query() { testo }: RicercaDto): Promise<TrovatoRisposta[]> {
    return this.repository.cerca(testo);
  }

  @Get("persone/:id")
  @ApiOperation({ summary: "Dati, donazioni, adozioni, aiuti, crediti e comunicazioni di una persona" })
  @ApiOkResponse({ type: SituazioneRisposta })
  @ApiNotFoundResponse()
  async situazione(@Param("id", ID) id: string): Promise<SituazioneRisposta> {
    const trovata = await this.repository.situazione(id);
    if (!trovata) throw new NotFoundException("Persona non trovata.");
    return vista(trovata);
  }
}

const giorno = (data: Date) => data.toISOString().slice(0, 10);

function vista({ sostenitore: s, utente: u, ...x }: Situazione): SituazioneRisposta {
  const chi = s && (s.nome || s.ragione_sociale || !u) ? s : u!;
  return {
    nome: nome(chi),
    email: s?.email ?? u?.email ?? null,
    telefono: s?.telefono ?? null,
    provincia: s?.provincia ?? null,
    codiceFiscale: s?.codice_fiscale ?? null,
    aventeDiritto: s ? unisci([s.avente_diritto_nome, s.avente_diritto_cognome].filter(Boolean).join(" "), s.avente_diritto_cf) : null,
    iban: s?.iban.map((i) => i.iban) ?? [],
    padrinoStorico: s?.padrino_storico ?? false,
    archiviato: Boolean(s?.archiviato_il),
    utenteId: u?.id ?? null,
    ruoli: u?.ruoli.map((r) => r.ruolo) ?? [],
    donazioni: x.donazioni.map((d) => ({ id: d.id, data: d.pagata_il.toISOString(), stato: d.stato, metodo: d.metodo, importoCentesimi: d.importo_centesimi, voci: [...new Set(d.quote.map((q) => q.categoria?.nome ?? q.capitolo.nome))] })),
    totaleDonazioni: x.totaleDonazioni,
    adozioni: x.adozioni.map((a) => ({
      id: a.id,
      stato: a.stato,
      inizio: giorno(a.inizio),
      fine: a.fine && giorno(a.fine),
      motivoChiusura: a.motivo_chiusura,
      nomeBambino: a.bambino.nome,
      codiceBambino: a.bambino.codice,
      annualita: a.annualita.map(({ anno, stato }) => ({ anno, stato })),
    })),
    interventi: x.interventi.map((i) => ({ id: i.id, titolo: i.richiesta?.titolo ?? i.categoria.nome, beneficiario: i.bambino ? unisci(i.bambino.nome, i.bambino.codice) : (i.famiglia?.codice ?? null), stato: i.stato })),
    totaleInterventi: x.totaleInterventi,
    crediti: x.crediti.map((c) => ({ id: c.id, categoria: c.categoria.nome, importoCentesimi: c.importo_centesimi, stato: c.stato, scadeIl: c.scade_il.toISOString() })),
    comunicazioni: x.comunicazioni.map((e) => ({ id: e.id, modello: e.modello, stato: e.stato, data: (e.inviata_il ?? e.creato_il).toISOString() })),
    totaleComunicazioni: x.totaleComunicazioni,
  };
}

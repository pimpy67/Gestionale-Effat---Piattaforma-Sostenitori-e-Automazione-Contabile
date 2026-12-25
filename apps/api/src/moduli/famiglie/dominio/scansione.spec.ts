import { riconosciTipoScansione, percorsoArchiviato, tipoDaPercorso } from "./scansione";

describe("scansione del modulo (FR-CON-01)", () => {
  it("riconosce PDF, JPG e PNG dai primi byte", () => {
    expect(riconosciTipoScansione(Buffer.from("%PDF-1.7 resto del file"))?.mime).toBe("application/pdf");
    expect(riconosciTipoScansione(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]))?.mime).toBe("image/jpeg");
    expect(riconosciTipoScansione(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]))?.mime).toBe("image/png");
  });

  it("rifiuta tutto il resto, anche con l'estensione giusta", () => {
    expect(riconosciTipoScansione(Buffer.from("<html><script>x</script></html>"))).toBeNull();
    expect(riconosciTipoScansione(Buffer.from("GIF89a"))).toBeNull();
    expect(riconosciTipoScansione(Buffer.alloc(0))).toBeNull();
    expect(riconosciTipoScansione(Buffer.from([0x89, 0x50, 0x4e]))).toBeNull();
  });

  it("il nome nel disco è casuale e non contiene il nome originale", () => {
    const percorso = percorsoArchiviato({ estensione: "pdf", mime: "application/pdf" });
    expect(percorso).toMatch(/^moduli\/[0-9a-f-]{36}\.pdf$/);
    expect(percorsoArchiviato({ estensione: "pdf", mime: "application/pdf" })).not.toBe(percorso);
  });

  it("ricava il tipo dal percorso salvato, e rifiuta le estensioni sconosciute", () => {
    expect(tipoDaPercorso("moduli/abc.jpg")?.mime).toBe("image/jpeg");
    expect(tipoDaPercorso("moduli/abc.png")?.mime).toBe("image/png");
    expect(tipoDaPercorso("moduli/abc.exe")).toBeNull();
  });
});

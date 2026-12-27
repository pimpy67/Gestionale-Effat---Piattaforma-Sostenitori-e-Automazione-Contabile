import { idFoto, percorsiPossibili, percorsoFoto } from "./foto-notizia";

describe("foto di una notizia (FR-INF-01)", () => {
  it("dal percorso si ricava l'id e dall'id il percorso", () => {
    const percorso = percorsoFoto("jpg");
    expect(percorsiPossibili(idFoto(percorso)!)).toContain(percorso);
  });

  it("senza foto, o con un percorso di un'altra cartella, non c'è id", () => {
    expect(idFoto(null)).toBeNull();
    expect(idFoto("foto/0193f0a0-0000-7000-8000-000000000000.jpg")).toBeNull();
  });
});

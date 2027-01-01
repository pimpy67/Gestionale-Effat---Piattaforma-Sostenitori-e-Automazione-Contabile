// Disegna la cartolina di un aiuto regalato (FR-CAT-03): A5 orizzontale a 210 punti per pollice, pronta da stampare.

export interface TestiCartolina {
  titolo: string;
  testo: string;
  dedica: string;
  firma: string;
  associazione: string;
}

const TITOLI = '"Plus Jakarta Sans", sans-serif';
const TESTI = "Inter, sans-serif";

// Spezza un testo in righe che stanno nella larghezza; una parola troppo lunga si spezza anche a metà.
export function aCapo(testo: string, massimo: number, misura: (t: string) => number): string[] {
  const righe: string[] = [];
  let riga = "";
  for (let parola of testo.split(/\s+/).filter(Boolean)) {
    if (riga && misura(`${riga} ${parola}`) <= massimo) {
      riga = `${riga} ${parola}`;
      continue;
    }
    if (riga) righe.push(riga);
    while (misura(parola) > massimo && parola.length > 1) {
      let fine = parola.length - 1;
      while (fine > 1 && misura(parola.slice(0, fine)) > massimo) fine--;
      righe.push(parola.slice(0, fine));
      parola = parola.slice(fine);
    }
    riga = parola;
  }
  if (riga) righe.push(riga);
  return righe;
}

export async function disegnaCartolina(tela: HTMLCanvasElement, url: string, testi: TestiCartolina, ancoraValida: () => boolean): Promise<void> {
  const foto = new Image();
  foto.src = url;
  await Promise.all([foto.decode(), document.fonts?.load(`700 60px ${TITOLI}`), document.fonts?.load(`400 36px ${TESTI}`)]);
  const c = tela.getContext("2d");
  if (!c) throw new Error("Canvas non disponibile.");
  if (!ancoraValida()) return; // nel frattempo il testo è cambiato: disegna la chiamata più recente

  const { width: L, height: A } = tela;
  c.fillStyle = "#faf9f6";
  c.fillRect(0, 0, L, A);

  // La foto intera, senza tagli, nella metà sinistra.
  const spazio = { x: 60, y: 60, l: 960, a: A - 120 };
  const scala = Math.min(spazio.l / foto.naturalWidth, spazio.a / foto.naturalHeight);
  const [l, a] = [foto.naturalWidth * scala, foto.naturalHeight * scala];
  c.drawImage(foto, spazio.x + (spazio.l - l) / 2, spazio.y + (spazio.a - a) / 2, l, a);

  const x = 1090;
  const massimo = L - x - 70;
  let y = 190;
  const scrivi = (testo: string, carattere: string, colore: string, interlinea: number) => {
    c.font = carattere;
    c.fillStyle = colore;
    for (const riga of aCapo(testo, massimo, (t) => c.measureText(t).width)) {
      c.fillText(riga, x, y);
      y += interlinea;
    }
  };
  scrivi(testi.titolo, `700 60px ${TITOLI}`, "#143a2f", 72);
  y += 24;
  scrivi(testi.testo, `400 36px ${TESTI}`, "#1f2933", 52);
  y += 36;
  scrivi(testi.dedica, `italic 400 38px ${TESTI}`, "#b84f2e", 54);
  y += 24;
  scrivi(testi.firma, `400 36px ${TESTI}`, "#1f2933", 52);
  y = A - 80;
  scrivi(testi.associazione, `700 30px ${TITOLI}`, "#1b4d3e", 40);
}

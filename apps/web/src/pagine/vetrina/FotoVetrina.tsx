// Una foto della vetrina: si guarda ma non si scarica (SOS-03 AC-09). Il blocco toglie "Salva immagine"
// e il trascinamento; chi fa una schermata non si può fermare.
export function FotoVetrina({ url, descrizione }: { url: string | undefined; descrizione: string }) {
  if (!url) return <div className="foto-vetrina" aria-hidden="true" />;
  return <img className="foto-vetrina" src={url} alt={descrizione} draggable={false} onContextMenu={(e) => e.preventDefault()} />;
}

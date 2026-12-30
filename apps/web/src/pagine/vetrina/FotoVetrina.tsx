// Una foto della vetrina: si guarda ma non si scarica (SOS-03 AC-09). Il blocco toglie "Salva immagine"
// e il trascinamento; chi fa una schermata non si può fermare.
// "senzaFoto": non è in arrivo, manca il consenso (SOS-03 AC-04). Un cuore, così non sembra un errore.
export function FotoVetrina({ url, descrizione, senzaFoto }: { url: string | undefined; descrizione: string; senzaFoto?: boolean }) {
  if (senzaFoto) {
    return (
      <div className="foto-vetrina senza-foto" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 21s-7.5-4.7-9.6-9.2C.9 8.4 2.8 4.5 6.5 4.5c2.3 0 4.3 1.3 5.5 3.2 1.2-1.9 3.2-3.2 5.5-3.2 3.7 0 5.6 3.9 4.1 7.3C19.5 16.3 12 21 12 21z" />
        </svg>
      </div>
    );
  }
  if (!url) return <div className="foto-vetrina" aria-hidden="true" />;
  return <img className="foto-vetrina" src={url} alt={descrizione} draggable={false} onContextMenu={(e) => e.preventDefault()} />;
}

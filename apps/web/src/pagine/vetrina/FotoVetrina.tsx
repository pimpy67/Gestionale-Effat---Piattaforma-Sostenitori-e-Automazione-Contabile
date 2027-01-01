import logo from "../../componenti/immagini/logo.png";

// Una foto della vetrina: si guarda ma non si scarica (SOS-03 AC-09). Il blocco toglie "Salva immagine"
// e il trascinamento; chi fa una schermata non si può fermare.
// "senzaFoto": non è in arrivo, manca il consenso (SOS-03 AC-04) o non è stata scelta. Il logo, così non sembra un errore.
export function FotoVetrina({ url, descrizione, senzaFoto }: { url: string | undefined; descrizione: string; senzaFoto?: boolean }) {
  if (senzaFoto) {
    return (
      <div className="foto-vetrina senza-foto" aria-hidden="true">
        <img src={logo} alt="" />
      </div>
    );
  }
  if (!url) return <div className="foto-vetrina" aria-hidden="true" />;
  return <img className="foto-vetrina" src={url} alt={descrizione} draggable={false} onContextMenu={(e) => e.preventDefault()} />;
}

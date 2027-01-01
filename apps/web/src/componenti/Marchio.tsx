import logo from "./immagini/logo.png";

// Il logo dell'associazione. Sta sempre dentro un collegamento che ha già il suo nome, quindi qui non si ripete.
export function Marchio() {
  return <img className="marchio" src={logo} alt="" width={227} height={224} />;
}

import { act, render } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CampoTesto } from "./CampoTesto";

// Un campo Ionic ridotto all'essenziale: conta solo quando arriva l'evento ionInput.
let scrivi: (valore: string) => void;
vi.mock("@ionic/react", () => ({
  IonInput: ({ onIonInput }: { onIonInput: (e: { detail: { value: string } }) => void }) => {
    scrivi = (value) => onIonInput({ detail: { value } });
    return null;
  },
}));

describe("CampoTesto", () => {
  it("aggiorna il modulo prima dell'evento successivo, per chi preme subito Invio", () => {
    let visto = "";
    function Modulo() {
      const [testo, setTesto] = useState("vecchio");
      visto = testo;
      return <CampoTesto etichetta="Cerca" valore={testo} cambia={setTesto} />;
    }
    render(<Modulo />);
    act(() => {
      scrivi("nuovo");
      expect(visto).toBe("nuovo"); // subito, non alla fine di act
    });
  });
});

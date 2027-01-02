import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { scegliTema, useTemaGestione } from "../tema/tema";
import { BottoneTema } from "./BottoneTema";

vi.mock("@ionic/react", () => ({ IonIcon: () => null, IonButton: ({ children, onClick }: { children: ReactNode; onClick: () => void }) => <button onClick={onClick}>{children}</button> }));
function Pagina({ gestione = true }: { gestione?: boolean }) {
  useTemaGestione(gestione);
  return <BottoneTema />;
}
const tema = () => document.documentElement.dataset.tema;

describe("tema della gestione", () => {
  afterEach(() => {
    cleanup();
    act(() => scegliTema("pastello"));
    localStorage.clear();
  });

  it("parte dal pastello, si accende lo scuro con il pulsante e la scelta resta sul dispositivo", () => {
    render(<Pagina />);
    expect(tema()).toBe("pastello");
    fireEvent.click(screen.getByRole("button", { name: "Tema scuro" }));
    expect(tema()).toBe("scuro");
    expect(localStorage.getItem("effata.tema")).toBe("scuro");
    fireEvent.click(screen.getByRole("button", { name: "Tema chiaro" }));
    expect(tema()).toBe("pastello");
  });

  it("fuori dalla gestione i colori restano quelli dei sostenitori", () => {
    const { rerender } = render(<Pagina />);
    rerender(<Pagina gestione={false} />);
    expect(tema()).toBeUndefined();
  });
});

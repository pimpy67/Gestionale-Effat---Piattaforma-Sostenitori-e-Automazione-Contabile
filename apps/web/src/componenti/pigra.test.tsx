import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pigra } from "./pigra";

vi.mock("./PaginaModulo", () => ({ PaginaModulo: ({ children }: { children: ReactNode }) => <>{children}</> }));

const ricarica = vi.fn();
beforeEach(() => {
  sessionStorage.clear();
  ricarica.mockReset();
  vi.stubGlobal("location", { ...window.location, reload: ricarica });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("pagine scaricate quando servono (NFR-11)", () => {
  it("mostra l'attesa e poi la pagina", async () => {
    const Pagina = pigra(() => Promise.resolve({ default: () => <p>Eccomi</p> }));
    render(<Pagina />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByText("Eccomi")).toBeInTheDocument();
  });

  it("se il file non c'è più ricarica una volta sola, poi lo dice", async () => {
    const manca = () => Promise.reject(new Error("404"));
    const Prima = pigra(manca);
    render(<Prima />);
    await vi.waitFor(() => expect(ricarica).toHaveBeenCalledTimes(1));
    cleanup();
    const Seconda = pigra(manca);
    render(<Seconda />);
    expect(await screen.findByText("Riprova")).toBeInTheDocument();
    expect(ricarica).toHaveBeenCalledTimes(1);
  });
});

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import Bot from "./Bot";

vi.mock("../../../componenti/PaginaGestione", () => ({ PaginaGestione: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick?: () => void }) => (
    <button disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  IonAlert: ({ isOpen, message, buttons }: { isOpen: boolean; message: string; buttons: { text: string; handler?: () => void }[] }) =>
    isOpen ? (
      <div role="alertdialog">
        {message}
        {buttons.map((b) => (
          <button key={b.text} onClick={b.handler}>
            {b.text}
          </button>
        ))}
      </div>
    ) : null,
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) }) as never;
const mostra = () =>
  render(
    <MemoryRouter>
      <Bot />
    </MemoryRouter>,
  );
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it("il primo codice di accesso si crea subito e si vede una volta sola", async () => {
  vi.mocked(api.GET).mockResolvedValueOnce(ok({ creatoIl: null })).mockResolvedValue(ok({ creatoIl: "2026-12-28T10:00:00Z" }));
  vi.mocked(api.POST).mockResolvedValueOnce(ok({ token: "segreto-finto" }));
  mostra();
  fireEvent.click(await screen.findByRole("button", { name: "Crea il codice di accesso" }));
  expect(await screen.findByText("segreto-finto")).toBeInTheDocument();
  expect(await screen.findByText(/^Creato il 28 dicembre 2026/)).toBeInTheDocument();
  cleanup();
  mostra();
  await screen.findByText(/^Creato il/);
  expect(screen.queryByText("segreto-finto")).toBeNull();
});

it("rifarlo chiede conferma, perché ferma il bot", async () => {
  vi.mocked(api.GET).mockResolvedValue(ok({ creatoIl: "2026-12-28T10:00:00Z" }));
  vi.mocked(api.POST).mockResolvedValueOnce(ok({ token: "nuovo-finto" }));
  mostra();
  fireEvent.click(await screen.findByRole("button", { name: "Crea un codice nuovo" }));
  expect(screen.getByRole("alertdialog")).toHaveTextContent("smette subito di funzionare");
  expect(api.POST).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Conferma" }));
  await waitFor(() => expect(screen.getByText("nuovo-finto")).toBeInTheDocument());
});

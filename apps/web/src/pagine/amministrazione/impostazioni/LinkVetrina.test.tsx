import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../../../servizi/api";
import { LinkVetrina } from "./LinkVetrina";

vi.mock("@ionic/react", async (originale) => ({
  ...(await originale<object>()),
  useIonViewWillEnter: vi.fn(),
  IonButton: ({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick?: () => void }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
}));
vi.mock("../../../servizi/api", () => ({ api: { GET: vi.fn(), POST: vi.fn(), DELETE: vi.fn() } }));
const ok = (data?: unknown, status = 200) => ({ data, response: new Response(null, { status }) }) as never;
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it("crea il link, lo copia e lo spegne (FR-REG-08)", async () => {
  const scrivi = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: scrivi } });
  vi.mocked(api.GET).mockResolvedValue(ok({ scadeIl: null }));
  vi.mocked(api.POST).mockResolvedValue(ok({ indirizzo: "https://esempio.invalid/entra#abc", scadeIl: "2027-01-08T12:00:00.000Z" }, 201));
  vi.mocked(api.DELETE).mockResolvedValue(ok(undefined, 204));
  render(<LinkVetrina />);
  expect(await screen.findByText(/nessun link è attivo/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Spegni il link" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Crea il link" }));
  expect(await screen.findByLabelText("Il link da mandare")).toHaveValue("https://esempio.invalid/entra#abc");
  expect(screen.getByText(/attivo fino al 8 gennaio 2027/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Copia il link" }));
  expect(await screen.findByText("Link copiato")).toBeInTheDocument();
  expect(scrivi).toHaveBeenCalledWith("https://esempio.invalid/entra#abc");
  fireEvent.click(screen.getByRole("button", { name: "Spegni il link" }));
  expect(await screen.findByText(/Link spento/)).toBeInTheDocument();
  expect(screen.queryByLabelText("Il link da mandare")).toBeNull();
  vi.unstubAllGlobals();
});

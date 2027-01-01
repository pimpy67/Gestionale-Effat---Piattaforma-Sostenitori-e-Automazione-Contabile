import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Cartolina } from "./Cartolina";
import { disegnaCartolina } from "./disegnaCartolina";

vi.mock("./disegnaCartolina", () => ({ disegnaCartolina: vi.fn().mockResolvedValue(undefined) }));
vi.mock("../../servizi/useLinkFoto", () => {
  const link = { f1: "https://file.invalid/galline.jpg", f2: "https://file.invalid/scarpe.jpg" };
  return { useLinkFoto: () => link };
});

const galline = { categoria: "Due galline", fotoId: "f1" };
const ultimo = () => vi.mocked(disegnaCartolina).mock.calls.at(-1)!;

describe("regala questo aiuto (FR-CAT-03)", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("senza una foto dell'aiuto non c'è niente da regalare", () => {
    const { container } = render(<Cartolina regali={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("nome e dedica finiscono nella cartolina, e si può cambiare aiuto", async () => {
    render(<Cartolina regali={[galline, { categoria: "Scarpe", fotoId: "f2" }]} />);
    expect(disegnaCartolina).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Prepara la cartolina"));
    await waitFor(() => expect(ultimo()[2].titolo).toBe("Un regalo per te"));
    fireEvent.change(screen.getByLabelText(/Per chi è/), { target: { value: "Lucia" } });
    fireEvent.change(screen.getByLabelText(/Dedica/), { target: { value: "Buon compleanno!" } });
    fireEvent.change(screen.getByLabelText("Aiuto"), { target: { value: "1" } });
    await waitFor(() => expect(ultimo()[1]).toContain("scarpe"));
    expect(ultimo()[2]).toMatchObject({ titolo: "Per Lucia", dedica: "Buon compleanno!", firma: "" });
    expect(ultimo()[2].testo).toContain("«Scarpe»");
  });

  it("se la foto non arriva lo dice", async () => {
    vi.mocked(disegnaCartolina).mockRejectedValueOnce(new Error("rete"));
    render(<Cartolina regali={[galline]} />);
    fireEvent.click(screen.getByText("Prepara la cartolina"));
    expect(await screen.findByRole("alert")).toHaveTextContent("non si è caricata");
  });
});

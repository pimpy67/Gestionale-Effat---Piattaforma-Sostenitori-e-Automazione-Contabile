import { statoDopoLeProve } from "./avanzamento";

describe("stato dell'intervento dopo le prove (FR-INT-03)", () => {
  it("è rendicontato solo con tutte le prove", () => {
    expect(statoDopoLeProve("pagato", [true, true])).toBe("rendicontato");
    expect(statoDopoLeProve("realizzato", [true, false])).toBe("realizzato");
    expect(statoDopoLeProve("pagato", [])).toBe("pagato");
  });
  it("la prima prova lo mette in corso; tolta una prova non è più rendicontato", () => {
    expect(statoDopoLeProve("pagato", [true, false])).toBe("in_corso");
    expect(statoDopoLeProve("pagato", [false, false])).toBe("pagato");
    expect(statoDopoLeProve("rendicontato", [true, false])).toBe("in_corso");
  });
});

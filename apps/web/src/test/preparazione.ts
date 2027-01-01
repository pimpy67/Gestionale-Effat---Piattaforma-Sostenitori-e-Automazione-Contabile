import { configure } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import "../traduzioni";

// Il primo disegno di una pagina, a macchina carica, può superare il secondo di attesa predefinito.
configure({ asyncUtilTimeout: 5000 });

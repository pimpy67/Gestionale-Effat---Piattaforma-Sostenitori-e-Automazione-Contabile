import { Injectable } from "@nestjs/common";
import { hash, verify } from "@node-rs/argon2";
import { CifraturaPassword } from "../applicazione/porte";

// Argon2id con i parametri raccomandati da OWASP (19 MiB, 2 passaggi, 1 thread):
// sostenibili sulla VPS da 1 CPU con il picco di 50 accessi del cap. 8.
const PARAMETRI = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

@Injectable()
export class CifraturaArgon2 extends CifraturaPassword {
  calcola(password: string): Promise<string> {
    return hash(password, PARAMETRI); // l'algoritmo predefinito della libreria è Argon2id
  }

  async verifica(hashSalvato: string, password: string): Promise<boolean> {
    try {
      return await verify(hashSalvato, password);
    } catch {
      return false; // hash non valido, per esempio un utente senza password impostata
    }
  }
}

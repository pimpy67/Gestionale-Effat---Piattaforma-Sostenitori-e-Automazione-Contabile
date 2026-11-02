// Porte del modulo accessi verso l'esterno (cap. 10.3, 14.2): le regole conoscono
// queste interfacce, gli adattatori in infrastruttura/ le implementano.

// Password salvate solo in forma non leggibile, con Argon2id (FR-SEC-01, cap. 13.1).
export abstract class CifraturaPassword {
  abstract calcola(password: string): Promise<string>;
  abstract verifica(hash: string, password: string): Promise<boolean>;
}

// Controllo delle password presenti negli elenchi di password violate (FR-SEC-01).
export abstract class ElencoPasswordViolate {
  abstract contiene(password: string): Promise<boolean>;
}

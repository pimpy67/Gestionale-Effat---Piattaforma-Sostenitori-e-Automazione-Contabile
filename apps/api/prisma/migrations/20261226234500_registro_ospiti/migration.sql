-- NFR-08 e FR-REG-05: il registro dice anche quale ospite ha aperto una foto.
-- Prima accettava solo gli utenti, quindi un ospite non poteva vedere nessuna foto.
ALTER TABLE "registro_modifiche" ALTER COLUMN "utente_id" DROP NOT NULL;
ALTER TABLE "registro_modifiche" ADD COLUMN "ospite_id" UUID;
ALTER TABLE "registro_modifiche" ADD CONSTRAINT "registro_modifiche_ospite_id_fkey" FOREIGN KEY ("ospite_id") REFERENCES "ospite"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- Mai due autori. Nessuno dei due solo quando l'ospite è stato cancellato.
ALTER TABLE "registro_modifiche" ADD CONSTRAINT "registro_modifiche_un_autore" CHECK (num_nonnulls("utente_id", "ospite_id") <= 1);

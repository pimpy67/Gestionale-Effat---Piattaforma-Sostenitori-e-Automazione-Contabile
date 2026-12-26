-- SOS-03: la stessa voce sta una volta sola nel carrello e nei preferiti di una persona, anche con due clic insieme.
CREATE UNIQUE INDEX "carrello_utente_id_richiesta_id_key" ON "carrello"("utente_id", "richiesta_id");
CREATE UNIQUE INDEX "carrello_utente_id_categoria_id_key" ON "carrello"("utente_id", "categoria_id");
CREATE UNIQUE INDEX "carrello_ospite_id_richiesta_id_key" ON "carrello"("ospite_id", "richiesta_id");
CREATE UNIQUE INDEX "carrello_ospite_id_categoria_id_key" ON "carrello"("ospite_id", "categoria_id");
CREATE UNIQUE INDEX "preferito_utente_id_richiesta_id_key" ON "preferito"("utente_id", "richiesta_id");
CREATE UNIQUE INDEX "preferito_utente_id_categoria_id_key" ON "preferito"("utente_id", "categoria_id");
CREATE UNIQUE INDEX "preferito_ospite_id_richiesta_id_key" ON "preferito"("ospite_id", "richiesta_id");
CREATE UNIQUE INDEX "preferito_ospite_id_categoria_id_key" ON "preferito"("ospite_id", "categoria_id");

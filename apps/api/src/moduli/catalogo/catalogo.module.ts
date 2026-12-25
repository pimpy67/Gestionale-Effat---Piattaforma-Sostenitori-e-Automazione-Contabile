import { Module } from "@nestjs/common";
import { ServizioCategorie } from "./applicazione/servizio-categorie";
import { RepositoryCategorie } from "./dati/repository-categorie";
import { CategorieController } from "./presentazione/categorie.controller";

// Catalogo: categorie, listino e checklist (PRD FR-CAT-01, FR-INT-03, FR-INT-04).
@Module({
  controllers: [CategorieController],
  providers: [ServizioCategorie, RepositoryCategorie],
  exports: [ServizioCategorie],
})
export class CatalogoModule {}

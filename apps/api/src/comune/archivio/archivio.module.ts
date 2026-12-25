import { Module } from "@nestjs/common";
import { ArchivioFile } from "./archivio-file";

// Il volume dei file, condiviso dai moduli che leggono o scrivono scansioni e foto (PRD cap. 10 e 15).
@Module({
  providers: [ArchivioFile],
  exports: [ArchivioFile],
})
export class ArchivioModule {}

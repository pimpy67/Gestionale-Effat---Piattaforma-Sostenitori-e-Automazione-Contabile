import { Global, Module } from "@nestjs/common";
import { CodaLavori } from "./coda-lavori";

@Global()
@Module({
  providers: [CodaLavori],
  exports: [CodaLavori],
})
export class CodaModule {}

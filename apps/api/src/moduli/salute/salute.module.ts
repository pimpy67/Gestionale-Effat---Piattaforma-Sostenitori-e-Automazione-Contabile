import { Module } from "@nestjs/common";
import { RepositoryStatoServer } from "../server/repository-stato-server";
import { SaluteController } from "./salute.controller";

@Module({
  controllers: [SaluteController],
  providers: [RepositoryStatoServer],
})
export class SaluteModule {}

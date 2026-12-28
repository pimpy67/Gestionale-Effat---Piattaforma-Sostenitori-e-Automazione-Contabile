import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from "@nestjs/swagger";

// Specifica OpenAPI generata dal codice (NFR-12): la usano Swagger UI e il client dell'app web (cap. 14.1).
export function documentoOpenApi(app: INestApplication): OpenAPIObject {
  return SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle("Gestionale Effatà – API").setVersion("1").addBearerAuth().addBearerAuth({ type: "http", scheme: "bearer", description: "Il token del bot (cap. 11.5)" }, "bot").build(),
  );
}

CREATE TABLE "ChamadaDirigente" (
  "congId" INTEGER NOT NULL REFERENCES "Congregacoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "data" DATE NOT NULL,
  "pessoaId" INTEGER NOT NULL,
  "nome" TEXT NOT NULL,
  "situacao" TEXT NOT NULL CHECK ("situacao" IN ('presente', 'falta', 'justificada')),
  PRIMARY KEY ("congId", "data")
);

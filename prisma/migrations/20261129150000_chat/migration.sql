-- CreateTable
CREATE TABLE "PresencaChat" (
    "usuarioId" INTEGER NOT NULL,
    "vistaEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PresencaChat_pkey" PRIMARY KEY ("usuarioId")
);

-- CreateTable
CREATE TABLE "MensagemChat" (
    "id" SERIAL NOT NULL,
    "remetenteId" INTEGER NOT NULL,
    "destinatarioId" INTEGER NOT NULL,
    "chave" UUID NOT NULL,
    "texto" TEXT NOT NULL,
    "enviadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MensagemChat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PresencaChat_vistaEm_idx" ON "PresencaChat"("vistaEm");

-- CreateIndex
CREATE INDEX "MensagemChat_remetenteId_destinatarioId_id_idx" ON "MensagemChat"("remetenteId", "destinatarioId", "id");

-- CreateIndex
CREATE INDEX "MensagemChat_destinatarioId_idx" ON "MensagemChat"("destinatarioId");

-- CreateIndex
CREATE UNIQUE INDEX "MensagemChat_remetenteId_chave_key" ON "MensagemChat"("remetenteId", "chave");

-- AddForeignKey
ALTER TABLE "PresencaChat" ADD CONSTRAINT "PresencaChat_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensagemChat" ADD CONSTRAINT "MensagemChat_remetenteId_fkey" FOREIGN KEY ("remetenteId") REFERENCES "Usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensagemChat" ADD CONSTRAINT "MensagemChat_destinatarioId_fkey" FOREIGN KEY ("destinatarioId") REFERENCES "Usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;


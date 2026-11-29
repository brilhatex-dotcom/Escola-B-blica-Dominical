"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Cormorant_Garamond } from "next/font/google";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LOGO_ALT, LOGO_HEIGHT, LOGO_SRC, LOGO_WIDTH } from "@/lib/brand";
import { DRONE_POSTER } from "@/lib/media";
import styles from "./certificado.module.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--fonte-certificado",
  display: "swap",
});

interface Aluno {
  nome: string;
  classe: string;
  congregacao: string;
  taxa: number;
}

function dataCurta(iso: string) {
  return iso.split("-").reverse().join("/");
}

export function ModeloCertificado({
  aluno,
  periodo,
  fechar,
}: {
  aluno?: Aluno;
  periodo: { de: string; ate: string } | null;
  fechar: () => void;
}) {
  const [nome, setNome] = useState(aluno?.nome ?? "");
  const [congregacao, setCongregacao] = useState(aluno?.congregacao ?? "");
  const textoPadrao = aluno ? `Pela dedicação ao estudo da Palavra de Deus e pela frequência de ${aluno.taxa.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% nas aulas da Escola Bíblica Dominical${aluno.classe === "Sem classe" ? "" : `, na classe ${aluno.classe}` }.` : "Em reconhecimento à dedicação ao ensino da Palavra de Deus e à contribuição para a formação cristã na Escola Bíblica Dominical.";
  const [corpo, setCorpo] = useState(textoPadrao);
  const [marcaPronta, setMarcaPronta] = useState(false);
  const [fachadaCarregada, setFachadaCarregada] = useState(false);
  const [erroFachada, setErroFachada] = useState(false);
  const [erroMarca, setErroMarca] = useState(false);
  const recorte = periodo && `${dataCurta(periodo.de)} a ${dataCurta(periodo.ate)}`;
  const nomeCongregacao = congregacao.trim();
  const local = nomeCongregacao && nomeCongregacao !== "—" ? nomeCongregacao : "";

  function documento(paraImprimir = false) {
    return (
      <article className={`${styles.folha} ${cormorant.variable}`} aria-label="Certificado da Escola Bíblica Dominical">
        {/* Imagem decorativa como elemento para aparecer também na impressão. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.fachada}
          src={DRONE_POSTER}
          alt=""
          hidden={erroFachada}
          onLoad={paraImprimir ? () => setFachadaCarregada(true) : undefined}
          onError={paraImprimir ? () => setErroFachada(true) : undefined}
        />
        <div className={styles.moldura}>
          {/* O arquivo oficial é exibido com a proporção original. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.marca}
            src={LOGO_SRC}
            alt={LOGO_ALT}
            width={LOGO_WIDTH}
            height={LOGO_HEIGHT}
            onLoad={paraImprimir ? () => setMarcaPronta(true) : undefined}
            onError={paraImprimir ? () => setErroMarca(true) : undefined}
          />
          <p className={styles.instituicao}>Escola Bíblica Dominical · Campo de Betânia, PE</p>
          <h2 className={styles.titulo}>Certificado</h2>
          <p className={styles.categoria}>{aluno ? "Frequência exemplar" : "Reconhecimento docente"}</p>
          <p className={styles.introducao}>{aluno ? "Conferido a" : "Em homenagem a"}</p>
          <p className={styles.nome}>{nome.trim() || "Nome do homenageado"}</p>
          <p className={styles.motivo}>
            {corpo.trim()}
          </p>
          {(local || recorte) && (
            <p className={styles.detalhes}>{[local && `Congregação ${local}`, recorte].filter(Boolean).join(" · ")}</p>
          )}
          <div className={styles.divisor} aria-hidden="true"><span /></div>
          <footer className={styles.assinaturas}>
            <span>Supervisão da EBD</span>
            <span>Secretaria da EBD</span>
          </footer>
        </div>
      </article>
    );
  }

  return (
    <Dialog open onOpenChange={(aberto) => { if (!aberto) fechar(); }}>
      <DialogContent className="max-w-4xl print:hidden">
        <DialogHeader>
          <DialogTitle>{aluno ? "Certificado do aluno" : "Certificado de reconhecimento docente"}</DialogTitle>
          <DialogDescription>Confira a prévia antes de imprimir ou salvar como PDF.</DialogDescription>
        </DialogHeader>
        {!aluno && (
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Nome para o certificado
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={120}
                required
                className="rounded-lg border border-white/15 bg-brand-950 px-3 py-2"
              />
            </label>
            <label className="grid gap-1 text-sm">
              Congregação (opcional)
              <input
                value={congregacao}
                onChange={(e) => setCongregacao(e.target.value)}
                maxLength={100}
                className="rounded-lg border border-white/15 bg-brand-950 px-3 py-2"
              />
            </label>
          </div>
        )}
        <div className="mb-5 rounded-xl border border-white/15 bg-brand-950 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="corpo-certificado" className="text-sm font-semibold">Texto do certificado</label>
            <button type="button" className="text-xs text-gold-200 underline underline-offset-4 disabled:opacity-50"
              disabled={corpo === textoPadrao} onClick={() => setCorpo(textoPadrao)}>
              Restaurar texto padrão
            </button>
          </div>
          <textarea id="corpo-certificado" rows={3} maxLength={360} value={corpo}
            aria-describedby="limite-corpo-certificado" onChange={(e) => setCorpo(e.target.value)}
            className="w-full rounded-lg border border-white/20 bg-brand-900/50 px-3 py-2 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-gold-300"
          />
          <p id="limite-corpo-certificado" className="mt-1 text-xs text-brand-100">
            A prévia abaixo acompanha a edição. {corpo.length}/360 caracteres.
          </p>
        </div>
        {documento()}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          {erroMarca && <p role="alert" className="text-sm">O símbolo da IEADPE não carregou. Reabra a prévia para tentar de novo.</p>}
          {erroFachada && <p role="status" className="text-sm">A foto da fachada não carregou. A impressão usará o fundo marfim.</p>}
          <Button
            disabled={!corpo.trim() || !nome.trim() || !marcaPronta || erroMarca || (!fachadaCarregada && !erroFachada)}
            onClick={async () => { await document.fonts.ready; window.print(); }}
          >
            <Printer className="h-4 w-4" />
            Imprimir ou salvar PDF
          </Button>
        </div>
      </DialogContent>
      {createPortal(
        <div className={styles.impressao} aria-hidden="true">
          <style>{`@media print { @page { size: A4 landscape; margin: 9mm; } }`}</style>
          {documento(true)}
        </div>,
        document.body,
      )}
    </Dialog>
  );
}

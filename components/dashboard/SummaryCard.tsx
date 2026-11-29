"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BookMarked, CircleCheck, CircleDashed, RefreshCw, TriangleAlert, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { numero, tempoRelativo } from "@/lib/dashboard/formato";
import type { LicaoDaSemana, ResumoDomingo } from "@/lib/dashboard/tipos";

/**
 * Resumo do domingo — a resposta a "como esta indo a manha de hoje".
 *
 * O bloco das classes tem uma barra de progresso porque "41 iniciadas" e um
 * numero sem significado sozinho: 41 de 53 e um domingo bem encaminhado, 41 de
 * 120 seria um problema. A barra da essa proporcao antes de qualquer leitura.
 *
 * A pendencia aparece como NUMERO PROPRIO, e nao so como resto da barra. As 12
 * classes que ainda nao comecaram sao exatamente a lista de telefonemas que a
 * secretaria precisa dar — e o que ela veio procurar aqui.
 */

export interface SummaryCardProps {
  resumo: ResumoDomingo;
  /** Quando o painel buscou estes numeros pela ultima vez (epoch ms). */
  atualizadoEm?: number | null;
  className?: string;
}

function Linha({
  icone: Icone,
  rotulo,
  valor,
  destaque = false,
}: {
  icone: typeof Users;
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] ring-1 ring-white/8">
        <Icone className={cn("h-3.5 w-3.5", destaque ? "text-gold-300" : "text-brand-300/75")} />
      </span>
      <span className="min-w-0 flex-1 truncate text-[0.8rem] text-brand-200/70">{rotulo}</span>
      <span
        className={cn(
          "shrink-0 text-[0.86rem] font-semibold tabular-nums",
          destaque ? "text-gold-200" : "text-white",
        )}
      >
        {valor}
      </span>
    </div>
  );
}

const fmtDia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });

/** "Hoje", "Domingo, 30/11". */
function quando(domingo: string | null): string | null {
  if (!domingo) return null;
  const hoje = new Date();
  const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  return domingo === hojeIso ? "Hoje" : `Domingo, ${fmtDia.format(new Date(`${domingo}T00:00:00Z`))}`;
}

/**
 * A lição da semana. Troca SOZINHA quando o domingo vira — o servidor decide
 * qual é (cadastro da secretaria, ou o calendário CPAD embutido).
 */
function BlocoLicao({ licao }: { licao: LicaoDaSemana }) {
  if (licao.situacao === "sem-cadastro") {
    return (
      <div className="mt-4 rounded-xl border border-gold-400/25 bg-gold-400/[0.07] p-3.5">
        <div className="flex items-center gap-2">
          <TriangleAlert className="h-3.5 w-3.5 shrink-0 text-gold-300" />
          <p className="text-[0.66rem] uppercase tracking-[0.16em] text-gold-200/85">Lição da semana</p>
        </div>
        <p className="mt-1.5 text-[0.88rem] leading-snug text-white">{licao.titulo}.</p>
        <p className="mt-1 text-[0.74rem] text-brand-200/60">
          Cadastre os 13 títulos uma vez e o painel passa a mostrar a lição certa a cada domingo.
        </p>
        <Link
          href="/dashboard/licoes?cadastrar=1"
          className="mt-2.5 inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-gold-200 hover:underline"
        >
          Cadastrar lições do trimestre
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  const dia = quando(licao.domingo);
  const progresso = licao.total ? Math.min(1, licao.numero / licao.total) : null;

  return (
    <div className="mt-4 rounded-xl border border-gold-400/15 bg-gold-400/[0.06] p-3.5">
      <div className="flex items-center gap-2">
        <BookMarked className="h-3.5 w-3.5 shrink-0 text-gold-300" />
        <p className="min-w-0 flex-1 truncate text-[0.66rem] uppercase tracking-[0.16em] text-gold-200/85">
          Lição {licao.numero}
          {licao.total ? <span className="text-gold-200/55"> de {licao.total}</span> : null}
        </p>
        {dia && (
          <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.66rem] text-brand-100/80">{dia}</span>
        )}
      </div>

      <p className="mt-1.5 font-serif text-[1rem] leading-snug text-white">{licao.titulo}</p>
      {licao.tema && <p className="mt-1 line-clamp-2 text-[0.74rem] leading-snug text-brand-100/65">{licao.tema}</p>}
      <p className="mt-1 text-[0.7rem] text-brand-200/50">{licao.revista}</p>

      {progresso !== null && (
        <div
          className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/8"
          role="progressbar"
          aria-valuenow={licao.numero}
          aria-valuemin={0}
          aria-valuemax={licao.total ?? undefined}
          aria-label="Andamento do trimestre"
        >
          <span className="block h-full rounded-full bg-gold-400/70" style={{ width: `${progresso * 100}%` }} />
        </div>
      )}

      {licao.proxima && (
        <p className="mt-2.5 border-t border-white/8 pt-2 text-[0.72rem] leading-snug text-brand-200/65">
          <span className="text-brand-200/45">Próxima · {quando(licao.proxima.domingo)}:</span>{" "}
          Lição {licao.proxima.numero} — {licao.proxima.titulo}
        </p>
      )}
    </div>
  );
}

export function SummaryCard({ resumo, atualizadoEm, className }: SummaryCardProps) {
  const { licao, classesIniciadas, classesTotal, presentes, visitantes, professores } = resumo;
  const pendentes = Math.max(0, classesTotal - classesIniciadas);
  const proporcao = classesTotal > 0 ? classesIniciadas / classesTotal : 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      className={cn("glass-panel relative overflow-hidden rounded-2xl p-5", className)}
      aria-labelledby="titulo-resumo"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/40 to-transparent"
      />

      <h2
        id="titulo-resumo"
        className="font-display text-[0.9rem] font-semibold uppercase tracking-[0.14em] text-white"
      >
        Resumo do domingo
      </h2>

      {/* ---------------- Licao da semana ---------------- */}
      <BlocoLicao licao={licao} />

      {/* ---------------- Classes ---------------- */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[0.8rem] text-brand-200/70">Classes iniciadas</span>
          <span className="text-[0.86rem] font-semibold tabular-nums text-white">
            {classesIniciadas}
            <span className="text-brand-200/45"> / {classesTotal}</span>
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={classesIniciadas}
          aria-valuemin={0}
          aria-valuemax={classesTotal}
          aria-label="Classes que já iniciaram a chamada"
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/8"
        >
          <motion.span
            initial={{ width: 0 }}
            animate={{ width: `${proporcao * 100}%` }}
            transition={{ duration: 1.1, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="block h-full rounded-full bg-gradient-to-r from-brand-400 to-gold-400"
          />
        </div>

        <div className="mt-2.5 flex items-center gap-4 text-[0.74rem]">
          <span className="flex items-center gap-1.5 text-emerald-300/85">
            <CircleCheck className="h-3.5 w-3.5" />
            {classesIniciadas} iniciadas
          </span>
          <span
            className={cn(
              "flex items-center gap-1.5",
              pendentes > 0 ? "text-gold-200/85" : "text-brand-200/45",
            )}
          >
            <CircleDashed className="h-3.5 w-3.5" />
            {pendentes} {pendentes === 1 ? "pendente" : "pendentes"}
          </span>
        </div>
      </div>

      {/* ---------------- Numeros ---------------- */}
      <div className="mt-4 divide-y divide-white/6 border-t border-white/8 pt-1">
        <Linha icone={Users} rotulo="Presentes" valor={numero(presentes)} destaque />
        <Linha icone={UserRound} rotulo="Visitantes" valor={numero(visitantes)} />
        <Linha icone={UserRound} rotulo="Professores" valor={numero(professores)} />
      </div>

      {/* ---------------- Atualizacao automatica ---------------- */}
      {/*
        Antes dizia "Aguardando a primeira sincronização" para sempre — o campo
        nunca era preenchido. Agora diz a verdade: quando estes números foram
        buscados, e que o painel se atualiza sozinho.
      */}
      <div className="mt-3 flex items-center gap-2 border-t border-white/8 pt-3 text-[0.72rem] text-brand-200/50">
        <RefreshCw className="h-3 w-3 shrink-0" />
        {atualizadoEm ? (
          <>Atualizado {tempoRelativo(atualizadoEm)} · atualiza sozinho a cada minuto</>
        ) : (
          <>Atualiza sozinho a cada minuto</>
        )}
      </div>
    </motion.section>
  );
}

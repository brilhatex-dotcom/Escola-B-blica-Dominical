"use client";

import { motion } from "framer-motion";
import { CircleCheck, CircleDashed, RefreshCw, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { numero, tempoRelativo } from "@/lib/dashboard/formato";
import type { ResumoDomingo } from "@/lib/dashboard/tipos";
import { ItemDeLicao, quando } from "./LicoesDoDomingo";

/**
 * Resumo deste domingo — os temas de cada classe e "como esta indo a manha".
 *
 * Os temas vem listados (Adultos, Jovens, Adolescentes), um embaixo do outro,
 * e nao em abas: a pedido da lideranca, quem abre o painel ve as tres licoes
 * de uma vez. O domingo seguinte, com os objetivos, fica no quadro ao lado
 * (`ProximoDomingoCard`).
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

export function SummaryCard({ resumo, atualizadoEm, className }: SummaryCardProps) {
  const { classesIniciadas, classesTotal, presentes, visitantes, professores } = resumo;
  const licoes = resumo.licoes?.length ? resumo.licoes : [resumo.licao];
  const dia = quando(licoes[0]?.domingo);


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

      <div className="flex items-center justify-between gap-2">
        <h2
          id="titulo-resumo"
          className="font-display text-[0.9rem] font-semibold uppercase tracking-[0.14em] text-white"
        >
          Resumo deste domingo
        </h2>
        {dia && (
          <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.66rem] text-brand-100/80">{dia}</span>
        )}
      </div>

      {/* ---------------- Os temas deste domingo, por classe ---------------- */}
      <ul className="mt-4 divide-y divide-white/6 rounded-xl border border-gold-400/15 bg-gold-400/[0.05] p-3.5">
        {licoes.map((l) => (
          <ItemDeLicao key={l.categoria} licao={l} />
        ))}
      </ul>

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

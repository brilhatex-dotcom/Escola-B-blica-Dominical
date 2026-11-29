"use client";

import { motion } from "framer-motion";
import { CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LicaoDaSemana } from "@/lib/dashboard/tipos";
import { ItemDeLicao, quando } from "./LicoesDoDomingo";

/**
 * Próximo domingo — o tema de cada classe no domingo seguinte, com os
 * OBJETIVOS da lição (da revista do professor), para quem vai ensinar se
 * preparar durante a semana.
 *
 * Troca sozinho quando o domingo vira. Objetivo que a CPAD ainda não liberou
 * aparece como "ainda não publicados", em vez de um espaço vazio que pareceria
 * defeito.
 */
export function ProximoDomingoCard({ licoes, className }: { licoes: LicaoDaSemana[]; className?: string }) {
  const dia = quando(licoes[0]?.domingo);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={cn("glass-panel relative overflow-hidden rounded-2xl p-5", className)}
      aria-labelledby="titulo-proximo-domingo"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/40 to-transparent"
      />
      <div className="flex items-center justify-between gap-2">
        <h2
          id="titulo-proximo-domingo"
          className="flex items-center gap-2 font-display text-[0.9rem] font-semibold uppercase tracking-[0.14em] text-white"
        >
          <CalendarClock className="h-4 w-4 text-gold-300" />
          Próximo domingo
        </h2>
        {dia && (
          <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.66rem] text-brand-100/80">{dia}</span>
        )}
      </div>

      {licoes.length === 0 ? (
        <p className="mt-4 text-[0.8rem] text-brand-200/55">Sem lições cadastradas para o próximo domingo.</p>
      ) : (
        <ul className="mt-4 divide-y divide-white/6">
          {licoes.map((l) => (
            <ItemDeLicao key={l.categoria} licao={l} comObjetivos />
          ))}
        </ul>
      )}
    </motion.section>
  );
}

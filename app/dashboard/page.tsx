"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GraduationCap, School, UserRoundCheck, Users } from "lucide-react";
import { BirthdayCard } from "@/components/dashboard/BirthdayCard";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { DestaqueCard } from "@/components/dashboard/DestaqueCard";
import { LeadershipCard } from "@/components/dashboard/LeadershipCard";
import { ProximoDomingoCard } from "@/components/dashboard/ProximoDomingoCard";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { Saudacao } from "@/components/dashboard/Saudacao";
import { SummaryCard } from "@/components/dashboard/SummaryCard";
import { SystemStatus } from "@/components/dashboard/SystemStatus";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useAcesso } from "@/components/acesso/AcessoProvider";
import { carregarPainel } from "@/lib/dashboard/dados";
import type { ChaveIndicador, DadosPainel } from "@/lib/dashboard/tipos";

/**
 * Dashboard — o centro de comando da Escola Biblica Dominical.
 *
 * A ORDEM DOS BLOCOS RESPONDE, NESTA SEQUENCIA, AS QUATRO PERGUNTAS DE QUEM
 * ACABOU DE ENTRAR:
 *
 *   1. Que dia e hoje, e o que se estuda?   -> saudacao, versiculo, licao
 *   2. Como esta a EBD?                     -> os quatro numeros
 *   3. Como esta HOJE?                      -> resumo deste domingo (primeiro)
 *   4. E o que vem?                         -> proximo domingo, com objetivos
 *   5. O que aconteceu agora ha pouco?      -> destaque, aniversarios
 *
 * "Equipe e Estrutura", o grafico de "Frequencia Mensal" e a "Agenda" sairam
 * a pedido da lideranca: o painel e para o domingo, e a analise por periodo ja mora na
 * area de Estatisticas. Sem eles, o resumo do domingo sobe para logo abaixo
 * dos quatro numeros — a informacao mais perecivel do painel nao pode exigir
 * rolagem num domingo de manha.
 *
 * O PAINEL SE ATUALIZA SOZINHO a cada minuto, enquanto a aba esta a vista: a
 * secretaria deixa a tela aberta no domingo e ve as classes iniciando e os
 * presentes subindo sem apertar F5. E a licao da semana troca sozinha quando
 * o domingo vira (ver `lerLicaoDaSemana`).
 */

/** De quanto em quanto tempo o painel se atualiza sozinho. */
const ATUALIZAR_A_CADA_MS = 60_000;

const ICONES: Record<ChaveIndicador, typeof Users> = {
  alunos: GraduationCap,
  classes: School,
  presentes: UserRoundCheck,
  visitantes: Users,
};

export default function DashboardPage() {
  const [dados, setDados] = useState<DadosPainel | null>(null);
  const [hoje, setHoje] = useState<Date | undefined>(undefined);
  /** Quando os números foram buscados pela última vez (epoch ms). */
  const [atualizadoEm, setAtualizadoEm] = useState<number | null>(null);
  const ultimaBusca = useRef(0);
  const { sessao } = useAcesso();
  // Atividades Recentes é informação de quem administra o campo — uma
  // secretária de congregação não precisa saber o que mudou em cadastros que
  // não são o dela. Pedido da liderança: só para quem enxerga o campo inteiro.
  const ehAdministracaoDoCampo = sessao?.escopo === "campo";

  useEffect(() => {
    // `hoje` so no cliente: o servidor esta em UTC e marcaria o aniversariante
    // errado para quem esta em Pernambuco depois das 21h.
    setHoje(new Date());
    ultimaBusca.current = Date.now();
    void carregarPainel().then((d) => {
      setDados(d);
      setAtualizadoEm(Date.now());
    });
  }, []);

  /*
   * A atualização automática NÃO usa `carregarPainel`: em caso de falha ele
   * devolve o painel de DEMONSTRAÇÃO, e um soluço de rede trocaria os números
   * reais do domingo por números de exemplo no meio da manhã. Aqui, falhou,
   * fica o que já estava na tela — e tenta de novo no minuto seguinte.
   */
  const atualizar = useCallback(async () => {
    if (document.visibilityState !== "visible" || !navigator.onLine) return;
    ultimaBusca.current = Date.now();
    try {
      const res = await fetch("/api/painel", { cache: "no-store" });
      if (!res.ok) return;
      const novo = (await res.json()) as DadosPainel;
      setDados((atual) => (novo.origem === "banco" || atual?.origem !== "banco" ? novo : atual));
      setHoje(new Date());
      setAtualizadoEm(Date.now());
    } catch {
      /* sem rede agora: tenta no próximo minuto */
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => void atualizar(), ATUALIZAR_A_CADA_MS);
    // Voltou para a aba (ou o celular desbloqueou) depois de um tempo: atualiza já.
    const aoVoltar = () => {
      if (document.visibilityState === "visible" && Date.now() - ultimaBusca.current > ATUALIZAR_A_CADA_MS) {
        void atualizar();
      }
    };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("online", aoVoltar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("online", aoVoltar);
    };
  }, [atualizar]);

  if (!dados) return <EsqueletoDoPainel />;

  return (
    <>
      <Saudacao
        nome={dados.usuario.nome}
        versiculo={dados.versiculo}
        licao={dados.resumo.licao}
      />

      {/*
        AVISO DE DEMONSTRACAO.

        Aparece quando `/api/painel` nao conseguiu falar com o Postgres e a tela
        caiu no conjunto de exemplo. Sem ele, o painel mostraria numeros
        inventados com a mesma cara dos numeros reais — e alguem fecharia o
        relatorio do domingo com eles.
      */}
      {dados.origem === "exemplo" && (
        <Alert tipo="alerta" titulo="Dados de demonstração" className="mb-4">
          <p>
            Estes números são de exemplo — <strong>não são a chamada de hoje</strong>.
          </p>
          {/*
            O QUE FAZER, e nao so o que aconteceu.

            "O banco não respondeu" e verdadeiro e inutil: as duas causas
            possiveis se resolvem em lugares diferentes — uma no painel da
            Vercel, outra no SQL Editor do Neon. Sem distinguir, so resta
            tentar as duas as cegas.
          */}
          {dados.causa === "sem-variavel" && (
            <p className="mt-1.5">
              O endereço do banco não foi encontrado. Confira, nas variáveis de
              ambiente da Vercel, se existe alguma terminando em{" "}
              <code className="rounded bg-white/8 px-1">DATABASE_URL</code> ou{" "}
              <code className="rounded bg-white/8 px-1">POSTGRES_PRISMA_URL</code>.
            </p>
          )}
          {dados.causa === "sem-tabelas" && (
            <p className="mt-1.5">
              O banco respondeu, mas as tabelas de pessoas e cargos ainda não
              existem. Aplique{" "}
              <code className="rounded bg-white/8 px-1">prisma/aplicar-fase-05.sql</code>{" "}
              no SQL Editor do Neon — leva um minuto e pode ser feito com o
              sistema no ar.
            </p>
          )}
          {(dados.causa === "outro" || dados.causa === undefined) && (
            <p className="mt-1.5">
              A conexão com o banco falhou. Assim que ela voltar, o painel passa
              a mostrar os dados reais sozinho.
            </p>
          )}
        </Alert>
      )}

      {/* ---------------- Os quatro numeros ---------------- */}
      <section aria-label="Indicadores da Escola Bíblica" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dados.indicadores.map((ind, i) => (
          <DashboardCard
            key={ind.chave}
            indicador={ind}
            icone={ICONES[ind.chave]}
            indice={i}
          />
        ))}
      </section>

      {/* ----------------------------------------------------------------
        O resto do painel, em três colunas no computador.

        "Resumo deste domingo" (os temas de cada classe e a chamada) e
        "Próximo domingo" (temas e objetivos) vêm primeiro, lado a lado, cada
        um ocupando duas linhas: é o que muda de semana a semana. Na terceira
        coluna, o destaque e os aniversariantes. No celular, tudo vira uma
        coluna só, nesta mesma ordem.
        ---------------------------------------------------------------- */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <SummaryCard resumo={dados.resumo} atualizadoEm={atualizadoEm} className="xl:row-span-2" />
        <ProximoDomingoCard licoes={dados.resumo.proximas ?? []} className="xl:row-span-2" />
        <DestaqueCard destaques={dados.destaques} />
        <BirthdayCard aniversariantes={dados.aniversariantes} hoje={hoje} />
        {/*
          A liderança é informação institucional, estável — consultada uma vez
          e não de novo; por isso vem depois do que muda a cada domingo.
        */}
        <LeadershipCard lideranca={dados.lideranca} />
        {ehAdministracaoDoCampo && <RecentActivity atividades={dados.atividades} className="lg:col-span-2" />}

        {/*
          O estado do sistema aparece duas vezes de proposito: em miniatura no
          cabecalho, sempre visivel, e por extenso aqui. A versao compacta
          responde "estou online?"; esta responde "o que esta acontecendo com
          os meus dados?", que e outra pergunta e precisa de espaco.
        */}
        <SystemStatus
          variante="detalhado"
          className={ehAdministracaoDoCampo ? "lg:col-span-2 xl:col-span-3" : "lg:col-span-2 xl:col-span-2"}
        />
      </div>
    </>
  );
}

/**
 * Espera do primeiro carregamento.
 *
 * As medidas acompanham o conteudo real — 4 cartoes, resumo e os cartoes ao lado.
 * Um esqueleto de tamanho diferente do que vai entrar empurra a tela quando os
 * dados chegam, e a pessoa clica no lugar errado; nesse caso e melhor nao ter
 * esqueleto nenhum.
 */
function EsqueletoDoPainel() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando o painel…</span>

      <Skeleton className="h-8 w-72" />
      <Skeleton className="mt-2 h-4 w-56" />

      <div className="mt-5 grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <Skeleton className="h-[6.5rem] rounded-2xl" />
        <Skeleton className="h-[6.5rem] rounded-2xl" />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[12.5rem] rounded-2xl" />
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-[26rem] rounded-2xl xl:row-span-2" />
        <Skeleton className="h-[12.5rem] rounded-2xl" />
        <Skeleton className="h-[12.5rem] rounded-2xl" />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const OPCOES = [
  { valor: "presente", rotulo: "Presente" },
  { valor: "falta", rotulo: "Falta" },
  { valor: "justificada", rotulo: "Falta justificada" },
] as const;

type Situacao = (typeof OPCOES)[number]["valor"];
type Dirigente = { pessoaId: number; nome: string; situacao: Situacao | null };

export function ChamadaDirigente({ congId, data, editavel }: {
  congId: number;
  data: string;
  editavel: boolean;
}) {
  const [dirigente, setDirigente] = useState<Dirigente | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const controle = new AbortController();
    const params = new URLSearchParams({ cong: String(congId), data });
    void (async () => {
      try {
        const res = await fetch(`/api/chamada/dirigente?${params}`, { signal: controle.signal, cache: "no-store" });
        const dados = await res.json();
        if (!res.ok) throw new Error(dados.erro ?? "Não foi possível carregar o dirigente.");
        if (!controle.signal.aborted) setDirigente(dados.dirigente);
      } catch {
        if (!controle.signal.aborted) setErro("Não foi possível carregar o dirigente. Confira a conexão.");
      } finally {
        if (!controle.signal.aborted) setCarregando(false);
      }
    })();
    return () => controle.abort();
  }, [congId, data]);

  async function marcar(situacao: Situacao) {
    if (!dirigente || salvando) return;
    setSalvando(true);
    setErro("");
    setAviso("");
    try {
      const res = await fetch("/api/chamada/dirigente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ congId, data, pessoaId: dirigente.pessoaId, situacao }),
      });
      const dados = await res.json();
      if (!res.ok) throw new Error(dados.erro ?? "Não foi possível salvar.");
      setDirigente(dados.dirigente);
      setAviso("Chamada do dirigente salva.");
    } catch (causa) {
      setErro(causa instanceof Error && causa.message !== "Failed to fetch"
        ? causa.message : "Sem conexão. A marcação não foi confirmada.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="mb-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4" aria-label="Chamada do dirigente">
      <h2 className="font-semibold text-gold-100">Dirigente da congregação</h2>
      {carregando && <p role="status" className="mt-2 text-sm text-brand-200">Carregando dirigente…</p>}
      {!carregando && !erro && !dirigente && <p className="mt-2 text-sm text-brand-200">Sem dirigente cadastrado para esta data.</p>}
      {dirigente && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-brand-50">{dirigente.nome}</p>
            <p className="text-xs text-brand-200">{OPCOES.find((opcao) => opcao.valor === dirigente.situacao)?.rotulo ?? "Não marcado"}</p>
          </div>
          {editavel && <div className="flex flex-wrap gap-2" role="group" aria-label="Marcar situação do dirigente">
            {OPCOES.map(({ valor, rotulo }) => (
              <Button key={valor} type="button" size="sm" variant={dirigente.situacao === valor ? "default" : "ghost"}
                aria-pressed={dirigente.situacao === valor} disabled={salvando}
                onClick={() => void marcar(valor)}>
                {rotulo}
              </Button>
            ))}
          </div>}
        </div>
      )}
      {(erro || aviso) && <p className="mt-2 text-sm text-brand-100" role="status">{erro || aviso}</p>}
    </section>
  );
}

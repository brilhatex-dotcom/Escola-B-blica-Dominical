"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarRange, Loader2, Save, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { campoBase } from "@/components/crud/FormularioModal";
import { CATEGORIAS_DE_CLASSE } from "@/lib/ebd/categorias";
import {
  chaveDoTrimestre,
  domingosDoTrimestre,
  rotuloDaChave,
  trimestreDoCalendario,
} from "@/lib/ebd/calendarioCpad";

/**
 * Cadastrar o trimestre inteiro de uma vez — cola os 13 títulos, o sistema
 * põe cada um no seu domingo.
 *
 * Para Adultos, Jovens e Adolescentes, o botão "Preencher pelo calendário
 * CPAD" traz os títulos do
 * sumário oficial que já está no sistema (lib/ebd/calendarioCpad.ts): é
 * conferir e gravar. Depois disso o card do Dashboard mostra a lição certa a
 * cada domingo, e a tela de Lições passa a acompanhar o que cada classe deu.
 */

const fmtDia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const diaBr = (iso: string) => fmtDia.format(new Date(`${iso}T00:00:00Z`));

function trimestresParaEscolher(): string[] {
  const hoje = new Date();
  const lista: string[] = [];
  // O anterior (para completar o que faltou), o atual e os dois seguintes.
  for (let i = -1; i <= 2; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() + i * 3, 1);
    lista.push(chaveDoTrimestre(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`));
  }
  return [...new Set(lista)];
}

/** O título sem a numeração que veio colada ("Lição 01: ", "1 - "…), só para a prévia. */
const semNumero = (t: string) => t.replace(/^(?:li[çc][ãa]o\s*)?0*\d+\s*[.:\-–—)]\s*/i, "").trim();

export function ModalTrimestre({
  aberto,
  aoFechar,
  aoGravar,
  categoriaInicial = "adultos",
}: {
  aberto: boolean;
  aoFechar: () => void;
  /** Vem do card do Dashboard (?categoria=jovens), para abrir já na classe certa. */
  categoriaInicial?: string;
  aoGravar: (corpo: { chave: string; tipoClasse: string; inicio: string; tema: string; titulos: string[] }) => Promise<string | void>;
}) {
  const opcoes = useMemo(trimestresParaEscolher, []);
  const [chave, setChave] = useState(opcoes[1] ?? opcoes[0]);
  const [tipoClasse, setTipoClasse] = useState(categoriaInicial);
  const [inicio, setInicio] = useState("");
  const [tema, setTema] = useState("");
  const [texto, setTexto] = useState("");
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const domingos = useMemo(() => domingosDoTrimestre(chave), [chave]);
  const calendario = trimestreDoCalendario(chave, tipoClasse);
  const titulos = texto.split("\n").map((l) => l.trim()).filter(Boolean);
  const desde = Math.max(0, domingos.indexOf(inicio));

  useEffect(() => {
    if (!aberto) return;
    setErro(null);
    setTipoClasse(categoriaInicial);
  }, [aberto, categoriaInicial]);

  // Trocar o trimestre volta o primeiro domingo para o início dele.
  useEffect(() => setInicio(domingos[0] ?? ""), [domingos]);

  function preencherPeloCalendario() {
    if (!calendario) return;
    setTexto(calendario.titulos.join("\n"));
    setTema(calendario.tema);
  }

  async function gravar() {
    if (gravando) return;
    if (titulos.length === 0) {
      setErro("Cole os títulos das lições, um por linha.");
      return;
    }
    if (desde + titulos.length > domingos.length) {
      setErro(`Só cabem ${domingos.length - desde} domingos a partir de ${diaBr(domingos[desde])}.`);
      return;
    }
    setGravando(true);
    setErro(null);
    try {
      const problema = await aoGravar({ chave, tipoClasse, inicio: domingos[desde], tema: tema.trim(), titulos });
      if (problema) setErro(problema);
      else {
        setTexto("");
        setTema("");
        aoFechar();
      }
    } finally {
      setGravando(false);
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !gravando && !v && aoFechar()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cadastrar trimestre</DialogTitle>
          <DialogDescription>
            Cole os títulos, um por linha. Cada um vai para um domingo, a partir do primeiro — e o Dashboard passa a
            mostrar a lição certa sozinho.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-[0.76rem] text-brand-200/70">Trimestre</span>
              <select value={chave} onChange={(e) => setChave(e.target.value)} className={cn(campoBase, "[&>option]:bg-brand-900")}>
                {opcoes.map((c) => (
                  <option key={c} value={c}>
                    {rotuloDaChave(c)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[0.76rem] text-brand-200/70">Categoria</span>
              <select value={tipoClasse} onChange={(e) => setTipoClasse(e.target.value)} className={cn(campoBase, "[&>option]:bg-brand-900")}>
                {CATEGORIAS_DE_CLASSE.map((c) => (
                  <option key={c.chave} value={c.chave}>
                    {c.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[0.76rem] text-brand-200/70">Primeiro domingo</span>
              <select value={domingos[desde] ?? ""} onChange={(e) => setInicio(e.target.value)} className={cn(campoBase, "[&>option]:bg-brand-900")}>
                {domingos.map((d) => (
                  <option key={d} value={d}>
                    {diaBr(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {calendario && calendario.titulos.length > 0 && (
            <button
              type="button"
              onClick={preencherPeloCalendario}
              className="flex w-full items-center gap-2 rounded-xl border border-gold-300/35 bg-gold-400/10 px-3 py-2.5 text-left text-[0.8rem] text-gold-100 transition-colors hover:bg-gold-400/15"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-gold-300" />
              <span className="min-w-0 flex-1">
                Preencher pelo calendário CPAD
                <span className="block truncate text-[0.7rem] text-gold-200/70">{calendario.tema}</span>
              </span>
            </button>
          )}

          <label className="block">
            <span className="mb-1.5 block text-[0.76rem] text-brand-200/70">Tema da revista (opcional)</span>
            <input value={tema} onChange={(e) => setTema(e.target.value)} placeholder="Ex.: O Deus da Aliança" className={campoBase} />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[0.76rem] text-brand-200/70">Títulos — um por linha</span>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={12}
                placeholder={"Deuteronômio: O Livro da Aliança\nRecapitulando a Jornada no Deserto\n…"}
                className={cn(campoBase, "h-auto py-2.5 text-[0.8rem] leading-relaxed")}
              />
            </label>
            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-[0.76rem] text-brand-200/70">
                <CalendarRange className="h-3.5 w-3.5" />
                Como vai ficar
              </span>
              <ol className="max-h-[17.5rem] space-y-1 overflow-y-auto rounded-xl border border-white/8 bg-white/[0.02] p-2 text-[0.74rem]">
                {titulos.length === 0 && <li className="p-2 text-brand-200/45">Os domingos aparecem aqui.</li>}
                {titulos.map((t, i) => {
                  const dia = domingos[desde + i];
                  return (
                    <li key={i} className={cn("flex gap-2 rounded-lg px-1.5 py-1", !dia && "bg-flame-500/10 text-flame-400")}>
                      <span className="w-11 shrink-0 tabular-nums text-brand-200/55">{dia ? diaBr(dia) : "—"}</span>
                      <span className="min-w-0 flex-1 text-brand-50">
                        <span className="text-gold-200/70">{String(i + 1).padStart(2, "0")}</span> {semNumero(t) || t}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <p className="text-[0.72rem] text-brand-200/50">
            Domingo que já tem lição desta categoria tem o título atualizado — nada é duplicado nem apagado.
          </p>

          {erro && (
            <p role="alert" className="rounded-lg border border-flame-500/35 bg-flame-500/10 px-3 py-2 text-[0.8rem] text-flame-400">
              {erro}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={aoFechar} disabled={gravando}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => void gravar()} disabled={gravando || titulos.length === 0}>
            {gravando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Gravar {titulos.length > 0 ? `${titulos.length} lições` : "lições"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

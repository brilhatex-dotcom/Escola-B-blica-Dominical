"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, MessageCircle, Send, X } from "lucide-react";
import { useAcesso } from "@/components/acesso/AcessoProvider";
import { Button } from "@/components/ui/button";

interface Contato {
  id: number;
  nome: string;
  online: boolean;
  vistaEm?: string | null;
}

interface Mensagem {
  id: number;
  remetenteId: number;
  texto: string;
  enviadaEm: string;
}

interface DadosChat {
  contatos: Contato[];
  mensagens: Mensagem[];
  temAnteriores: boolean;
}

async function consultar(contato: number | null, signal?: AbortSignal, antes?: number): Promise<DadosChat> {
  const params = new URLSearchParams();
  if (contato !== null) params.set("contato", String(contato));
  if (antes !== undefined) params.set("antes", String(antes));
  const res = await fetch(`/api/chat?${params}`, { cache: "no-store", signal });
  if (!res.ok) throw new Error("Chat indisponível no momento.");
  return res.json();
}

function postar(dados: object, signal?: AbortSignal) {
  return fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados),
    signal,
  });
}

function combinar(atual: Mensagem[], novas: Mensagem[]) {
  const porId = new Map(atual.map((item) => [item.id, item]));
  for (const item of novas) porId.set(item.id, item);
  return [...porId.values()].sort((a, b) => a.id - b.id);
}

export function ChatDock() {
  const { sessao } = useAcesso();
  const id = sessao?.precisaTrocar ? undefined : sessao?.id;
  const [aberto, setAberto] = useState(false);
  const [contatos, setContatos] = useState<Contato[] | null>(null);
  const [disponivel, setDisponivel] = useState(false);

  useEffect(() => {
    if (id === undefined) return;
    const controle = new AbortController();
    let consultando = false;
    async function atualizar() {
      if (document.hidden || consultando || controle.signal.aborted) return;
      consultando = true;
      try {
        const res = await postar({ presenca: true }, controle.signal);
        if (!res.ok) throw new Error();
        const dados = await consultar(null, controle.signal);
        if (controle.signal.aborted) return;
        setContatos(dados.contatos);
        setDisponivel(true);
      } catch {
        if (!controle.signal.aborted) setDisponivel(false);
      } finally {
        consultando = false;
      }
    }
    void atualizar();
    const timer = window.setInterval(atualizar, 20_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      controle.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [id]);

  if (id === undefined) return null;

  const total = disponivel ? contatos?.filter((contato) => contato.online).length : undefined;
  return (
    <>
      <Button aria-expanded={aberto} aria-controls={aberto ? "chat-ebd" : undefined} onClick={() => setAberto(!aberto)}
        className="fixed bottom-4 right-4 z-30 gap-2 rounded-full border border-emerald-400/30 bg-brand-900 text-white shadow-lg hover:bg-brand-800 print:hidden">
        <MessageCircle className="size-4" aria-hidden="true" />
        <span>{total === undefined ? "Conversas" : `${total} online`}</span>
      </Button>
      {aberto && (
        <section id="chat-ebd" aria-labelledby="chat-ebd-titulo"
          className="fixed bottom-17 right-3 z-30 max-h-[calc(100dvh-5rem)] w-[min(26rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-white/15 bg-brand-950 p-4 shadow-2xl print:hidden">
          <header className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 id="chat-ebd-titulo" className="font-semibold">Conversas da EBD</h2>
              <p className="text-xs text-brand-200">{disponivel ? `${total} online · inclui sua conta` : "Conectando ao chat…"}</p>
            </div>
            <Button variant="ghost" size="sm" aria-label="Fechar conversas" onClick={() => setAberto(false)}>
              <X className="size-4" />
            </Button>
          </header>
          <PainelConversas id={id} contatos={contatos ?? []} disponivel={disponivel} />
        </section>
      )}
    </>
  );
}

function statusContato(contato: Contato) {
  if (contato.online) return "Online";
  if (!contato.vistaEm) return "Offline";
  const data = new Date(contato.vistaEm).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
  return `Visto em ${data}`;
}

function PainelConversas({ id, contatos, disponivel }: { id: number; contatos: Contato[]; disponivel: boolean }) {
  const [selecionado, setSelecionado] = useState<Contato | null>(null);
  if (selecionado) {
    const contato = contatos.find((item) => item.id === selecionado.id) ?? selecionado;
    return <Conversa key={contato.id} id={id} contato={contato} voltar={() => setSelecionado(null)} />;
  }

  const outros = contatos.filter((contato) => contato.id !== id);
  const propriaConta = contatos.find((contato) => contato.id === id);
  const ordenados = [...outros].sort((a, b) => Number(b.online) - Number(a.online));
  return (
    <div className="max-h-[45dvh] overflow-y-auto">
      {!disponivel && <p className="mb-3 text-sm text-amber-200" role="status">A conexão com o chat está indisponível.</p>}
      {disponivel && !outros.length && <p className="text-sm text-brand-200">Nenhum outro contato disponível.</p>}
      {propriaConta && (
        <p className="mb-2 flex items-center gap-2 px-2 text-sm text-brand-100">
          <span className={`size-2.5 shrink-0 rounded-full ${disponivel ? "bg-emerald-400" : "bg-slate-500"}`} aria-hidden="true" />
          {propriaConta.nome} (você)
        </p>
      )}
      <ul className="divide-y divide-white/10">
        {ordenados.map((contato) => (
          <li key={contato.id}>
            <button
              type="button"
              onClick={() => setSelecionado(contato)}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-gold-300"
            >
              <span className={`size-2.5 shrink-0 rounded-full ${disponivel && contato.online ? "bg-emerald-400" : "bg-slate-500"}`} aria-hidden="true" />
              <span className="min-w-0 flex-1 break-words text-sm">{contato.nome}</span>
              <span className="text-xs text-brand-200">{disponivel ? statusContato(contato) : "—"}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Conversa({ id, contato, voltar }: { id: number; contato: Contato; voltar: () => void }) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [temAnteriores, setTemAnteriores] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [buscandoAnteriores, setBuscandoAnteriores] = useState(false);
  const [rascunho, setRascunho] = useState("");
  const [mostrarEmojis, setMostrarEmojis] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroConexao, setErroConexao] = useState("");
  const [erroAcao, setErroAcao] = useState("");
  const chave = useRef<string | null>(null);
  const lista = useRef<HTMLDivElement>(null);
  const ultima = mensagens.at(-1)?.id;
  const inicializado = useRef(false);

  useEffect(() => {
    const controle = new AbortController();
    let consultando = false;
    async function atualizar() {
      if (document.hidden || consultando || controle.signal.aborted) return;
      consultando = true;
      try {
        const dados = await consultar(contato.id, controle.signal);
        if (controle.signal.aborted) return;
        setMensagens((atuais) => combinar(atuais, dados.mensagens));
        if (!inicializado.current) {
          setTemAnteriores(dados.temAnteriores);
          inicializado.current = true;
        }
        setErroConexao("");
      } catch {
        if (!controle.signal.aborted) setErroConexao("Sem conexão com a conversa. Tentando novamente.");
      } finally {
        consultando = false;
        if (!controle.signal.aborted) setCarregando(false);
      }
    }
    void atualizar();
    const timer = window.setInterval(atualizar, 4_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      controle.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [contato.id]);

  useEffect(() => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight;
  }, [ultima]);

  async function carregarAnteriores() {
    const primeira = mensagens[0]?.id;
    if (primeira === undefined || buscandoAnteriores) return;
    setBuscandoAnteriores(true);
    setErroAcao("");
    try {
      const dados = await consultar(contato.id, undefined, primeira);
      setMensagens((atuais) => combinar(atuais, dados.mensagens));
      setTemAnteriores(dados.temAnteriores);
    } catch {
      setErroAcao("Não foi possível carregar mensagens antigas.");
    } finally {
      setBuscandoAnteriores(false);
    }
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!rascunho.trim() || enviando) return;
    chave.current ??= crypto.randomUUID();
    setErroAcao("");
    setEnviando(true);
    try {
      const res = await postar({ destinatarioId: contato.id, texto: rascunho, chave: chave.current });
      if (!res.ok) throw new Error();
      const enviada: Mensagem = await res.json();
      setMensagens((atuais) => combinar(atuais, [enviada]));
      setRascunho("");
      chave.current = null;
    } catch {
      setErroAcao("Não foi possível confirmar o envio. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="flex min-w-0 items-center gap-2 border-y border-white/10 py-2">
        <Button variant="ghost" size="sm" aria-label="Voltar aos contatos" onClick={voltar}>
          <ArrowLeft className="size-4" />
        </Button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{contato.nome}</p>
          <p className="text-xs text-brand-200">{statusContato(contato)}</p>
        </div>
      </div>
      <div ref={lista} className="h-[min(38dvh,20rem)] space-y-2 overflow-y-auto py-3" role="region" aria-label="Mensagens">
        {temAnteriores && <Button variant="ghost" size="sm" disabled={buscandoAnteriores} onClick={() => void carregarAnteriores()}>Ver mensagens antigas</Button>}
        {carregando && <p className="text-sm text-brand-200">Carregando conversa…</p>}
        {!carregando && !erroConexao && !mensagens.length && <p className="text-sm text-brand-200">Escreva a primeira mensagem.</p>}
        {mensagens.map((item) => (
          <div key={item.id} className={`w-fit max-w-[85%] rounded-2xl px-3 py-2 ${item.remetenteId === id ? "ml-auto bg-brand-600" : "bg-white/10"}`}>
            <p className="whitespace-pre-wrap break-words text-sm">{item.texto}</p>
            <time dateTime={item.enviadaEm} className="mt-1 block text-right text-[0.68rem] text-brand-100">
              {new Date(item.enviadaEm).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </time>
          </div>
        ))}
      </div>
      {(erroAcao || erroConexao) && <p className="mb-2 text-xs text-amber-200" role="status">{erroAcao || erroConexao}</p>}
      {mostrarEmojis && (
        <div aria-label="Emojis disponíveis" className="mb-2 flex flex-wrap gap-1">
          {["😀", "😂", "😍", "🙏", "👍", "❤️", "🎉", "👏", "😊", "🙌", "😢", "🤔"].map((emoji) => (
            <button key={emoji} type="button" disabled={enviando || rascunho.length + emoji.length > 2000}
              className="rounded px-2 py-1 hover:bg-white/10"
              onClick={() => { setRascunho(rascunho + emoji); chave.current = null; }}>
              {emoji}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={enviar} className="flex items-end gap-2">
        <Button type="button" size="sm" variant="ghost" aria-label="Escolher emojis"
          aria-expanded={mostrarEmojis} onClick={() => setMostrarEmojis(!mostrarEmojis)}>🙂</Button>
        <textarea
          aria-label="Mensagem"
          placeholder="Escreva uma mensagem…"
          value={rascunho}
          disabled={enviando}
          maxLength={2000}
          rows={2}
          onChange={(e) => { setRascunho(e.target.value); chave.current = null; }}
          className="min-w-0 flex-1 resize-none rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm"
        />
        <Button type="submit" size="sm" aria-label="Enviar mensagem" disabled={enviando || !rascunho.trim()}>
          <Send className="size-4" />
        </Button>
      </form>
    </>
  );
}

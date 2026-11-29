import { erro, lerCorpo, lerInt, responder, texto } from "@/lib/api";
import { lerSessao } from "@/lib/auth/sessao";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const mensagem = { id: true, remetenteId: true, destinatarioId: true, texto: true, enviadaEm: true } as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function comConta(operacao: (id: number) => Promise<Response>) {
  const sessao = await lerSessao();
  if (!sessao) return erro("Entre no portal para usar o chat.", 401);
  if (sessao.precisaTrocar) return erro("Defina sua senha própria para usar o chat.", 403);

  try {
    const conta = await prisma.usuario.findFirst({
      where: { id: sessao.id, ativo: true },
      select: { id: true },
    });
    if (!conta) return erro("Esta conta está inativa.", 403);
    return await operacao(conta.id);
  } catch (causa) {
    return erro("O chat está indisponível no momento.", 503, causa);
  }
}

export async function GET(req: Request) {
  return comConta(async (id) => {
    const url = new URL(req.url);
    const contato = lerInt(url, "contato");
    const antes = lerInt(url, "antes");
    if (contato !== null && (contato < 1 || contato > 2_147_483_647)) return erro("Contato inválido.", 400);
    if (antes !== null && (antes < 1 || antes > 2_147_483_647)) return erro("Posição inválida.", 400);
    const filtro = contato && contato !== id
      ? {
          OR: [
            { remetenteId: id, destinatarioId: contato },
            { remetenteId: contato, destinatarioId: id },
          ],
          ...(antes ? { id: { lt: antes } } : {}),
        }
      : null;

    const [contas, mensagens] = await Promise.all([
      contato === null
        ? prisma.usuario.findMany({
            where: { ativo: true },
            select: { id: true, nome: true, presencaChat: { select: { vistaEm: true } } },
            orderBy: [{ nome: "asc" }, { id: "asc" }],
          })
        : Promise.resolve([]),
      filtro
        ? prisma.mensagemChat.findMany({ where: filtro, orderBy: { id: "desc" }, take: 51, select: mensagem })
        : Promise.resolve([]),
    ]);
    const limite = Date.now() - 60_000;
    return responder(async () => ({
      contatos: contas.map((conta) => ({
        id: conta.id,
        nome: conta.nome,
        vistaEm: conta.presencaChat?.vistaEm ?? null,
        online: (conta.presencaChat?.vistaEm.getTime() ?? 0) >= limite,
      })),
      mensagens: mensagens.slice(0, 50).reverse(),
      temAnteriores: mensagens.length > 50,
    }));
  });
}

export async function POST(req: Request) {
  // Mutations accept JSON only. The session cookie uses SameSite=Lax.
  if (req.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return erro("Envie dados em JSON.", 415);
  }

  return comConta(async (id) => {
    const corpo = await lerCorpo(req);
    if (corpo?.presenca === true) {
      const vistaEm = new Date();
      await prisma.presencaChat.upsert({
        where: { usuarioId: id },
        create: { usuarioId: id, vistaEm },
        update: { vistaEm },
      });
      return responder(async () => ({ ok: true }));
    }

    const destinatarioId = corpo?.destinatarioId;
    const chave = corpo?.chave;
    const conteudo = texto(corpo?.texto, 2000);
    if (typeof destinatarioId !== "number" || !Number.isSafeInteger(destinatarioId) ||
        destinatarioId < 1 || destinatarioId > 2_147_483_647 || destinatarioId === id ||
        typeof chave !== "string" || !uuid.test(chave) || !conteudo) {
      return erro("Escolha um contato e escreva uma mensagem de até 2.000 caracteres.", 400);
    }

    const destino = await prisma.usuario.findFirst({
      where: { id: destinatarioId, ativo: true },
      select: { id: true },
    });
    if (!destino) return erro("O contato não está disponível.", 404);

    const enviada = await prisma.mensagemChat.upsert({
      where: { remetenteId_chave: { remetenteId: id, chave } },
      create: { remetenteId: id, destinatarioId, chave, texto: conteudo },
      update: {},
      select: mensagem,
    });
    if (enviada.destinatarioId !== destinatarioId || enviada.texto !== conteudo) {
      return erro("Envie a mensagem novamente.", 409);
    }
    return responder(async () => enviada);
  });
}

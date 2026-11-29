import { prisma } from "@/lib/prisma";
import { dataCivil, erro, lerCorpo, lerInt, responder } from "@/lib/api";
import { exigirEscrita, exigirLeitura, recorteDaSessao } from "@/lib/auth/guarda";

export const dynamic = "force-dynamic";

function lerData(valor: unknown) {
  const dia = dataCivil(valor);
  return dia?.toISOString().slice(0, 10) === valor ? dia : null;
}

async function chamada(congId: number, data: Date) {
  const existente = await prisma.chamadaDirigente.findUnique({
    where: { congId_data: { congId, data } },
    select: { pessoaId: true, nome: true, situacao: true },
  });
  if (existente) return existente;

  const vinculo = await prisma.pessoaCargo.findFirst({
    where: {
      congId,
      cargo: { nome: "Dirigente" },
      OR: [{ inicio: null }, { inicio: { lte: data } }],
      AND: [{ OR: [{ ativo: true, fim: null }, { fim: { gt: data } }] }],
    },
    orderBy: [{ inicio: { sort: "desc", nulls: "last" } }, { id: "desc" }],
    select: { pessoa: { select: { id: true, nome: true, tratamento: true } } },
  });
  if (!vinculo) return null;
  const { id, nome, tratamento } = vinculo.pessoa;
  return { pessoaId: id, nome: [tratamento, nome].filter(Boolean).join(" "), situacao: null };
}

function podeAcessar(sessao: Parameters<typeof recorteDaSessao>[0], congId: number) {
  const recorte = recorteDaSessao(sessao);
  return sessao && (!recorte || recorte.in.includes(congId));
}

export async function GET(req: Request) {
  const { sessao, recusa } = await exigirLeitura("chamada");
  if (recusa) return recusa;
  const url = new URL(req.url);
  const congId = lerInt(url, "cong");
  const data = lerData(url.searchParams.get("data"));
  if (!congId || congId < 1 || congId > 2147483647 || !data) return erro("Informe a congregação e a data.", 400);
  if (!podeAcessar(sessao, congId)) return erro("Acesso à chamada do dirigente não permitido.", 403);
  return responder(async () => ({ dirigente: await chamada(congId, data) }));
}

export async function POST(req: Request) {
  const { sessao, recusa } = await exigirEscrita("chamada");
  if (recusa) return recusa;
  const corpo = await lerCorpo(req);
  const congId = corpo?.congId;
  const pessoaId = corpo?.pessoaId;
  const data = lerData(corpo?.data);
  const situacao = corpo?.situacao;
  if (typeof congId !== "number" || !Number.isInteger(congId) || congId < 1 || congId > 2147483647 ||
      typeof pessoaId !== "number" || !Number.isInteger(pessoaId) || !data ||
      (situacao !== "presente" && situacao !== "falta" && situacao !== "justificada")) {
    return erro("Confira a congregação, a data e a situação.", 400);
  }
  if (!podeAcessar(sessao, congId)) return erro("Acesso à chamada do dirigente não permitido.", 403);
  try {
    const dirigente = await chamada(congId, data);
    if (!dirigente || dirigente.pessoaId !== pessoaId) {
      return erro("O dirigente mudou. Reabra a chamada para atualizar.", 409);
    }
    const gravadas = await prisma.$executeRaw`
      INSERT INTO "ChamadaDirigente" ("congId", "data", "pessoaId", "nome", "situacao")
      VALUES (${congId}::integer, ${data}::date, ${pessoaId}::integer, ${dirigente.nome}, ${situacao})
      ON CONFLICT ("congId", "data") DO UPDATE SET "situacao" = EXCLUDED."situacao"
      WHERE "ChamadaDirigente"."pessoaId" = EXCLUDED."pessoaId"
    `;
    if (!gravadas) return erro("O registro mudou. Reabra a chamada para atualizar.", 409);
    return responder(async () => ({ dirigente: { ...dirigente, situacao } }));
  } catch (causa) {
    return erro("Não foi possível salvar a chamada do dirigente.", 500, causa);
  }
}

import { prisma } from "@/lib/prisma";
import { erro, lerCorpo, responder, texto } from "@/lib/api";
import { escopoDeEscrita } from "@/lib/auth/escopo";
import { criarComIdHerdado } from "@/lib/api/legado";
import { CATEGORIAS } from "@/lib/ebd/categorias";
import { domingosDoTrimestre } from "@/lib/ebd/calendarioCpad";

/**
 * Cadastra o TRIMESTRE INTEIRO de uma categoria de uma vez.
 *
 *   POST { chave: "1T-2027", tipoClasse: "adultos", titulos: [...13], inicio?: "2027-01-03", tema? }
 *
 * ============================================================================
 * UM TÍTULO POR DOMINGO, A PARTIR DO PRIMEIRO
 *
 * O título 1 vai para o domingo `inicio` (padrão: o primeiro domingo do
 * trimestre), o 2 para o domingo seguinte, e assim por diante. Digitar treze
 * datas à mão é o caminho mais curto para uma lição cair no domingo errado.
 *
 * REGRAVAR NÃO DUPLICA: se a categoria já tem lição naquele domingo, o título
 * é atualizado em vez de criar outra. E nada é apagado — uma lição que alguma
 * classe já registrou como dada (`Freq_Licao`) continua lá, com o mesmo id.
 * ============================================================================
 */
export const dynamic = "force-dynamic";

const MAX_TITULOS = 14;

/** "Lição 05: …" — o formato que a casa inteira usa (ver `separarTitulo`). */
function comNumero(n: number, bruto: string): string {
  const limpo = bruto
    .trim()
    // Tira numeração que veio colada do sumário: "1.", "01 -", "Lição 1 —"…
    .replace(/^(?:li[çc][ãa]o\s*)?0*\d+\s*[.:\-–—)]\s*/i, "")
    .trim();
  return `Lição ${String(n).padStart(2, "0")}: ${limpo}`;
}

export async function POST(req: Request) {
  const { recusa } = await escopoDeEscrita("licoes");
  if (recusa) return recusa;

  const corpo = await lerCorpo(req);
  if (!corpo) return erro("Corpo da requisição inválido.", 400);

  const chave = texto(corpo.chave, 10) ?? "";
  const m = /^([1-4])T-(\d{4})$/.exec(chave);
  if (!m) return erro("Escolha o trimestre (ex.: 1T-2027).", 400);

  const tipoClasse = texto(corpo.tipoClasse, 40);
  if (!tipoClasse || !CATEGORIAS.includes(tipoClasse)) return erro("Escolha a categoria de classe.", 400);

  const titulos = Array.isArray(corpo.titulos)
    ? corpo.titulos.map((t) => (typeof t === "string" ? t.trim().slice(0, 280) : "")).filter(Boolean)
    : [];
  if (titulos.length === 0) return erro("Informe os títulos das lições, um por linha.", 400);
  if (titulos.length > MAX_TITULOS) return erro(`No máximo ${MAX_TITULOS} lições por trimestre.`, 400);

  const domingos = domingosDoTrimestre(chave);
  const inicio = typeof corpo.inicio === "string" && corpo.inicio ? corpo.inicio : domingos[0];
  const desde = domingos.indexOf(inicio);
  if (desde < 0) return erro("O primeiro domingo precisa ser um domingo dentro do trimestre.", 400);
  if (desde + titulos.length > domingos.length) {
    return erro(`A partir de ${inicio.split("-").reverse().join("/")} só cabem ${domingos.length - desde} domingos neste trimestre.`, 400);
  }

  const trim = `${m[1]}T`;
  const ano = Number(m[2]);
  const tema = texto(corpo.tema, 300);

  return responder(async () => {
    let criadas = 0;
    let atualizadas = 0;

    for (let i = 0; i < titulos.length; i++) {
      const dia = domingos[desde + i];
      const data = new Date(`${dia}T00:00:00Z`);
      const titulo = comNumero(i + 1, titulos[i]);
      const existente = await prisma.licao.findFirst({
        where: { tipoClasse, data, escopo: "categoria" },
        select: { id: true },
        orderBy: { id: "asc" },
      });
      if (existente) {
        await prisma.licao.update({ where: { id: existente.id }, data: { titulo, trim, ano } });
        atualizadas++;
      } else {
        await criarComIdHerdado(
          (tx) => tx.licao,
          (tx, id) =>
            tx.licao.create({
              data: { id, ano, data, escopo: "categoria", tipoClasse, titulo, trim, classeId: null, congId: null },
              select: { id: true },
            }),
        );
        criadas++;
      }
    }

    // O tema aparece no card do Dashboard. Gravar o tema nunca derruba o
    // cadastro das lições, que é o que importa.
    let temaGravado = false;
    if (tema) {
      try {
        await prisma.trimestreRevista.upsert({
          where: { trimestre: chave },
          update: { tema },
          create: { trimestre: chave, tema },
        });
        temaGravado = true;
      } catch {
        temaGravado = false;
      }
    }

    return { ok: true, criadas, atualizadas, temaGravado };
  });
}

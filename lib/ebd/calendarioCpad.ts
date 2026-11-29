/**
 * O calendário das Lições Bíblicas de ADULTOS da CPAD — embutido no sistema.
 *
 * ============================================================================
 * POR QUE ISTO EXISTE
 *
 * O card "Resumo do Domingo" mostra a lição da semana a partir da tabela
 * `Licoes`. Quando ninguém cadastrava o trimestre novo, ele ficava parado na
 * última lição que encontrava — em novembro ainda mostrava a Lição 13 do 3º
 * trimestre. A lição de Adultos é a mesma em todo o Brasil e a CPAD publica o
 * sumário meses antes, então o sistema já pode saber sozinho qual é a lição de
 * cada domingo.
 *
 * Como funciona:
 *   · As lições começam no PRIMEIRO DOMINGO do trimestre e seguem uma por
 *     domingo, 1 a 13 (o 14º domingo, quando o trimestre tem, fica sem lição
 *     nova — é revisão ou culto especial em cada igreja).
 *   · O que está cadastrado em `Licoes` sempre vence: se a secretaria
 *     cadastrar (ou corrigir) uma lição, é ela que aparece. Este calendário só
 *     cobre o domingo que ficou sem cadastro.
 *   · A tela "Cadastrar trimestre" (Lições) usa esta lista para preencher os
 *     13 títulos com um toque, gravando-os no banco.
 *
 * PARA UM TRIMESTRE NOVO: basta acrescentar um bloco abaixo com o tema e os
 * 13 títulos do sumário oficial (escoladominical.com.br / cpad.com.br).
 * Sem o bloco, o card avisa "lições do trimestre não cadastradas" e oferece
 * o cadastro — nunca volta a mostrar lição velha.
 * ============================================================================
 */

export interface TrimestreCpad {
  /** "4T-2026" — a mesma chave de `TrimestreRevista` e dos pedidos. */
  chave: string;
  tema: string;
  comentarista?: string;
  /** Os títulos em ordem (Lição 1 primeiro). Vazio quando só o tema é conhecido. */
  titulos: string[];
}

export const CALENDARIO_ADULTOS: TrimestreCpad[] = [
  {
    chave: "2T-2026",
    tema: "Homens dos quais o mundo não era digno — O legado de Abraão, Isaque e Jacó",
    comentarista: "Elinaldo Renovato",
    titulos: [],
  },
  {
    chave: "3T-2026",
    tema: "A Igreja dos Gentios — Da chamada missionária à consolidação do Evangelho entre os povos",
    comentarista: "Wagner Gaby",
    titulos: [],
  },
  {
    chave: "4T-2026",
    tema: "O Deus da Aliança — Advertências, promessas e bênçãos no livro de Deuteronômio",
    comentarista: "Osiel Gomes",
    titulos: [
      "Deuteronômio: O Livro da Aliança",
      "Recapitulando a Jornada no Deserto",
      "A Fidelidade de Deus diante da Infidelidade de Israel",
      "O Chamado à Obediência",
      "O Grande Mandamento",
      "A Aliança e as Bênçãos da Obediência",
      "Maldições e Bênçãos da Aliança",
      "Escolhendo a Vida ou a Morte",
      "A Sucessão de Moisés",
      "O Cântico de Moisés: Advertência e Esperança",
      "A Bênção Final de Moisés",
      "A Morte de Moisés e a Continuidade da Promessa",
      "O Cumprimento de Deuteronômio em Cristo",
    ],
  },
  {
    chave: "1T-2027",
    tema: "Tornai para Mim e Eu Tornarei para Vós — Arrependimento, restauração e o Reino de Cristo no livro de Zacarias",
    comentarista: "Esequias Soares",
    titulos: [
      "O Chamado ao Arrependimento e à Esperança",
      "Deus Está Presente entre o seu Povo",
      "O Poder de Deus contra os Inimigos",
      "Jerusalém e o Homem com o Cordel de Medir",
      "O Simbolismo da Purificação do Sumo Sacerdote Josué",
      "O Simbolismo do Castiçal de Ouro e das Duas Oliveiras",
      "O Juízo de Deus e o Pecado no Meio do Povo",
      "O Juízo de Deus sobre as Nações Inimigas de Israel",
      "O Rei-Sacerdote e a Era Messiânica",
      "Religião sem Justiça não Agrada a Deus",
      "O Deus que Restaura e Consola",
      "O Messias de Israel em Zacarias",
      "O Futuro Glorioso de Israel e a Aparição do Messias",
    ],
  },
];

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** "4T-2026" de uma data civil "YYYY-MM-DD". */
export function chaveDoTrimestre(diaIso: string): string {
  const [ano, mes] = diaIso.split("-").map(Number);
  return `${Math.floor((mes - 1) / 3) + 1}T-${ano}`;
}

export function rotuloDaChave(chave: string): string {
  const m = /^([1-4])T-(\d{4})$/.exec(chave);
  return m ? `${m[1]}º trimestre de ${m[2]}` : chave;
}

/** Os domingos de um trimestre, em ordem, como "YYYY-MM-DD". */
export function domingosDoTrimestre(chave: string): string[] {
  const m = /^([1-4])T-(\d{4})$/.exec(chave);
  if (!m) return [];
  const q = Number(m[1]);
  const ano = Number(m[2]);
  const d = new Date(Date.UTC(ano, (q - 1) * 3, 1));
  const fim = new Date(Date.UTC(ano, q * 3, 1));
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  const dias: string[] = [];
  for (; d < fim; d.setUTCDate(d.getUTCDate() + 7)) dias.push(iso(d));
  return dias;
}

/** O domingo desta semana: hoje, se for domingo; senão, o próximo. */
export function proximoDomingo(hojeIso: string): string {
  const d = new Date(`${hojeIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return iso(d);
}

export function trimestreDoCalendario(chave: string): TrimestreCpad | undefined {
  return CALENDARIO_ADULTOS.find((t) => t.chave === chave);
}

export interface LicaoDoCalendario {
  numero: number;
  titulo: string;
  domingo: string;
  total: number;
  chave: string;
  tema: string;
  proxima: { numero: number; titulo: string; domingo: string } | null;
}

/** A lição de Adultos de um domingo, pelo calendário embutido — ou `null`. */
export function licaoDoCalendario(domingoIso: string): LicaoDoCalendario | null {
  const chave = chaveDoTrimestre(domingoIso);
  const tri = trimestreDoCalendario(chave);
  if (!tri || tri.titulos.length === 0) return null;
  const domingos = domingosDoTrimestre(chave);
  const i = domingos.indexOf(domingoIso);
  if (i < 0 || i >= tri.titulos.length) return null;

  let proxima: LicaoDoCalendario["proxima"] = null;
  if (i + 1 < tri.titulos.length) {
    proxima = { numero: i + 2, titulo: tri.titulos[i + 1], domingo: domingos[i + 1] };
  } else {
    // Última do trimestre: a próxima é a Lição 1 do seguinte, se já for conhecida.
    const seguinteDia = new Date(`${domingos[domingos.length - 1]}T00:00:00Z`);
    seguinteDia.setUTCDate(seguinteDia.getUTCDate() + 7);
    const seguinte = trimestreDoCalendario(chaveDoTrimestre(iso(seguinteDia)));
    const primeiro = seguinte ? domingosDoTrimestre(seguinte.chave)[0] : undefined;
    if (seguinte && seguinte.titulos.length > 0 && primeiro) {
      proxima = { numero: 1, titulo: seguinte.titulos[0], domingo: primeiro };
    }
  }

  return { numero: i + 1, titulo: tri.titulos[i], domingo: domingoIso, total: tri.titulos.length, chave, tema: tri.tema, proxima };
}

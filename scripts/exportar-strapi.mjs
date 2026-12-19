#!/usr/bin/env node
/**
 * Exporta o conteúdo publicado do Strapi (equipe, capa, eventos e loja) para a
 * pasta que `dotnet BjjVision.Api.dll importar-site <pasta>` lê no graduado.
 *
 * Node puro, sem dependência. O formato da pasta é o da seção "Carga" do
 * contrato do módulo Site (`site.json` + `arquivos/`).
 */

import { mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const AJUDA = `Uso: node scripts/exportar-strapi.mjs [--forcar] <pasta>

Lê o conteúdo publicado do Strapi (equipe, capa, eventos e loja), baixa os
arquivos de /uploads e grava, em <pasta>:

  site.json    o formato da seção "Carga" do contrato do módulo Site
  arquivos/    as imagens, referidas pelo site.json como "arquivos/<nome>"

O ponto focal (em %, como o Strapi guarda) de toda imagem que tem um vai no
"focalPoints" de primeiro nível do site.json, por caminho "arquivos/<nome>".

Variáveis de ambiente (obrigatórias):

  STRAPI_URL    endereço do Strapi, sem o /api (ex.: https://files.jiujitsuunicamp.com.br)
  STRAPI_TOKEN  API token do Strapi com permissão de leitura (admin > Settings > API Tokens)

Opções:

  --forcar      aceita uma <pasta> que já tem conteúdo e apaga o site.json e o
                arquivos/ dela antes de gravar (outros arquivos ficam)
  --help        mostra esta ajuda

O script só lê o Strapi (GET) e só escreve dentro de <pasta>. Se algo falhar, o
site.json não é gravado. Depois, no graduado:

  dotnet BjjVision.Api.dll importar-site <pasta>
`;

const TAMANHO_DA_PAGINA = 100; // o Strapi corta em 100 por página (config/api.ts)
const DOWNLOADS_EM_PARALELO = 4;
const TENTATIVAS = 3;

const FAIXAS = {
  PRETA: "Preta",
  MARROM: "Marrom",
  ROXA: "Roxa",
  AZUL: "Azul",
  BRANCA: "Branca",
};

const avisos = [];
const avisar = (mensagem) => {
  avisos.push(mensagem);
  console.error(`aviso: ${mensagem}`);
};

const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** GET com retry em erro de rede e em 5xx. 4xx não se repete. */
async function buscar(url, opcoes = {}) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const resposta = await fetch(url, opcoes);
      if (resposta.status >= 500) {
        ultimoErro = new Error(`HTTP ${resposta.status} em ${url}`);
      } else {
        return resposta;
      }
    } catch (erro) {
      ultimoErro = new Error(`falha de rede em ${url}: ${erro.message}`);
    }
    if (tentativa < TENTATIVAS) await dormir(300 * tentativa);
  }
  throw ultimoErro;
}

class Strapi {
  constructor(base, token) {
    this.base = base.replace(/\/+$/, "");
    this.token = token;
  }

  async get(rota, params, { aceita404 = false } = {}) {
    const consulta = new URLSearchParams(params).toString();
    const url = `${this.base}${rota}?${consulta}`;
    const resposta = await buscar(url, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${this.token}`,
      },
    });
    if (resposta.status === 404 && aceita404) return null;
    if (resposta.status === 401 || resposta.status === 403) {
      throw new Error(
        `o Strapi recusou ${rota} (HTTP ${resposta.status}): confira o STRAPI_TOKEN e as permissões de leitura dele`
      );
    }
    if (!resposta.ok) {
      throw new Error(`o Strapi respondeu HTTP ${resposta.status} em ${rota}`);
    }
    return resposta.json();
  }

  /** Percorre todas as páginas de uma coleção (só o publicado). */
  async lista(rota, params) {
    const itens = [];
    for (let pagina = 1; ; pagina++) {
      const corpo = await this.get(rota, {
        ...params,
        status: "published",
        "pagination[page]": String(pagina),
        "pagination[pageSize]": String(TAMANHO_DA_PAGINA),
      });
      const dados = Array.isArray(corpo?.data) ? corpo.data : [];
      itens.push(...dados);
      const paginacao = corpo?.meta?.pagination;
      const acabou = paginacao
        ? pagina >= paginacao.pageCount
        : dados.length < TAMANHO_DA_PAGINA;
      if (acabou || dados.length === 0) return itens;
    }
  }

  /** Lê um single type; 404 (nunca criado ou sem versão publicada) vira `null`. */
  async unico(rota, params) {
    const corpo = await this.get(
      rota,
      { ...params, status: "published" },
      { aceita404: true }
    );
    return corpo?.data ?? null;
  }

  /** URL absoluta de um arquivo (o `url` do Strapi é relativo no provider local). */
  urlDoArquivo(url) {
    return new URL(url, `${this.base}/`).toString();
  }
}

/** Junta as imagens citadas, dá nome a cada uma e depois baixa tudo. */
class Arquivos {
  constructor(strapi) {
    this.strapi = strapi;
    this.porUrl = new Map(); // url absoluta -> { relativo, absoluto }
    this.nomes = new Set();
    this.pontosFocais = new Map(); // relativo -> { x, y }
    this.conflitos = new Set(); // arquivos já avisados de ponto focal divergente
  }

  /** Devolve "arquivos/<nome>" para um arquivo de mídia do Strapi, ou null sem imagem. */
  registrar(midia) {
    if (!midia || typeof midia.url !== "string" || midia.url === "")
      return null;
    const absoluto = this.strapi.urlDoArquivo(midia.url);

    let item = this.porUrl.get(absoluto);
    if (!item) {
      item = { relativo: `arquivos/${this.nomeLivre(absoluto)}`, absoluto };
      this.porUrl.set(absoluto, item);
    }

    const ponto = pontoFocal(midia.focalPoint);
    if (ponto) {
      const primeiro = this.pontosFocais.get(item.relativo);
      if (!primeiro) {
        this.pontosFocais.set(item.relativo, ponto);
      } else if (
        (primeiro.x !== ponto.x || primeiro.y !== ponto.y) &&
        !this.conflitos.has(item.relativo)
      ) {
        this.conflitos.add(item.relativo);
        avisar(
          `${item.relativo} aparece com pontos focais diferentes no Strapi: vale o primeiro (${primeiro.x}, ${primeiro.y}) e o outro (${ponto.x}, ${ponto.y}) é ignorado`
        );
      }
    }
    return item.relativo;
  }

  nomeLivre(absoluto) {
    const bruto = decodeURIComponent(
      path.posix.basename(new URL(absoluto).pathname)
    );
    const base = bruto.replace(/[^A-Za-z0-9._-]/g, "_") || "arquivo";
    let nome = base;
    for (let n = 2; this.nomes.has(nome); n++) nome = `${n}-${base}`;
    this.nomes.add(nome);
    return nome;
  }

  async baixarTudo(pasta) {
    const fila = [...this.porUrl.values()];
    const trabalhador = async () => {
      for (let item = fila.shift(); item; item = fila.shift()) {
        // /uploads é público: o token não vai junto (o arquivo pode estar em outro host)
        const resposta = await buscar(item.absoluto);
        if (!resposta.ok) {
          throw new Error(
            `não baixei ${item.absoluto} (HTTP ${resposta.status})`
          );
        }
        const bytes = Buffer.from(await resposta.arrayBuffer());
        await writeFile(path.join(pasta, item.relativo), bytes);
      }
    };
    await Promise.all(
      Array.from({ length: DOWNLOADS_EM_PARALELO }, trabalhador)
    );
  }
}

/** `{x, y}` em % (0 a 100), como o Strapi guarda; qualquer outra coisa vira null. */
function pontoFocal(valor) {
  if (!valor) return null;
  const { x, y } = valor;
  if (![x, y].every((n) => typeof n === "number" && Number.isFinite(n))) {
    return null;
  }
  return { x, y };
}

function texto(valor) {
  return typeof valor === "string" ? valor : "";
}

function faixa(valor, quem) {
  if (valor == null || valor === "") {
    avisar(`instrutor "${quem}" sem faixa no Strapi: exportado como Branca`);
    return "Branca";
  }
  const convertida = FAIXAS[String(valor).toUpperCase()];
  if (!convertida) {
    throw new Error(`instrutor "${quem}" com faixa desconhecida: ${valor}`);
  }
  return convertida;
}

function ano(valor, quem) {
  if (valor == null || valor === "") return null;
  const limpo = String(valor).trim();
  if (/^\d+$/.test(limpo)) return Number(limpo);
  avisar(
    `"${quem}" com ano que não é número ("${valor}"): exportado como null`
  );
  return null;
}

function preco(valor, quem) {
  if (valor == null || valor === "") return null;
  const numero = Number(valor);
  if (Number.isFinite(numero)) return numero;
  avisar(
    `produto "${quem}" com preço que não é número ("${valor}"): exportado como null`
  );
  return null;
}

function tamanhos(valor) {
  const lista = Array.isArray(valor)
    ? valor
    : typeof valor === "string"
      ? valor.split(",")
      : [];
  return lista.map((t) => String(t).trim()).filter((t) => t !== "");
}

const sobMidias = (lista, arquivos) =>
  (Array.isArray(lista) ? lista : [])
    .map((midia) => arquivos.registrar(midia))
    .filter((relativo) => relativo !== null);

export async function exportar({ strapiUrl, token, pasta }) {
  const strapi = new Strapi(strapiUrl, token);
  const arquivos = new Arquivos(strapi);

  console.log("Lendo o Strapi...");
  const [instrutores, hero, config, eventos, categorias, produtos] =
    await Promise.all([
      strapi.lista("/api/instrutores", { populate: "photo" }),
      strapi.unico("/api/hero-carousel", {
        "populate[imagesDesktop]": "true",
        "populate[imagesMobile]": "true",
      }),
      strapi.unico("/api/site-config", { populate: "logo" }),
      strapi.lista("/api/eventos", {
        "populate[cover]": "true",
        "populate[gallery]": "true",
        "sort[0]": "date:desc",
      }),
      strapi.lista("/api/categoria-produtos", {
        "sort[0]": "order:asc",
        "sort[1]": "createdAt:asc",
      }),
      strapi.lista("/api/produtos", {
        "populate[cover]": "true",
        "populate[gallery]": "true",
        "populate[categoria]": "true",
        "sort[0]": "order:asc",
        "sort[1]": "createdAt:asc",
      }),
    ]);

  const equipe = instrutores.map((i) => ({
    name: texto(i.title),
    belt: faixa(i.belt, i.title),
    course: texto(i.course),
    year: ano(i.year, i.title),
    photo: arquivos.registrar(i.photo),
  }));

  const capa = {
    logo: arquivos.registrar(config?.logo),
    desktop: sobMidias(hero?.imagesDesktop, arquivos),
    mobile: sobMidias(hero?.imagesMobile, arquivos),
  };

  const listaDeEventos = eventos.map((e) => {
    if (!e.date) avisar(`evento "${e.slug}" sem data: exportado com date null`);
    return {
      slug: texto(e.slug),
      title: texto(e.title),
      date: e.date || null,
      location: texto(e.location),
      category: texto(e.category),
      description: texto(e.description),
      cover: arquivos.registrar(e.cover),
      gallery: sobMidias(e.gallery, arquivos),
    };
  });

  const listaDeCategorias = categorias.map((c) => ({
    slug: texto(c.slug),
    name: texto(c.name),
  }));

  const listaDeProdutos = produtos.map((p) => ({
    slug: texto(p.slug),
    title: texto(p.title),
    description: texto(p.description),
    price: preco(p.price, p.slug),
    sizes: tamanhos(p.sizes),
    formsLink: p.formsLink ? String(p.formsLink) : null,
    categorySlug: p.categoria?.slug ?? null,
    cover: arquivos.registrar(p.cover),
    gallery: sobMidias(p.gallery, arquivos),
  }));

  await mkdir(path.join(pasta, "arquivos"), { recursive: true });
  console.log(`Baixando ${arquivos.porUrl.size} arquivo(s)...`);
  await arquivos.baixarTudo(pasta);

  const site = {
    team: equipe,
    cover: capa,
    focalPoints: Object.fromEntries(arquivos.pontosFocais),
    events: listaDeEventos,
    categories: listaDeCategorias,
    products: listaDeProdutos,
  };
  const destino = path.join(pasta, "site.json");
  await writeFile(`${destino}.parcial`, `${JSON.stringify(site, null, 2)}\n`);
  await rename(`${destino}.parcial`, destino);

  return {
    equipe: equipe.length,
    logo: capa.logo ? 1 : 0,
    desktop: capa.desktop.length,
    mobile: capa.mobile.length,
    eventos: listaDeEventos.length,
    categorias: listaDeCategorias.length,
    produtos: listaDeProdutos.length,
    arquivos: arquivos.porUrl.size,
    avisos: avisos.length,
  };
}

async function prepararPasta(pasta, forcar) {
  let existentes = [];
  try {
    existentes = await readdir(pasta);
  } catch (erro) {
    if (erro.code !== "ENOENT") throw erro;
  }
  if (existentes.length > 0) {
    if (!forcar) {
      throw new Error(
        `a pasta ${pasta} já tem conteúdo; use --forcar para apagar o site.json e o arquivos/ dela`
      );
    }
    await rm(path.join(pasta, "site.json"), { force: true });
    await rm(path.join(pasta, "arquivos"), { recursive: true, force: true });
  }
  await mkdir(path.join(pasta, "arquivos"), { recursive: true });
}

async function principal() {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: "boolean", short: "h" },
      forcar: { type: "boolean" },
    },
    allowPositionals: true,
  });

  if (values.help) {
    process.stdout.write(AJUDA);
    return;
  }

  const strapiUrl = process.env.STRAPI_URL;
  const token = process.env.STRAPI_TOKEN;
  if (positionals.length !== 1 || !strapiUrl || !token) {
    process.stderr.write(
      `${AJUDA}\nfaltou: ${[
        positionals.length !== 1 && "a <pasta> de saída",
        !strapiUrl && "STRAPI_URL",
        !token && "STRAPI_TOKEN",
      ]
        .filter(Boolean)
        .join(", ")}\n`
    );
    process.exitCode = 2;
    return;
  }

  const pasta = path.resolve(positionals[0]);
  await prepararPasta(pasta, values.forcar);
  const resumo = await exportar({ strapiUrl, token, pasta });

  console.log(`Pronto em ${pasta}:`);
  console.log(
    `  equipe ${resumo.equipe} · capa: logo ${resumo.logo}, desktop ${resumo.desktop}, mobile ${resumo.mobile}` +
      ` · eventos ${resumo.eventos} · categorias ${resumo.categorias} · produtos ${resumo.produtos}`
  );
  console.log(
    `  arquivos baixados ${resumo.arquivos} · avisos ${resumo.avisos}`
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  principal().catch((erro) => {
    console.error(`erro: ${erro.message}`);
    process.exitCode = 1;
  });
}

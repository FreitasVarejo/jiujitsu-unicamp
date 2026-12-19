// Prova do exportar-strapi.mjs contra um Strapi 5 falso (dado fictício).
// Rodar na raiz do repo: node --test scripts/exportar-strapi.test.mjs
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
  mkdir,
} from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "exportar-strapi.mjs"
);
const TOKEN = "token-ficticio";
const TOTAL_DE_EVENTOS = 205; // 3 páginas de 100: 100 + 100 + 5

const arquivo = (nome, extra = {}) => ({
  id: Math.floor(Math.random() * 1e6),
  documentId: `doc-${nome}`,
  name: nome,
  url: `/uploads/${nome}`,
  ...extra,
});

// Bytes distintos por arquivo, para provar que o script grava o conteúdo certo.
const conteudo = (nome) => Buffer.from(`conteudo de ${nome}`);

const FOTO_ANA = arquivo("ana_a1.webp", { focalPoint: { x: 30, y: 20 } });
const FOTO_BRUNO = arquivo("bruno_b2.webp");
const LOGO = arquivo("logo_l1.webp", { focalPoint: { x: 50, y: 50 } });
const HERO_1 = arquivo("hero 1_h1.webp", { focalPoint: { x: 70, y: 30 } });
const HERO_2 = arquivo("hero_h2.webp");
const MOBILE_1 = arquivo("mobile_m1.webp");
const CAPA_EVENTO = arquivo("evento_e1.webp", { focalPoint: { x: 10, y: 90 } });
const GALERIA_1 = arquivo("galeria_g1.webp");
const GALERIA_2 = arquivo("galeria_g2.webp", { focalPoint: { x: 15, y: 85 } });
// o mesmo arquivo da galeria_g2, citado num produto com outro ponto focal
const GALERIA_2_NO_PRODUTO = { ...GALERIA_2, focalPoint: { x: 99, y: 1 } };
const PRODUTO_1 = arquivo("produto_p1.webp");

const publicado = { publishedAt: "2026-01-01T00:00:00.000Z" };

const INSTRUTORES = [
  {
    id: 1,
    slug: "ana",
    title: "Ana",
    year: "2018",
    course: "Educação Física",
    belt: "PRETA",
    photo: FOTO_ANA,
    ...publicado,
  },
  {
    id: 2,
    slug: "bruno",
    title: "Bruno",
    year: "2023",
    course: "Engenharia",
    belt: "AZUL",
    photo: FOTO_BRUNO,
    ...publicado,
  },
  // sem foto e sem curso
  {
    id: 3,
    slug: "caio",
    title: "Caio",
    year: null,
    course: null,
    belt: "BRANCA",
    photo: null,
    ...publicado,
  },
];

const EVENTOS = Array.from({ length: TOTAL_DE_EVENTOS }, (_, i) => ({
  id: i + 1,
  slug: `evento-${String(i).padStart(3, "0")}`,
  title: `Evento ${i}`,
  date: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
  location: "GMU",
  category: "Campeonato",
  description: `Descrição ${i}`,
  cover: i === 7 ? null : CAPA_EVENTO, // o evento 7 não tem imagem
  gallery: i === 0 ? [GALERIA_1, GALERIA_2, CAPA_EVENTO] : [],
  ...publicado,
}));

const CATEGORIAS = [
  { id: 1, slug: "camisetas", name: "Camisetas", order: 1, ...publicado },
  { id: 2, slug: "kimonos", name: "Kimonos", order: 2, ...publicado },
];

const PRODUTOS = [
  {
    id: 1,
    slug: "camiseta-a",
    title: "Camiseta A",
    description: "Algodão",
    price: 70,
    sizes: ["P", " M ", "G"],
    formsLink: "https://forms.example/a",
    categoria: CATEGORIAS[0],
    cover: PRODUTO_1,
    gallery: [PRODUTO_1, GALERIA_2_NO_PRODUTO],
    ...publicado,
  },
  // decimal como texto, tamanhos em texto, sem formsLink
  {
    id: 2,
    slug: "camiseta-b",
    title: "Camiseta B",
    description: "",
    price: "59.90",
    sizes: "M, G",
    formsLink: "",
    categoria: CATEGORIAS[0],
    cover: PRODUTO_1,
    gallery: [],
    ...publicado,
  },
  // sem imagem, sem preço e sem categoria
  {
    id: 3,
    slug: "sem-nada",
    title: "Sem nada",
    description: "",
    price: null,
    sizes: null,
    formsLink: null,
    categoria: null,
    cover: null,
    gallery: [],
    ...publicado,
  },
];

// Rascunho: o Strapi só devolve com status=draft; o script não pode pedir.
const RASCUNHO_DE_EVENTO = {
  id: 999,
  slug: "rascunho",
  title: "Rascunho",
  date: "2026-02-02",
  cover: null,
  gallery: [],
  publishedAt: null,
};

/** Um Strapi 5 falso: Bearer nas rotas /api, paginação com teto de 100, /uploads público. */
function criarStrapi() {
  const pedidos = [];
  const baixados = [];

  const colecao =
    (itens, rascunhos = []) =>
    (consulta) => {
      const draft = consulta.get("status") === "draft";
      const todos = draft ? [...itens, ...rascunhos] : itens;
      const pagina = Number(consulta.get("pagination[page]") ?? 1);
      const tamanho = Math.min(
        Number(consulta.get("pagination[pageSize]") ?? 25),
        100
      );
      const fatia = todos.slice((pagina - 1) * tamanho, pagina * tamanho);
      return {
        data: fatia,
        meta: {
          pagination: {
            page: pagina,
            pageSize: tamanho,
            pageCount: Math.ceil(todos.length / tamanho),
            total: todos.length,
          },
        },
      };
    };

  const rotas = {
    "/api/instrutores": colecao(INSTRUTORES),
    "/api/eventos": colecao(EVENTOS, [RASCUNHO_DE_EVENTO]),
    "/api/categoria-produtos": colecao(CATEGORIAS),
    "/api/produtos": colecao(PRODUTOS),
    "/api/hero-carousel": () => ({
      data: {
        id: 1,
        imagesDesktop: [HERO_1, HERO_2],
        imagesMobile: [MOBILE_1],
        ...publicado,
      },
    }),
    "/api/site-config": () => ({ data: { id: 1, logo: LOGO, ...publicado } }),
  };

  const servidor = http.createServer((req, res) => {
    const url = new URL(req.url, "http://strapi.falso");
    if (url.pathname.startsWith("/uploads/")) {
      const nome = decodeURIComponent(url.pathname.slice("/uploads/".length));
      baixados.push(nome);
      res.writeHead(200, { "content-type": "image/webp" });
      return res.end(conteudo(nome));
    }
    pedidos.push(req.url);
    if (req.headers.authorization !== `Bearer ${TOKEN}`) {
      res.writeHead(403, { "content-type": "application/json" });
      return res.end(
        JSON.stringify({ error: { status: 403, name: "ForbiddenError" } })
      );
    }
    const rota = rotas[url.pathname];
    if (!rota) {
      res.writeHead(404, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: { status: 404 } }));
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(rota(url.searchParams)));
  });

  return { servidor, pedidos, baixados };
}

const rodar = (args, env) =>
  new Promise((resolve) => {
    execFile(
      process.execPath,
      [SCRIPT, ...args],
      { env: { PATH: process.env.PATH, ...env } },
      (erro, stdout, stderr) =>
        resolve({ codigo: erro ? erro.code : 0, stdout, stderr })
    );
  });

describe("exportar-strapi", () => {
  let strapi;
  let url;
  let raiz;

  before(async () => {
    strapi = criarStrapi();
    await new Promise((ok) => strapi.servidor.listen(0, "127.0.0.1", ok));
    url = `http://127.0.0.1:${strapi.servidor.address().port}`;
    raiz = await mkdtemp(path.join(tmpdir(), "exportar-strapi-"));
  });

  after(async () => {
    await new Promise((ok) => strapi.servidor.close(ok));
    await rm(raiz, { recursive: true, force: true });
  });

  test("--help lista as variáveis e sai com 0", async () => {
    const { codigo, stdout } = await rodar(["--help"], {});
    assert.equal(codigo, 0);
    assert.match(stdout, /STRAPI_URL/);
    assert.match(stdout, /STRAPI_TOKEN/);
  });

  test("sem as variáveis, sai com 2 e diz o que faltou", async () => {
    const { codigo, stderr } = await rodar([path.join(raiz, "x")], {});
    assert.equal(codigo, 2);
    assert.match(stderr, /faltou: STRAPI_URL, STRAPI_TOKEN/);
  });

  test("token errado: falha com mensagem e não grava o site.json", async () => {
    const pasta = path.join(raiz, "token-errado");
    const { codigo, stderr } = await rodar([pasta], {
      STRAPI_URL: url,
      STRAPI_TOKEN: "outro",
    });
    assert.equal(codigo, 1);
    assert.match(stderr, /recusou .* \(HTTP 403\)/);
    assert.deepEqual(await readdir(pasta), ["arquivos"]);
  });

  describe("export completo", () => {
    let pasta;
    let site;
    let saida;

    before(async () => {
      pasta = path.join(raiz, "saida");
      strapi.pedidos.length = 0; // só os pedidos desta rodada
      strapi.baixados.length = 0;
      saida = await rodar([pasta], {
        STRAPI_URL: `${url}/`,
        STRAPI_TOKEN: TOKEN,
      });
      site = JSON.parse(await readFile(path.join(pasta, "site.json"), "utf8"));
    });

    test("sai com 0", () => {
      assert.equal(saida.codigo, 0, saida.stderr);
    });

    test("pagina até o fim e traz só o publicado", () => {
      assert.equal(site.events.length, TOTAL_DE_EVENTOS);
      assert.ok(!site.events.some((e) => e.slug === "rascunho"));
      const paginas = strapi.pedidos
        .filter((p) => p.startsWith("/api/eventos"))
        .map((p) => new URL(p, url).searchParams);
      assert.deepEqual(
        paginas.map((q) => q.get("pagination[page]")),
        ["1", "2", "3"]
      );
      assert.ok(paginas.every((q) => q.get("pagination[pageSize]") === "100"));
      assert.ok(strapi.pedidos.every((p) => !p.includes("status=draft")));
      assert.ok(strapi.pedidos.every((p) => p.includes("status=published")));
    });

    test("equipe: faixa convertida, ano numérico, instrutor sem foto", () => {
      assert.deepEqual(site.team, [
        {
          name: "Ana",
          belt: "Preta",
          course: "Educação Física",
          year: 2018,
          photo: "arquivos/ana_a1.webp",
        },
        {
          name: "Bruno",
          belt: "Azul",
          course: "Engenharia",
          year: 2023,
          photo: "arquivos/bruno_b2.webp",
        },
        { name: "Caio", belt: "Branca", course: "", year: null, photo: null },
      ]);
    });

    test("capa: logo e imagens na ordem, sem ponto focal dentro dela", () => {
      assert.deepEqual(site.cover, {
        logo: "arquivos/logo_l1.webp",
        desktop: ["arquivos/hero_1_h1.webp", "arquivos/hero_h2.webp"],
        mobile: ["arquivos/mobile_m1.webp"],
      });
    });

    test("focalPoints de primeiro nível: toda imagem com ponto, e só elas", () => {
      assert.deepEqual(site.focalPoints, {
        "arquivos/ana_a1.webp": { x: 30, y: 20 }, // foto de instrutor
        "arquivos/logo_l1.webp": { x: 50, y: 50 }, // logo
        "arquivos/hero_1_h1.webp": { x: 70, y: 30 }, // capa
        "arquivos/evento_e1.webp": { x: 10, y: 90 }, // capa de evento
        "arquivos/galeria_g2.webp": { x: 15, y: 85 }, // galeria: vale o primeiro uso
      });
    });

    test("eventos: item sem imagem, galeria e ordem", () => {
      const [primeiro, , , , , , , semImagem] = site.events;
      assert.equal(primeiro.slug, "evento-000");
      assert.equal(primeiro.cover, "arquivos/evento_e1.webp");
      assert.deepEqual(primeiro.gallery, [
        "arquivos/galeria_g1.webp",
        "arquivos/galeria_g2.webp",
        "arquivos/evento_e1.webp",
      ]);
      assert.equal(primeiro.date, "2026-01-01");
      assert.equal(semImagem.slug, "evento-007");
      assert.equal(semImagem.cover, null);
      assert.deepEqual(semImagem.gallery, []);
    });

    test("loja: categorias, preço numérico, tamanhos em lista, item sem imagem", () => {
      assert.deepEqual(site.categories, [
        { slug: "camisetas", name: "Camisetas" },
        { slug: "kimonos", name: "Kimonos" },
      ]);
      assert.deepEqual(site.products, [
        {
          slug: "camiseta-a",
          title: "Camiseta A",
          description: "Algodão",
          price: 70,
          sizes: ["P", "M", "G"],
          formsLink: "https://forms.example/a",
          categorySlug: "camisetas",
          cover: "arquivos/produto_p1.webp",
          gallery: ["arquivos/produto_p1.webp", "arquivos/galeria_g2.webp"],
        },
        {
          slug: "camiseta-b",
          title: "Camiseta B",
          description: "",
          price: 59.9,
          sizes: ["M", "G"],
          formsLink: null,
          categorySlug: "camisetas",
          cover: "arquivos/produto_p1.webp",
          gallery: [],
        },
        {
          slug: "sem-nada",
          title: "Sem nada",
          description: "",
          price: null,
          sizes: [],
          formsLink: null,
          categorySlug: null,
          cover: null,
          gallery: [],
        },
      ]);
    });

    test("baixa cada arquivo uma vez, com o conteúdo certo, e todo caminho do site.json existe", async () => {
      const citados = new Set(
        [
          ...site.team.map((t) => t.photo),
          site.cover.logo,
          ...site.cover.desktop,
          ...site.cover.mobile,
          ...site.events.flatMap((e) => [e.cover, ...e.gallery]),
          ...site.products.flatMap((p) => [p.cover, ...p.gallery]),
        ].filter(Boolean)
      );
      const gravados = await readdir(path.join(pasta, "arquivos"));
      assert.deepEqual(
        [...citados].sort(),
        gravados.map((n) => `arquivos/${n}`).sort()
      );
      assert.equal(
        new Set(strapi.baixados).size,
        strapi.baixados.length,
        "arquivo baixado mais de uma vez"
      );
      for (const relativo of citados) {
        const bytes = await readFile(path.join(pasta, relativo), "utf8");
        const original = strapi.baixados.find(
          (n) => n.replace(/[^A-Za-z0-9._-]/g, "_") === path.basename(relativo)
        );
        assert.equal(bytes, `conteudo de ${original}`);
      }
    });

    test("não avisa de ponto focal fora da capa e avisa do arquivo com dois pontos", () => {
      assert.doesNotMatch(saida.stderr, /fora da capa/);
      assert.match(
        saida.stderr,
        /arquivos\/galeria_g2\.webp aparece com pontos focais diferentes.*vale o primeiro \(15, 85\) e o outro \(99, 1\)/
      );
    });
  });

  test("pasta com conteúdo: recusa sem --forcar e com --forcar apaga só site.json e arquivos/", async () => {
    const pasta = path.join(raiz, "ja-existe");
    await mkdir(path.join(pasta, "arquivos"), { recursive: true });
    await writeFile(path.join(pasta, "arquivos", "velho.webp"), "velho");
    await writeFile(path.join(pasta, "outro.txt"), "fica");

    const recusa = await rodar([pasta], {
      STRAPI_URL: url,
      STRAPI_TOKEN: TOKEN,
    });
    assert.equal(recusa.codigo, 1);
    assert.match(recusa.stderr, /já tem conteúdo/);

    const forcado = await rodar(["--forcar", pasta], {
      STRAPI_URL: url,
      STRAPI_TOKEN: TOKEN,
    });
    assert.equal(forcado.codigo, 0, forcado.stderr);
    const arquivos = await readdir(path.join(pasta, "arquivos"));
    assert.ok(!arquivos.includes("velho.webp"));
    assert.equal(await readFile(path.join(pasta, "outro.txt"), "utf8"), "fica");
  });
});

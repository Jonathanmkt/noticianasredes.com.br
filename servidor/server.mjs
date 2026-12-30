// Portal Notícia Nas Redes: arquivos da capa, página própria de cada matéria, fotos no tamanho certo,
// prévia do link, mapa do site, RSS e contagem de leitura. Só lê o banco pela chave pública.
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, rename, stat, writeFile, readdir, unlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as pg from './paginas.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const CACHE = process.env.CACHE_DIR ?? join(RAIZ, '.cache');
const { PORT = 8080, SEGREDO_PORTAL = '', SITE = 'https://noticianasredes.com.br', PAINEL = 'https://redacao.noticianasredes.com.br' } = process.env;
const dados = await readFile(join(RAIZ, 'dados.js'), 'utf8');
const [, BANCO, CHAVE] = dados.match(/BANCO = '([^']+)', CHAVE = '([^']+)'/);
const FOTOS = `${BANCO}/storage/v1/object/public/materias/`, VIDEOS = `${BANCO}/storage/v1/object/public/videos/`;
sharp.concurrency(1); sharp.cache(false);

// ---------- Banco ----------
const guardados = new Map(), fixos = new Map();
async function chamar(funcao, corpo = {}) {
  const r = await fetch(`${BANCO}/rest/v1/rpc/${funcao}`, { method: 'POST', signal: AbortSignal.timeout(8000), headers: { apikey: CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  if (!r.ok) throw new Error(`${funcao} ${r.status}`);
  return r.status === 204 ? null : r.json();
}
/** Guarda por alguns segundos; se o banco falhar, serve o último que deu certo. */
async function ler(funcao, corpo = {}, segundos = 20) {
  // A capa e as listas ficam à parte: endereço inventado por robô não as empurra para fora.
  const onde = funcao === 'materia_publica' || funcao === 'portal_busca' || funcao === 'debate_placar' ? guardados : fixos;
  const chave = funcao + JSON.stringify(corpo), g = onde.get(chave);
  if (g && Date.now() < g.ate) return g.valor;
  if (g?.indo) return g.indo;
  const indo = chamar(funcao, corpo).then((valor) => {
    if (onde.size > 3000) for (const k of [...onde.keys()].slice(0, 1000)) onde.delete(k);
    onde.set(chave, { valor, ate: Date.now() + segundos * 1000 });
    return valor;
  }, (erro) => {
    console.error('Banco:', erro.message);
    if (!g || g.valor === undefined) { onde.delete(chave); throw erro; }
    onde.set(chave, { valor: g.valor, ate: Date.now() + 5000 });
    return g.valor;
  });
  onde.set(chave, { ...g, valor: g?.valor, ate: 0, indo });
  return indo;
}
const publicadas = async (n = 1000) => ler('portal_publicadas', { p_limite: n }, 30);

// ---------- Imagens e vídeos ----------
const existe = (c) => stat(c).catch(() => null);
const fazendo = new Map();
/** Faz uma vez e guarda em disco. Dois pedidos juntos esperam o mesmo trabalho. */
async function doDisco(nome, fazer) {
  const caminho = join(CACHE, nome);
  if (await existe(caminho)) return caminho;
  if (!fazendo.has(nome)) fazendo.set(nome, (async () => {
    const provisorio = `${caminho}.${randomUUID()}.tmp`;
    await writeFile(provisorio, await fazer()); await rename(provisorio, caminho); return caminho;
  })().finally(() => fazendo.delete(nome)));
  return fazendo.get(nome);
}
async function baixar(url, limite) {
  const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw Object.assign(new Error(`arquivo ${r.status}`), { status: r.status < 500 ? 404 : 502 });
  if (Number(r.headers.get('content-length')) > limite) throw Object.assign(new Error('arquivo grande'), { status: 404 });
  return Buffer.from(await r.arrayBuffer());
}
const hash = (t) => createHash('sha1').update(t).digest('hex').slice(0, 24);
const LARGURAS = new Set(['480', '960', '1600']);
const foto = (largura, nome) => doDisco(`f-${largura}-${hash(nome)}.webp`, async () => sharp(await baixar(FOTOS + nome, 15e6)).rotate().resize({ width: Number(largura), withoutEnlargement: true }).webp({ quality: 78 }).toBuffer());
const previa = (url) => doDisco(`p-${hash(url)}.jpg`, async () => sharp(await baixar(url, 15e6)).rotate().resize(1200, 630, { fit: 'cover', position: sharp.strategy.attention }).jpeg({ quality: 82, mozjpeg: true }).toBuffer());
const video = (nome) => doDisco(`v-${hash(nome)}-${nome.split('.').pop()}`, () => baixar(VIDEOS + nome, 55e6));

/** O disco não cresce para sempre: passou de 4 GB, saem os usados há mais tempo. */
async function arrumar() {
  const itens = (await Promise.all((await readdir(CACHE)).map(async (n) => ({ n, s: await existe(join(CACHE, n)) })))).filter((x) => x.s?.isFile());
  let total = itens.reduce((t, x) => t + x.s.size, 0);
  for (const x of itens.sort((a, z) => a.s.mtimeMs - z.s.mtimeMs)) { if (total < 4e9) break; await unlink(join(CACHE, x.n)).catch(() => {}); total -= x.s.size; }
}

// ---------- Respostas ----------
const TIPOS = { css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
const ARQUIVOS = new Set(['estilo.css', 'pagina.css', 'capa.js', 'dados.js', 'indicadores.js', 'partilha.js', 'debate.js', 'videos.js', 'icone.png', 'marca-idealis.png', 'marca-nnr.png', 'previa.jpg']);
const ANO = 'public, max-age=31536000, immutable';
function responder(q, r, status, corpo, tipo, extra = {}) {
  r.writeHead(status, { 'Content-Type': tipo, 'Content-Length': Buffer.byteLength(corpo), 'Cache-Control': 'public, max-age=30', ...extra });
  r.end(q.method === 'HEAD' ? undefined : corpo);
}
// Cada versão de estilo e código tem um endereço próprio: página nova nunca pega arquivo velho do navegador.
const versoes = new Map(await Promise.all([...ARQUIVOS].filter((n) => /\.(css|js)$/.test(n)).map(async (n) => [n, hash(await readFile(join(RAIZ, n))).slice(0, 8)])));
const versionar = (h) => h.replace(/(href|src)="\/([\w-]+\.(?:css|js))"/g, (t, a, n) => (versoes.has(n) ? `${a}="/${n}?v=${versoes.get(n)}"` : t));
const html = (q, r, corpo, status = 200, extra) => responder(q, r, status, versionar(corpo), 'text/html; charset=utf-8', extra);
async function arquivo(q, r, caminho, tipo, cache) {
  const s = await existe(caminho);
  if (!s) return naoAchou(q, r);
  const etag = `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`;
  const cab = { 'Content-Type': tipo, 'Cache-Control': cache, ETag: etag, 'Accept-Ranges': 'bytes' };
  if (q.headers['if-none-match'] === etag) { r.writeHead(304, cab); return r.end(); }
  const faixa = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? '');
  let ini = 0, fim = s.size - 1, status = 200;
  if (faixa && (faixa[1] || faixa[2])) {
    if (faixa[1]) { ini = Number(faixa[1]); if (faixa[2]) fim = Math.min(fim, Number(faixa[2])); } else ini = Math.max(0, s.size - Number(faixa[2]));
    if (ini > fim) { r.writeHead(416, { 'Content-Range': `bytes */${s.size}` }); return r.end(); }
    status = 206; cab['Content-Range'] = `bytes ${ini}-${fim}/${s.size}`;
  }
  r.writeHead(status, { ...cab, 'Content-Length': fim - ini + 1 });
  if (q.method === 'HEAD') return r.end();
  // Leitor que desiste no meio fecha também o arquivo.
  pipeline(createReadStream(caminho, { start: ini, end: fim }), r, () => {});
}
const ir = (r, para) => { r.writeHead(301, { Location: para, 'Cache-Control': 'public, max-age=3600' }); r.end(); };
const naoAchou = (q, r) => html(q, r, pg.aviso(SITE, 'Página não encontrada.', 'O endereço mudou ou a matéria saiu do ar.'), 404);

// ---------- Leitura ----------
const ROBO = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|curl|wget|python|node|axios|monitor/i;
const CANAIS = [[/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/whatsapp/, 'WhatsApp'], [/facebook|^fb\./, 'Facebook'], [/instagram/, 'Instagram'], [/^t\.co$|(^|\.)x\.com$|twitter/, 'X'], [/telegram|^t\.me$/, 'Telegram'], [/youtube/, 'YouTube']];
function canal(de, utm) {
  if (/^[a-z0-9_-]{2,20}$/i.test(utm)) return CANAIS.find(([p]) => p.test(utm.toLowerCase()) || p.test(`${utm.toLowerCase()}.com`))?.[1] ?? 'Outros';
  let host = ''; try { host = new URL(de).hostname.toLowerCase(); } catch { return 'Direto'; }
  return host.endsWith(new URL(SITE).hostname) ? 'Navegação no portal' : CANAIS.find(([p]) => p.test(host))?.[1] ?? 'Outros';
}
const vistos = new Map(), porHora = new Map();
async function contar(q, r) {
  // Só a própria página conta leitura, e cada endereço de internet conta no máximo 40 por hora.
  const daCasa = q.headers.origin === SITE;
  let corpo = '';
  for await (const p of q) { corpo += p; if (corpo.length > 1000) break; }
  r.writeHead(204).end();
  if (!SEGREDO_PORTAL || !daCasa || ROBO.test(q.headers['user-agent'] ?? 'bot')) return;
  let d; try { d = JSON.parse(corpo); } catch { return; }
  if (!/^[a-z0-9-]{1,140}$/.test(d?.slug)) return;
  // A mesma pessoa na mesma matéria conta uma vez a cada meia hora; o endereço dela não é guardado, só um resumo na memória.
  const ip = q.headers['cf-connecting-ip'] ?? q.headers['x-forwarded-for'] ?? q.socket.remoteAddress, quem = hash(`${ip}|${d.slug}`), hora = hash(`${ip}|${Math.floor(Date.now() / 36e5)}`);
  if (vistos.size > 50_000) vistos.clear();
  if (porHora.size > 50_000) porHora.clear();
  if ((porHora.get(hora) ?? 0) >= 40) return;
  if (vistos.get(quem) > Date.now() - 18e5) return;
  vistos.set(quem, Date.now()); porHora.set(hora, (porHora.get(hora) ?? 0) + 1);
  await chamar('registrar_leitura', { p_chave: SEGREDO_PORTAL, p_slug: d.slug, p_canal: canal(String(d.de ?? ''), String(d.utm ?? '')) }).catch((e) => console.error('Leitura:', e.message));
}

// ---------- Voto ----------
const votos = new Map(), TETO_DO_DEBATE = 5000; // votos por hora no mesmo debate: segura script que troca de endereço
/** Só robô inequívoco: a lista da leitura também pega navegador de gente (o do Telegram, celular da marca Cubot). */
const ROBO_NO_VOTO = /crawl|spider|slurp|headless|curl|wget|python|facebookexternalhit|\bbot\b|googlebot|bingbot/i;
/** Em IPv6, uma casa inteira tem um bloco /64: vale o bloco, não o aparelho. */
const casaDe = (ip) => { if (!ip.includes(':') || ip.includes('.')) return ip; const [a, b = ''] = ip.split('::'), i = a ? a.split(':') : [], f = b ? b.split(':') : []; return [...i, ...Array(ip.includes('::') ? Math.max(0, 8 - i.length - f.length) : 0).fill('0'), ...f].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '').toLowerCase()).join(':'); };
/** Um voto por navegador (quem lembra é ele) e, de cada endereço de internet, até 12 por dia no mesmo debate: casa e operadora dividem endereço. */
async function votar(q, r, slug) {
  let corpo = '';
  for await (const p of q) if (corpo.length <= 200) corpo += p;
  const nao = (s) => responder(q, r, s, '{}', 'application/json', { 'Cache-Control': 'no-store' });
  let d; try { d = JSON.parse(corpo); } catch { return nao(400); }
  if (typeof d?.a_favor !== 'boolean') return nao(400);
  if (!SEGREDO_PORTAL || q.headers.origin !== SITE || ROBO_NO_VOTO.test(q.headers['user-agent'] ?? 'bot')) return nao(403);
  const ip = String(q.headers['cf-connecting-ip'] ?? q.headers['x-forwarded-for'] ?? q.socket.remoteAddress ?? '');
  const quem = hash(`${casaDe(ip)}|${slug}|${Math.floor(Date.now() / 864e5)}`), todos = `${slug}|${Math.floor(Date.now() / 36e5)}`;
  if ((votos.get(quem) ?? 0) >= 12 || (votos.get(todos) ?? 0) >= TETO_DO_DEBATE) return nao(429);
  const somar = (n) => [quem, todos].forEach((c) => { const v = (votos.get(c) ?? 0) + n; if (v > 0) votos.set(c, v); else votos.delete(c); });
  // Conta antes, para pedidos simultâneos não passarem do limite; debate que não existe ou falha do banco devolve.
  somar(1);
  const placar = await chamar('registrar_voto', { p_chave: SEGREDO_PORTAL, p_slug: slug, p_a_favor: d.a_favor }).catch((erro) => { somar(-1); throw erro; });
  if (!placar) somar(-1);
  else guardados.set('debate_placar' + JSON.stringify({ p_slug: slug }), { valor: placar, ate: Date.now() + 5000 });
  if (votos.size > 100_000) for (const c of [...votos.keys()].slice(0, 20_000)) votos.delete(c);
  return placar ? responder(q, r, 200, JSON.stringify(placar), 'application/json', { 'Cache-Control': 'no-store' }) : nao(404);
}

/** O endereço do arquivo de cada vídeo da capa, para tocar sem sair dela. Sem ele, o clique abre a página do vídeo. */
async function comFilmes(capa) {
  const completar = (itens = []) => Promise.all(itens.map(async (m) => {
    const url = (await ler('materia_publica', { p_slug: m.slug }, 15).catch(() => null))?.video;
    return url?.startsWith(VIDEOS) ? { ...m, filme: `/video/${url.slice(VIDEOS.length)}` } : m;
  }));
  const [video, videos_curtos] = await Promise.all([completar(capa.video), completar(capa.videos_curtos)]);
  return { ...capa, video, videos_curtos };
}

// ---------- Rotas ----------
let modeloDaCapa = await readFile(join(RAIZ, 'index.html'), 'utf8');
async function atender(q, r) {
  const u = new URL(q.url, 'http://x'), partes = u.pathname.split('/').slice(1).map((p) => { try { return decodeURIComponent(p); } catch { return '\0'; } });
  const [a, b] = partes;
  if (q.method === 'POST' && u.pathname === '/l') return contar(q, r);
  if (a === 'voto' && partes.length === 2 && /^[a-z0-9-]{1,140}$/.test(b)) {
    if (q.method === 'POST') return votar(q, r, b);
    if (q.method === 'GET') { const p = await ler('debate_placar', { p_slug: b }, 5); return responder(q, r, p ? 200 : 404, JSON.stringify(p ?? {}), 'application/json', { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }); }
  }
  if (!['GET', 'HEAD'].includes(q.method)) { r.writeHead(405, { Allow: 'GET, HEAD' }); return r.end(); }
  if (u.pathname === '/saude') return responder(q, r, 200, 'ok', 'text/plain', { 'Cache-Control': 'no-store' });
  if (partes.length === 1 && ARQUIVOS.has(a)) return arquivo(q, r, join(RAIZ, a), TIPOS[a.split('.').pop()], 'public, max-age=300');
  if (a === 'img' && partes.length === 2 && /^[a-f0-9]{10}\.(png|jpg)$/.test(b)) return arquivo(q, r, join(RAIZ, 'img', b), TIPOS[b.split('.').pop()], ANO);
  if (a === 'foto' && LARGURAS.has(b)) {
    const nome = partes.slice(2).join('/');
    return /^[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp)$/i.test(nome) ? arquivo(q, r, await foto(b, nome), 'image/webp', ANO) : naoAchou(q, r);
  }
  if (a === 'video') { const nome = partes.slice(1).join('/'); return /^envios\/[\w-]+\.(mp4|webm|mov)$/.test(nome) ? arquivo(q, r, await video(nome), TIPOS[nome.split('.').pop()], ANO) : naoAchou(q, r); }

  if (a === 'materia.html') { const s = u.searchParams.get('m') ?? ''; return /^[a-z0-9-]{1,140}$/.test(s) ? ir(r, `/materia/${s}`) : naoAchou(q, r); }
  if (u.pathname === '/index.html') return ir(r, '/');
  if (a === 'materia' || a === 'previa') {
    const slug = a === 'previa' ? b?.replace(/\.jpg$/, '') : b;
    if (partes.length !== 2 || !/^[a-z0-9-]{1,140}$/.test(slug ?? '')) return naoAchou(q, r);
    const m = await ler('materia_publica', { p_slug: slug }, 15);
    if (!m) return naoAchou(q, r);
    if (a === 'previa') return m.foto?.startsWith(FOTOS) ? arquivo(q, r, await previa(m.foto), 'image/jpeg', 'public, max-age=86400') : arquivo(q, r, join(RAIZ, 'previa.jpg'), 'image/jpeg', 'public, max-age=3600');
    // Vídeo não tem página de notícia: o endereço dele é o do próprio vídeo.
    if (['video', 'video_curto'].includes(m.tipo) && m.video?.startsWith(VIDEOS)) return ir(r, `/v/${slug}`);
    const outras = (await publicadas()).materias.filter((x) => x.slug !== slug);
    const mesmas = outras.filter((x) => x.editoria === m.editoria);
    return html(q, r, pg.materia(SITE, { ...m, slug }, [...mesmas, ...outras.filter((x) => x.editoria !== m.editoria)].slice(0, 4), { fotos: FOTOS, videos: VIDEOS, versao: m.foto ? hash(m.foto).slice(0, 8) : 'n' }));
  }
  const p = await publicadas();
  if (u.pathname === '/') {
    const capa = await comFilmes(await ler('capa_publica'));
    // Na prévia do painel a capa chega por mensagem; o resto da página é igual.
    return html(q, r, pg.capa(modeloDaCapa, capa, p, FOTOS));
  }
  // O link que abre direto o vídeo.
  if (a === 'v' && partes.length === 2 && /^[a-z0-9-]{1,140}$/.test(b)) {
    const m = await ler('materia_publica', { p_slug: b }, 15);
    if (!m) return naoAchou(q, r);
    if (!m.video?.startsWith(VIDEOS)) return ir(r, `/materia/${b}`);
    const capa = await comFilmes(await ler('capa_publica'));
    return html(q, r, pg.capaComVideo(pg.capa(modeloDaCapa, capa, p, FOTOS), SITE, { ...m, slug: b, filme: `/video/${m.video.slice(VIDEOS.length)}` }, m.foto ? hash(m.foto).slice(0, 8) : 'n'));
  }
  // A continuação da lista da capa, pedida conforme a pessoa rola.
  if (u.pathname === '/mais') {
    const apos = (u.searchParams.get('apos') ?? '').slice(0, 200), desde = Math.min(1000, Math.max(0, Math.trunc(Number(u.searchParams.get('n')) || 0)));
    return html(q, r, pg.trecho(pg.seguintes(p, await ler('capa_publica'), apos), FOTOS, desde), 200, { 'X-Robots-Tag': 'noindex' });
  }
  if (u.pathname === '/ultimas') return html(q, r, pg.lista(SITE, '/ultimas', 'Últimas notícias', p.materias.slice(0, 100), p.buscadores, FOTOS));
  if (a === 'editoria' && partes.length === 2) { const e = pg.editoriaDe(b); return e ? html(q, r, pg.lista(SITE, `/editoria/${b}`, pg.EDITORIAS[e], p.materias.filter((m) => m.editoria === e).slice(0, 60), p.buscadores, FOTOS)) : naoAchou(q, r); }
  const termo = (u.searchParams.get('q') ?? '').trim().slice(0, 100);
  if (u.pathname === '/busca') return html(q, r, pg.busca(SITE, termo, termo.length > 1 ? await ler('portal_busca', { p_termos: termo }, 60) : [], FOTOS));
  if (u.pathname === '/robots.txt') return responder(q, r, 200, pg.robots(SITE, p.buscadores), 'text/plain; charset=utf-8');
  if (u.pathname === '/sitemap.xml') return responder(q, r, 200, pg.mapa(SITE, p, p.buscadores ? await ler('portal_mapa', {}, 300) : []), 'application/xml; charset=utf-8');
  if (u.pathname === '/sitemap-noticias.xml') return responder(q, r, 200, pg.mapaDeNoticias(SITE, p), 'application/xml; charset=utf-8');
  if (u.pathname === '/rss.xml') return responder(q, r, 200, pg.rss(SITE, p), 'application/rss+xml; charset=utf-8');
  if (partes.length === 1 && Object.hasOwn(pg.CASA, a)) return html(q, r, pg.casa(SITE, a, p.buscadores, a === 'correcoes' ? await ler('portal_correcoes', {}, 60) : []));
  return naoAchou(q, r);
}

await mkdir(CACHE, { recursive: true });
setInterval(() => arrumar().catch((e) => console.error('Disco:', e.message)), 6 * 36e5).unref();
const servidor = createServer((q, r) => {
  r.setHeader('X-Content-Type-Options', 'nosniff');
  r.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Só o painel mostra o portal dentro de outra página (a prévia da capa).
  r.setHeader('Content-Security-Policy', `frame-ancestors 'self' ${PAINEL}`);
  atender(q, r).catch((erro) => {
    if (erro.status !== 404) console.error(q.url.slice(0, 200), erro.message);
    if (r.headersSent) return r.destroy();
    if (erro.status === 404) return naoAchou(q, r);
    html(q, r, pg.aviso(SITE, 'Não foi possível abrir a página.', 'Atualize em instantes.'), 503, { 'Retry-After': '30', 'Cache-Control': 'no-store' });
  });
});
servidor.requestTimeout = 30_000;
servidor.listen(Number(PORT), () => console.log('Portal na porta', PORT));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { servidor.close(() => process.exit(0)); setTimeout(() => process.exit(0), 8000).unref(); });

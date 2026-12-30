// O HTML das páginas. Todo texto que vem do banco passa por `e`.
import { comInfografico } from './infografico.mjs';
export const EDITORIAS = { POL: 'Política', ECO: 'Economia', BRA: 'Brasil', MUN: 'Mundo', ESP: 'Esportes', TEC: 'Tecnologia', CUL: 'Cultura', SAU: 'Saúde', EDU: 'Educação', SER: 'Serviço' };
const ENDERECOS = { POL: 'politica', ECO: 'economia', BRA: 'brasil', MUN: 'mundo', ESP: 'esportes', TEC: 'tecnologia', CUL: 'cultura', SAU: 'saude', EDU: 'educacao', SER: 'servico' };
export const editoriaDe = (nome) => Object.keys(ENDERECOS).find((s) => ENDERECOS[s] === nome);
const NOME = 'Notícia Nas Redes', EMAIL = 'redacao@noticianasredes.com.br';
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
const data = (d) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const curta = (d) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const noTamanho = (url, largura, fotos) => (url?.startsWith(fotos) ? `/foto/${largura}/${url.slice(fotos.length)}` : /^https:\/\//.test(url ?? '') ? url : null);

const BOTAO_MENU = '<button type="button" class="abre-menu" aria-label="Menu" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="linhas" d="M4 7h16M4 12h16M4 17h16"/><path class="xis" d="M6 6l12 12M18 6L6 18"/></svg></button>';
// No celular o menu abre por cima da pagina, logo abaixo do cabecalho; no computador e a barra azul de sempre.
const ABRE_MENU = `<script>(()=>{const b=document.querySelector('.abre-menu'),n=document.getElementById('menu'),r=document.documentElement;
const muda=a=>{if(a)n.style.setProperty('--topo',b.closest('header').getBoundingClientRect().bottom+'px');r.classList.toggle('menu-aberto',a);b.setAttribute('aria-expanded',a)};
b.onclick=()=>muda(!r.classList.contains('menu-aberto'));
addEventListener('keydown',e=>{if(e.key==='Escape'&&r.classList.contains('menu-aberto')){muda(false);b.focus()}});
addEventListener('pageshow',()=>muda(false));matchMedia('(min-width:961px)').addEventListener('change',()=>muda(false))})()</script>`;
const MENU = `<nav id="menu" aria-label="Editorias"><div class="w">${['POL', 'BRA', 'ECO', 'MUN', 'ESP', 'TEC', 'CUL', 'SAU'].map((s) => `<a href="/editoria/${ENDERECOS[s]}">${EDITORIAS[s]}</a>`).join('')}<a class="fim" href="/busca">Buscar</a></div></nav>${ABRE_MENU}`;
export const CASA = { 'quem-somos': 'Quem somos', autores: 'Autores', contato: 'Contato', correcoes: 'Correções' };
// Links sem destino por enquanto: o CEO vai revisar um a um (30/12/2026). Para religar um, devolva o href="/${u}".
const PE = `<footer class="pe">${[...Object.values(CASA), 'RSS'].map((n) => `<a role="link" aria-disabled="true">${n}</a>`).join('')}<p>${NOME} · Idealis</p></footer>`;

function pagina({ site, caminho, titulo, descricao, imagem = '/previa.jpg', tipo = 'website', indexa = false, extra = '', corpo, faixa = '' }) {
  const url = site + caminho;
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>${e(titulo)}${titulo === NOME ? '' : ` · ${NOME}`}</title>
<meta name="description" content="${e(descricao)}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="${indexa ? 'index,follow,max-image-preview:large' : 'noindex,nofollow'}">
<link rel="canonical" href="${e(url)}">
<link rel="icon" type="image/png" href="/icone.png"><link rel="apple-touch-icon" href="/icone.png">
<link rel="alternate" type="application/rss+xml" title="${NOME}" href="/rss.xml">
<meta property="og:type" content="${tipo}"><meta property="og:site_name" content="${NOME}"><meta property="og:locale" content="pt_BR">
<meta property="og:url" content="${e(url)}"><meta property="og:title" content="${e(titulo)}"><meta property="og:description" content="${e(descricao)}">
<meta property="og:image" content="${e(site + imagem)}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${e(titulo)}">
<meta name="twitter:card" content="summary_large_image">
${extra}<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/estilo.css"><link rel="stylesheet" href="/pagina.css">
</head><body>${faixa}
<header><div class="so">${BOTAO_MENU}<a href="/" aria-label="Página inicial"><img src="/marca-idealis.png" alt="Idealis" width="183" height="30"><img class="nnr" src="/marca-nnr.png" alt="${NOME}" width="56" height="56"></a></div></header>
${MENU}
<main class="so pag">${corpo}</main>
${PE}
</body></html>`;
}

const cartoes = (itens, fotos) => `<ul class="lista">${itens.map((m) => {
  const img = noTamanho(m.foto, 480, fotos);
  return `<li><a href="/materia/${e(m.slug)}"><div><h3>${e(m.titulo)}</h3><small>${e(EDITORIAS[m.editoria] ?? '')} · <time datetime="${e(m.publicado_em)}">${curta(m.publicado_em)}</time></small></div>${img ? `<img src="${e(img)}" alt="" loading="lazy" width="150" height="88">` : ''}</a></li>`;
}).join('')}</ul>`;

/** Os anúncios que se alternam na rolagem: [nome, computador, largura, altura, celular, altura, descrição]. */
const ANUNCIOS = [
  ['votos', '167a5740f8', 1400, 361, '0e0cfc8a73', 400, 'A Idealis Comunicação ajudou a eleger 4 deputados em São Paulo em 2026: 712.456 votos. Conheça.'],
  ['imagem', '89cfebd385', 1200, 358, 'aafe809822', 800, 'O que estão falando de você agora? Escuta de redes, alertas e gestão de crise, 24 horas por dia. Idealis Comunicação.'],
  ['mandato', 'c80f8a7611', 1200, 381, '4265009c3a', 800, 'Mandato bom precisa ser visto. Prestação de contas, vídeos e redes, com a Idealis Comunicação.'],
  ['estudio', '50a6bb699a', 1200, 381, '97a37d830f', 800, 'Estúdio próprio, pronto para a sua ideia. Um espaço da Idealis para diversas finalidades, na Vila Mariana, em São Paulo.'],
  ['servicos', 'b97d8061d7', 1200, 381, 'f4afd68e8e', 1080, 'Da estratégia ao corte final, tudo dentro de casa. Fale com a Idealis Comunicação.'],
];
const anuncio = (vez) => { const [nome, pc, l, a, cel, ac, alt] = ANUNCIOS[vez % ANUNCIOS.length];
  return `<aside class="ad-rola" aria-label="Publicidade"><small>Publicidade</small><a href="https://idealiscomunicacao.com.br/?utm_source=noticianasredes&amp;utm_medium=anuncio&amp;utm_campaign=rolagem-${nome}" target="_blank" rel="sponsored noopener"><picture><source media="(max-width:960px)" width="1080" height="${ac}" srcset="/img/${cel}.jpg"><img src="/img/${pc}.jpg" alt="${e(alt)}" width="${l}" height="${a}" loading="lazy"></picture></a></aside>`; };

/** A lista que segue na capa: o que ainda não apareceu nela, com um anúncio a cada quatro notícias. */
const NA_TELA = ['manchete', 'destaque', 'mais_noticias', 'debate'];
const POR_VEZ = 12;
export function seguintes(p, dados, apos) {
  const usados = new Set(NA_TELA.flatMap((b) => (dados[b] ?? []).map((m) => m.slug)));
  const chave = (m) => `${new Date(m.publicado_em).toISOString()} ${m.slug}`;
  return p.materias.filter((m) => !usados.has(m.slug)).map((m) => [chave(m), m]).filter(([c]) => !apos || c < apos).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, POR_VEZ + 1);
}
export function trecho(itens, fotos, desde = 0) {
  const sobra = itens.length > POR_VEZ, mostra = itens.slice(0, POR_VEZ);
  return mostra.map(([c, m], i) => {
    const img = noTamanho(m.foto, 480, fotos), n = desde + i + 1, url = `/materia/${e(m.slug)}`;
    return `<article data-chave="${e(c)}">${img ? `<a class="quadro" href="${url}" tabindex="-1" aria-hidden="true"><img src="${e(img)}" alt="" loading="lazy" width="250" height="150"></a>` : ''}<div><div class="cat">${e(EDITORIAS[m.editoria] ?? '')}</div><h3><a href="${url}">${e(m.titulo)}</a></h3>${m.linha ? `<p class="resumo">${e(m.linha)}</p>` : ''}<time datetime="${e(m.publicado_em)}">${curta(m.publicado_em)}</time></div></article>${n % 4 === 3 && (sobra || i < mostra.length - 1) ? anuncio((n - 3) / 4) : ''}`;
  }).join('') + (sobra ? '<a class="continua" href="/ultimas">Mostrar mais notícias</a>' : '');
}

/** Blocos separados por linha em branco; primeira linha curta e sem ponto final é intertítulo (a mesma regra do painel). */
const texto = (t) => String(t ?? '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) => {
  const [primeira, ...resto] = b.split('\n');
  return resto.length && primeira.length <= 70 && !/[.!?:;"”]$/.test(primeira) ? `<h2>${e(primeira)}</h2><p>${e(resto.join('\n'))}</p>` : `<p>${e(b)}</p>`;
}).join('');

/** A caixa do voto, igual na capa e na página do debate. */
const PERGUNTA = (texto = '') => `<div class="pergunta"><span class="olho">Sua opinião</span><h3>${e(texto)}</h3><div role="group" aria-label="Seu voto"><button type="button" data-v="f"><svg viewBox="0 0 24 24"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 4-8a2.5 2.5 0 0 1 2.5 2.5V9h5.2a2 2 0 0 1 2 2.4l-1.4 7a2 2 0 0 1-2 1.6H7"/></svg>Sou a favor</button><button type="button" data-v="c"><svg viewBox="0 0 24 24"><path transform="rotate(180 12 12)" d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 4-8a2.5 2.5 0 0 1 2.5 2.5V9h5.2a2 2 0 0 1 2 2.4l-1.4 7a2 2 0 0 1-2 1.6H7"/></svg>Sou contra</button></div><footer><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><p aria-live="polite">Vote para ver o que os leitores acham.</p><small hidden></small></footer></div>`;
/** A página do debate: a pergunta, o que está em discussão e as falas dos dois lados, com o caminho até cada uma. */
function debate(m, fotos) {
  const x = m.extras ?? {}, dia = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d ?? '') ? ` · ${d.split('-').reverse().join('/')}` : '');
  const creditos = [...new Set([...(x.a_favor ?? []), ...(x.contra ?? [])].filter((f) => f.foto && f.foto_credito).map((f) => `${f.quem}, ${f.foto_credito}`))];
  const lado = (l, nome, falas) => `<div class="${l === 'f' ? 'pro' : 'con'}"><h2>${nome} <b data-num="${l}"></b></h2>${(falas ?? []).map((f) => `<blockquote><p>“${e(f.fala)}”</p>${f.foto?.startsWith(fotos) ? `<img class="rosto" src="${e(noTamanho(f.foto, 480, fotos))}" alt="" width="56" height="56" loading="lazy">` : ''}<cite><strong>${e(f.quem)}</strong>${f.cargo ? `, ${e(f.cargo)}` : ''}${dia(f.data)}${/^https:\/\//.test(f.fonte ?? '') ? ` · <a href="${e(f.fonte)}" target="_blank" rel="noopener nofollow">ver a fala</a>` : ''}</cite></blockquote>`).join('')}</div>`;
  return `${PERGUNTA(x.pergunta ?? m.titulo)}<div class="pl"><i class="f" data-barra="f"></i><i class="c" data-barra="c"></i></div>
<div class="texto"><h2>O que está em discussão</h2>${texto(m.texto)}</div>
<div class="lados">${lado('f', 'A favor', x.a_favor)}${lado('c', 'Contra', x.contra)}</div>
${x.sem_posicao ? `<div class="texto"><h2>Divididos ou sem posição</h2><p>${e(x.sem_posicao)}</p></div>` : ''}${creditos.length ? `<p class="fotos-de">Fotos: ${creditos.map(e).join('; ')}.</p>` : ''}`;
}

export function materia(site, m, outras, { fotos, videos, versao }) {
  const caminho = `/materia/${m.slug}`, url = site + caminho, titulo = m.titulo_original ?? m.titulo;
  const img = noTamanho(m.foto, 960, fotos), grande = noTamanho(m.foto, 1600, fotos);
  const imagem = m.foto?.startsWith(fotos) ? `/previa/${m.slug}.jpg?v=${versao}` : '/previa.jpg';
  const demo = m.demonstracao;
  const mudou = m.atualizada_em && Date.parse(m.atualizada_em) - Date.parse(m.publicado_em) > 6e4;
  const filme = m.video?.startsWith(videos) ? `/video/${m.video.slice(videos.length)}` : null;
  const autor = m.autor?.nome || `Redação ${NOME}`;
  const descricao = m.linha || String(m.texto ?? '').slice(0, 155);
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', mainEntityOfPage: url, headline: titulo.slice(0, 110), description: descricao, image: [site + imagem, ...(grande?.startsWith('/') ? [site + grande] : [])],
    datePublished: m.publicado_em, dateModified: m.atualizada_em ?? m.publicado_em, articleSection: EDITORIAS[m.editoria], keywords: (m.palavras ?? []).join(', ') || undefined,
    author: { '@type': autor.startsWith('Redação') ? 'Organization' : 'Person', name: autor, url: `${site}/autores` }, publisher: { '@type': 'NewsMediaOrganization', name: NOME, url: site, logo: { '@type': 'ImageObject', url: `${site}/icone.png` }, correctionsPolicy: `${site}/correcoes` } };
  const partilha = (origem) => `${url}?utm_source=${origem}`;
  const cod = encodeURIComponent;
  const corpo = `<article data-slug="${e(m.slug)}"${m.tipo === 'debate' ? ` data-debate="${e(m.slug)}"` : ''}>
<div class="cat">${m.tipo === 'anunciante' ? 'Conteúdo de anunciante' : m.tipo === 'debate' ? 'Em debate' : EDITORIAS[m.editoria] ? `<a href="/editoria/${ENDERECOS[m.editoria]}">${EDITORIAS[m.editoria]}</a>` : ''}</div>
<h1>${e(titulo)}</h1>
${m.linha ? `<p class="linha">${e(m.linha)}</p>` : ''}
<p class="assina">${m.em_atualizacao ? '<span class="andamento">Em atualização</span>' : ''}<span>${e(autor)}</span><time datetime="${e(m.publicado_em)}">${data(m.publicado_em)}</time>${mudou ? `<span>Atualizada em ${data(m.atualizada_em)}</span>` : ''}</p>
${filme ? `<figure class="filme${m.tipo === 'video_curto' ? ' em-pe' : ''}"><div><video src="${e(filme)}" controls playsinline preload="metadata"${img ? ` poster="${e(img)}"` : ''}></video><button type="button" class="ligar-som" hidden>Ligar o som</button></div></figure>`
    : img ? `<figure><img src="${e(img)}"${grande !== img ? ` srcset="${e(noTamanho(m.foto, 480, fotos))} 480w, ${e(img)} 960w, ${e(grande)} 1600w" sizes="(max-width:792px) calc(100vw - 32px), 760px"` : ''} alt="${e(titulo)}" fetchpriority="high">${m.credito ? `<figcaption>${m.foto_origem === 'ia' ? '' : 'Foto: '}${e(m.credito)}</figcaption>` : ''}</figure>` : ''}
${m.tipo === 'debate' ? debate(m, fotos) : ''}<div class="texto">${(m.tipo === 'debate' ? ' ' : comInfografico(texto(m.texto), m.extras?.infografico, e)) || (demo ? '<p>Matéria de demonstração, sem texto.</p>' : '')}</div>
${m.correcao ? `<p class="correcao"><b>Correção:</b> ${e(m.correcao)}</p>` : ''}
${demo ? '' : `<div class="partilha" role="group" aria-label="Compartilhar"><a class="zap" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?text=${cod(`${titulo}\n${partilha('whatsapp')}`)}">WhatsApp</a><a target="_blank" rel="noopener" href="https://t.me/share/url?url=${cod(partilha('telegram'))}&amp;text=${cod(titulo)}">Telegram</a><a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${cod(partilha('facebook'))}">Facebook</a><a target="_blank" rel="noopener" href="https://x.com/intent/post?url=${cod(partilha('x'))}&amp;text=${cod(titulo)}">X</a><button type="button" data-copiar="${e(url)}">Copiar link</button><button type="button" hidden data-enviar="${e(url)}">Mais opções</button></div>`}
</article>
${outras.length ? `<section class="mais"><h2>Leia também</h2>${cartoes(outras, fotos)}</section>` : ''}
<script src="/partilha.js" defer></script>${filme ? '<script src="/videos.js" defer></script>' : ''}${m.tipo === 'debate' ? '<script src="/debate.js" defer></script>' : ''}`;
  return pagina({ site, caminho, titulo, descricao, imagem, tipo: 'article', indexa: !!m.buscadores, corpo, faixa: demo ? '<div class="demo">Demonstração do Idealis News · conteúdo ilustrativo, não é notícia</div>' : '',
    extra: `<meta property="article:published_time" content="${e(m.publicado_em)}"><meta property="article:modified_time" content="${e(m.atualizada_em ?? m.publicado_em)}"><meta property="article:section" content="${e(EDITORIAS[m.editoria] ?? '')}">\n${demo ? '' : `<script type="application/ld+json">${json(ld)}</script>\n`}` });
}

/** A capa: o modelo com os dados dentro, sem esperar outra viagem ao banco. Aberto o portal, some o que era demonstração. */
export function capa(modelo, dados, p, fotos) {
  let h = modelo;
  if (p.buscadores) h = h.replace(/<!--demo-->[\s\S]*?<!--\/demo-->/g, '').replace('content="noindex,nofollow"', 'content="index,follow,max-image-preview:large"');
  const ultimas = seguintes(p, dados);
  return h.replace('<!--botao-menu-->', () => BOTAO_MENU).replace('<!--menu-->', () => MENU).replace('<!--pergunta-->', () => PERGUNTA()).replace('</head>', () => '<link rel="stylesheet" href="/pagina.css"><link rel="alternate" type="application/rss+xml" title="Notícia Nas Redes" href="/rss.xml"></head>')
    .replace('<!--ultimas-->', () => (ultimas.length ? `<section class="feed ultimas"><h2>Últimas notícias</h2>${trecho(ultimas, fotos)}</section>` : ''))
    .replace('<!--pe-->', () => PE)
    .replace('<script src="/dados.js">', () => `<script>window.CAPA=${json(dados)}</script>\n<script src="/dados.js">`);
}

/** O link de um vídeo: a capa com ele aberto por cima, e a prévia do link com o título e a foto dele. */
export function capaComVideo(h, site, m, versao) {
  const titulo = m.titulo_original ?? m.titulo, descricao = m.linha || titulo;
  const meta = (nome, valor) => { h = h.replace(new RegExp(`(<meta (?:name|property)="${nome}" content=")[^"]*`), (_, antes) => antes + e(valor)); };
  meta('description', descricao); meta('og:type', 'video.other'); meta('og:url', `${site}/v/${m.slug}`); meta('og:title', titulo); meta('og:description', descricao);
  meta('og:image', `${site}/previa/${m.slug}.jpg?v=${versao}`); meta('og:image:alt', titulo); meta('robots', 'noindex,follow');
  return h.replace(/<title>[^<]*/, () => `<title>${e(titulo)} · ${NOME}`).replace(/(<link rel="canonical" href=")[^"]*/, (_, antes) => `${antes}${site}/v/${m.slug}`)
    .replace('<script>window.CAPA=', () => `<script>window.VIDEO=${json({ slug: m.slug, titulo, foto: m.foto, filme: m.filme })}</script>\n<script>window.CAPA=`);
}

export const lista = (site, caminho, nome, itens, indexa, fotos) => pagina({ site, caminho, titulo: nome, descricao: `As últimas notícias de ${nome} no ${NOME}.`, indexa: indexa && itens.length > 0, corpo: `<h1>${e(nome)}</h1>${itens.length ? cartoes(itens, fotos) : '<p class="linha">Ainda não há matérias nesta editoria.</p>'}` });

export function busca(site, q, achados, fotos) {
  return pagina({ site, caminho: '/busca', titulo: 'Busca', descricao: `Busque notícias no ${NOME}.`, corpo: `<h1>Busca</h1><form class="busca" action="/busca" role="search"><input name="q" type="search" aria-label="O que você procura" value="${e(q)}" required minlength="2" maxlength="100"><button>Buscar</button></form>${q.length > 1 ? (achados.length ? cartoes(achados, fotos) : `<p class="linha">Nada encontrado para "${e(q)}".</p>`) : ''}` });
}

export const aviso = (site, titulo, explicacao) => pagina({ site, caminho: '/', titulo, descricao: explicacao, corpo: `<h1>${e(titulo)}</h1><p class="linha">${e(explicacao)}</p><p style="margin-top:20px"><a class="btn cheio" href="/">Ir para a capa</a></p>` });

const TEXTOS = {
  'quem-somos': `<p>O ${NOME} é um portal de notícias da Idealis. Acompanhamos política, economia, Brasil, mundo, esportes, tecnologia, cultura, saúde, educação e serviço, com texto direto, feito para ler no celular.</p>
<h2>Como trabalhamos</h2><p>Uma notícia só é publicada com a confirmação de uma fonte oficial ou de pelo menos dois veículos de imprensa. Falas aparecem entre aspas, com o nome de quem falou. Quando o assunto ainda está acontecendo, a matéria leva o aviso "Em atualização".</p>
<h2>Imagens</h2><p>Ilustração feita por inteligência artificial é identificada como tal.</p>
<h2>Publicidade</h2><p>Conteúdo pago leva o selo "Conteúdo de anunciante" e não se mistura com o noticiário.</p>`,
  autores: `<p>As matérias são assinadas pela <b>Redação ${NOME}</b>, que responde pela apuração, pela edição e pelas correções. Colunas e artigos de opinião trazem o nome de quem os escreve.</p><p>Fale com a redação: <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>`,
  contato: `<p>Sugestão de pauta, pedido de correção, direito de resposta, imagem ou publicidade: escreva para <a href="mailto:${EMAIL}">${EMAIL}</a>.</p><p>No pedido de correção, mande o link da matéria e diga o que está errado.</p>`,
};
export function casa(site, qual, indexa, corrigidas) {
  const corpo = qual === 'correcoes'
    ? `<p>Erro se corrige na própria matéria, com um aviso dizendo o que mudou, e aparece nesta página. Achou um erro? Escreva para <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>${corrigidas.map((m) => `<p class="correcao"><a href="/materia/${e(m.slug)}"><b>${e(m.titulo)}</b></a><br>${e(m.correcao)}</p>`).join('') || '<p>Nenhuma correção até agora.</p>'}`
    : TEXTOS[qual];
  return pagina({ site, caminho: `/${qual}`, titulo: CASA[qual], descricao: `${CASA[qual]} · ${NOME}`, indexa, corpo: `<h1>${CASA[qual]}</h1><div class="texto">${corpo}</div>` });
}

export const robots = (site, aberto) => (aberto ? `User-agent: *\nAllow: /\nDisallow: /busca\nDisallow: /l\n\nSitemap: ${site}/sitemap.xml\nSitemap: ${site}/sitemap-noticias.xml\n` : 'User-agent: *\nAllow: /\n');
const xml = (corpo) => `<?xml version="1.0" encoding="UTF-8"?>\n${corpo}`;
export const mapa = (site, p, todas) => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${p.buscadores ? [['/', p.materias[0]?.publicado_em], ...Object.values(ENDERECOS).filter((n) => p.materias.some((m) => m.editoria === editoriaDe(n))).map((n) => [`/editoria/${n}`]), ...Object.keys(CASA).map((c) => [`/${c}`]), ...todas.map(([slug, d]) => [`/materia/${slug}`, d])].map(([u, d]) => `<url><loc>${e(site + u)}</loc>${d ? `<lastmod>${e(new Date(d).toISOString())}</lastmod>` : ''}</url>`).join('') : ''}</urlset>`);
export const mapaDeNoticias = (site, p) => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${p.buscadores ? p.materias.filter((m) => Date.now() - Date.parse(m.publicado_em) < 48 * 36e5).map((m) => `<url><loc>${e(`${site}/materia/${m.slug}`)}</loc><news:news><news:publication><news:name>${NOME}</news:name><news:language>pt</news:language></news:publication><news:publication_date>${e(m.publicado_em)}</news:publication_date><news:title>${e(m.titulo)}</news:title></news:news></url>`).join('') : ''}</urlset>`);
export const rss = (site, p) => xml(`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${NOME}</title><link>${site}/</link><description>Notícias do Brasil e do mundo</description><language>pt-br</language><atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml"/>${p.materias.slice(0, 40).map((m) => `<item><title>${e(m.titulo)}</title><link>${e(`${site}/materia/${m.slug}`)}</link><guid isPermaLink="true">${e(`${site}/materia/${m.slug}`)}</guid><pubDate>${new Date(m.publicado_em).toUTCString()}</pubDate><category>${e(EDITORIAS[m.editoria] ?? '')}</category><description>${e(m.linha)}</description></item>`).join('')}</channel></rss>`);

// Preenche a capa com o que a redação publicou. Com ?previa=1, recebe o rascunho do painel da redação.
(() => {
  // O painel local só é aceito pelo portal local.
  const PAINEL = location.hostname === 'localhost' ? ['http://localhost:3000'] : ['https://redacao.noticianasredes.com.br'];
  const previa = new URLSearchParams(location.search).has('previa');
  const $ = (s, raiz = document) => raiz.querySelector(s);
  const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];
  const modelos = {
    curto: $('.trilho article'), noticia: $('.feed article:not(.chamada-info)'), info: $('.chamada-info'),
    anuncio: $('.feed .ad-lista'),
  };
  const mostrar = (no, sim) => { if (no) no.style.display = sim ? '' : 'none'; };
  const titulo = (no, m) => no.replaceChildren(el('a', { href: endereco(m), textContent: m.titulo, onclick: (e) => { if (previa) e.preventDefault(); } }));
  const clicar = (no, m) => { no.style.cursor = 'pointer'; no.onclick = (e) => { if (!previa && !e.target.closest('a,button')) location.href = endereco(m); }; };
  const foto = (caixa, m) => { $('img', caixa)?.remove(); const i = imagem(m.foto); if (i) caixa.prepend(i); };

  function preencher(capa) {
    const b = (nome) => capa[nome] ?? [];
    $('.data').textContent = hojePorExtenso();

    const urg = b('ultima_hora')[0];
    mostrar($('.urg'), urg);
    if (urg) titulo($('.urg span'), urg);

    const man = b('manchete')[0], caixaMan = $('.manchete');
    mostrar(caixaMan, man);
    if (man) {
      foto($('.foto', caixaMan), man);
      $('.cat', caixaMan).textContent = EDITORIAS[man.editoria] ?? '';
      titulo($('h1', caixaMan), man);
      $(':scope > p', caixaMan).textContent = man.linha ?? '';
      const ex = man.extras?.tarja, quadro = $('.explica', caixaMan);
      mostrar(quadro, ex);
      if (ex) quadro.replaceChildren(...ex.map(({ rotulo, texto }) => el('div', {}, el('b', { textContent: `${rotulo}:` }), ` ${texto}`)));
      clicar(caixaMan, man);
    }

    const dupla = $('.dupla');
    dupla.replaceChildren(...b('destaque').map((m) => {
      const h = el('h2'); titulo(h, m);
      const a = el('article', { className: 'dest' }, imagem(m.foto), el('div', {}, el('span', { textContent: EDITORIAS[m.editoria] ?? '' }), h));
      clicar(a, m); return a;
    }));

    const vid = b('video')[0], caixaVid = $('.video');
    mostrar(caixaVid, vid);
    if (vid) {
      foto($('.avatar', caixaVid), vid);
      mostrar($('.avatar em', caixaVid), vid.extras?.apresentadora_virtual);
      titulo($('h2', caixaVid), vid);
      $('p', caixaVid).textContent = vid.linha ?? '';
      $('.play', caixaVid).textContent = `▶ Assistir${vid.extras?.duracao ? ` · ${vid.extras.duracao}` : ''}`;
      clicar(caixaVid, vid);
    }

    mostrar($('.curtos'), b('videos_curtos').length);
    $('.trilho').replaceChildren(...b('videos_curtos').map((m) => {
      const a = modelos.curto.cloneNode(true);
      foto(a, m); titulo($('h3', a), m);
      $('em', a).textContent = m.extras?.duracao ?? ''; mostrar($('em', a), m.extras?.duracao);
      clicar(a, m); return a;
    }));

    preencherDebate(b('debate')[0]);
    preencherNoticias(b('mais_noticias'));

    const lado = $('.lado'), antes = $('.ad-lado1', lado) ?? $('.clima', lado);
    $$('article.ed', lado).forEach((a) => a.remove());
    mostrar($(':scope > h2', lado), b('editorias').length);
    b('editorias').forEach((m) => {
      const h = el('h3'); titulo(h, m);
      const anuncio = m.tipo === 'anunciante';
      const img = anuncio && imagem(m.foto);
      const a = el('article', { className: 'ed' }, el('div', anuncio ? { className: 'selo', textContent: 'Conteúdo de anunciante' } : { className: 'cat', textContent: EDITORIAS[m.editoria] ?? '' }),
        img && el('div', { className: 'foto' }, img), h);
      clicar(a, m); lado.insertBefore(a, antes);
    });

    const col = b('coluna')[0], caixaCol = $('.coluna');
    mostrar(caixaCol, col);
    if (col) {
      $('.quem', caixaCol).replaceChildren(imagem(col.autor?.foto) ?? '', el('div', {}, el('b', { textContent: col.autor?.nome ?? '' }), el('small', { textContent: col.autor?.virtual ? 'Colunista virtual · IA' : col.autor?.area ?? '' })));
      titulo($('h3', caixaCol), col); clicar(caixaCol, col);
    }

    mostrar($('.colunistas'), b('colunistas').length);
    $('.quatro').replaceChildren(...b('colunistas').map((m) => {
      const h = el('h3'); titulo(h, m);
      const a = el('article', {}, el('div', { className: 'quem' }, imagem(m.autor?.foto), el('div', {}, el('b', { textContent: m.autor?.nome ?? '' }), el('small', { textContent: m.autor?.area ?? '' }))), h);
      clicar(a, m); return a;
    }));

    mostrar($('.lidas'), b('mais_lidas').length);
    $('.lidas ol').replaceChildren(...b('mais_lidas').map((m, i) => {
      const s = el('span'); titulo(s, m);
      const li = el('li', {}, el('em', { textContent: String(i + 1) }), s);
      clicar(li, m); return li;
    }));
  }

  function preencherDebate(m) {
    const caixa = $('.debate');
    mostrar(caixa, m);
    if (!m || !caixa) return;
    const x = m.extras ?? {};
    foto($('.nota', caixa), m);
    titulo($('.nota h3', caixa), m);
    $('.pergunta h3', caixa).textContent = x.pergunta ?? m.titulo;
    mostrar($('.pergunta footer small', caixa), m.demonstracao);
    for (const [seletor, chave, placar] of [['.lado-f', 'a_favor', x.placar_ilustrativo?.a_favor], ['.lado-c', 'contra', x.placar_ilustrativo?.contra]]) {
      const lado = $(seletor, caixa), fala = x[chave]?.[0];
      mostrar(lado, fala);
      if (!fala) continue;
      $('q', lado).textContent = fala.fala;
      const [nome, ...resto] = String(fala.quem).split(', ');
      const cite = $('cite', lado);
      if ($('strong', cite).textContent !== nome) $('.ini', lado).textContent = nome.split(' ').map((p) => p[0]).slice(0, 2).join('');
      cite.replaceChildren(el('strong', { textContent: nome }), resto.join(', '));
      const num = $('.num', lado);
      mostrar(num, placar != null); mostrar($('.medidor', lado), placar != null);
      if (placar != null) { num.dataset.p = placar; $('.medidor i', lado).style.setProperty('--w', `${placar}%`); }
    }
    // A matéria de demonstração abre o quadro ilustrativo da própria página; a real abre a matéria.
    if (!m.demonstracao) $$('.temas article', caixa).forEach((a) => { a.onclick = () => { if (!previa) location.href = endereco(m); }; a.onkeydown = (e) => { if (e.key === 'Enter') a.onclick(); }; });
    else if (previa) $$('.temas article', caixa).forEach((a) => { a.onclick = null; a.onkeydown = null; });
  }

  function preencherNoticias(itens) {
    const feed = $('.feed'), botao = $(':scope > button', feed);
    mostrar(feed, itens.length);
    $$(':scope > article, :scope > aside', feed).forEach((n) => n.remove());
    mostrar(botao, false);
    itens.forEach((m, i) => {
      let a;
      if (m.tipo === 'infografico' && m.demonstracao && modelos.info) {
        a = modelos.info; titulo($('h3', a), m); $('h3 a', a).onclick = (e) => e.preventDefault();
      } else {
        a = modelos.noticia.cloneNode(true);
        foto(a, m);
        $('.cat', a).textContent = EDITORIAS[m.editoria] ?? '';
        titulo($('h3', a), m);
        if (m.linha) $('h3', a).after(el('p', { className: 'resumo', textContent: m.linha }));
        $('time', a).textContent = haQuanto(m.publicado_em);
        clicar(a, m);
      }
      feed.insertBefore(a, botao);
      if (i === 2 && modelos.anuncio) feed.insertBefore(modelos.anuncio, botao);
    });
  }

  /** A lista que segue: chega sozinha conforme a rolagem, três vezes; depois, pelo botão, para o rodapé continuar ao alcance. */
  function seguirLista() {
    const lista = $('.ultimas');
    if (!lista) return;
    if (previa) return mostrar(lista, false);
    const horas = () => $$('article time', lista).forEach((t) => { t.textContent = haQuanto(t.dateTime); });
    const slug = (a) => $('h3 a, h1 a, h2 a', a)?.getAttribute('href');
    let sozinha = 3, indo = false, olho;
    const vigiar = () => { const b = $('.continua', lista); if (b && sozinha > 0) olho.observe(b); };
    async function mais() {
      const botao = $('.continua', lista), itens = $$('article', lista);
      if (indo || !botao) return;
      indo = true; olho.disconnect(); botao.textContent = 'Carregando…';
      try {
        const r = await fetch(`/mais?n=${itens.length}&apos=${encodeURIComponent(itens.at(-1).dataset.chave)}`, { signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw new Error(r.status);
        const novo = document.createElement('template'); novo.innerHTML = await r.text();
        botao.replaceWith(novo.content); sozinha--; horas(); indo = false; vigiar();
      } catch { indo = false; sozinha = 0; botao.textContent = 'Não carregou. Tentar de novo'; }
    }
    olho = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) mais(); }, { rootMargin: '900px 0px' });
    lista.addEventListener('click', (e) => { if (e.target.closest('.continua') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); mais(); } });
    // A capa pode ter mudado entre o servidor e a tela: o que já está em cima não se repete aqui.
    const emCima = new Set($$('.manchete, .dest, .ed, .feed:not(.ultimas) article').map(slug));
    $$('article', lista).forEach((a) => mostrar(a, !emCima.has(slug(a))));
    horas(); vigiar();
  }

  const pronto = () => document.documentElement.classList.remove('carregando');
  if (previa) {
    addEventListener('message', (e) => { if (PAINEL.includes(e.origin) && e.data?.tipo === 'capa-previa') { preencher(e.data.capa); pronto(); } });
    mostrar($('#balao'), false);
    seguirLista();
    parent.postMessage({ tipo: 'portal-pronto' }, '*');
  } else {
    // Sem o banco, não se mostra a capa de demonstração como se fosse a atual.
    const falhou = () => $('main').replaceChildren(el('p', { className: 'rodape', textContent: 'Não foi possível carregar as notícias. Atualize a página em instantes.' }));
    (window.CAPA ? Promise.resolve(window.CAPA) : chamar('capa_publica')).then((c) => { preencher(c); seguirLista(); }).catch(() => { $('.urg').style.display = 'none'; falhou(); }).finally(pronto);
  }
})();

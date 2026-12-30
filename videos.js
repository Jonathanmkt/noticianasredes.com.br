// Vídeos: um clique abre por cima da página e já toca, com som. Na página do vídeo, começa sozinho.
(() => {
  const no = (marca, classe, props = {}) => Object.assign(document.createElement(marca), { className: classe }, props);
  const ICONES = {
    fechar: '<path d="M18 6 6 18M6 6l12 12"/>', antes: '<path d="m12 19-7-7 7-7M19 12H5"/>', depois: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    som: '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>', mudo: '<path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>',
    pausar: '<path d="M8 5v14M16 5v14"/>', tocar: '<path d="M7 4v16l13-8z" fill="currentColor"/>', enviar: '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',
  };
  const desenhar = (b, icone, nome) => { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[icone]}</svg>`; b.setAttribute('aria-label', nome); b.title = nome; };
  const botao = (classe, icone, nome, acao) => { const b = no('button', `v-b ${classe}`, { type: 'button' }); desenhar(b, icone, nome); b.onclick = acao; return b; };
  /** Toca com som. Só fica mudo se o navegador proibir. */
  const tocar = (v) => v.play().catch((erro) => { if (erro.name === 'NotAllowedError' && !v.muted) { v.muted = true; v.classList.add('calado'); return v.play().catch(() => {}); } });

  let janela, filme, itens = [], atual = 0, contagem, foco;
  const lidos = new Set();
  function montar() {
    janela = no('dialog', 'v-janela', { ariaLabel: 'Vídeos' });
    filme = no('video', '', { playsInline: true, preload: 'auto' });
    const palco = no('div', 'v-palco'), titulo = no('p', 'v-titulo');
    const pe = no('div', 'v-pe'), centro = no('span', 'v-centro'), gira = no('span', 'v-gira'), barra = no('div', 'v-barra'), feito = no('i', '');
    centro.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES.tocar}</svg>`;
    pe.append(titulo); barra.append(feito);
    const som = botao('v-som', 'som', 'Desligar o som', () => { filme.muted = !filme.muted; });
    const pausa = botao('v-pausa', 'pausar', 'Pausar', alternar);
    const enviar = botao('v-enviar', 'enviar', 'Compartilhar', async () => {
      const m = itens[atual], url = `${location.origin}/v/${encodeURIComponent(m.slug)}`;
      if (navigator.share) return navigator.share({ title: m.titulo, url }).catch(() => {});
      try { await navigator.clipboard.writeText(url); recado('Link copiado'); } catch { prompt('Copie o link:', url); }
    });
    const convite = no('span', 'v-convite', { textContent: 'Toque para ligar o som' });
    const nota = no('span', 'v-nota', { role: 'status' });
    const recado = (t) => { nota.textContent = t; setTimeout(() => { nota.textContent = ''; }, 2000); };
    palco.append(filme, convite, pe, centro, gira, barra);
    janela.append(no('div', 'v-lados v-esq'), palco, no('div', 'v-lados v-dir'),
      botao('v-fechar', 'fechar', 'Fechar', fechar), botao('v-antes', 'antes', 'Anterior', () => ir(atual - 1)), botao('v-depois', 'depois', 'Próximo', () => ir(atual + 1)), som, pausa, enviar, nota);
    document.body.append(janela);

    const estado = () => {
      if (!filme.muted) filme.classList.remove('calado');
      desenhar(pausa, filme.paused ? 'tocar' : 'pausar', filme.paused ? 'Tocar' : 'Pausar');
      desenhar(som, filme.muted ? 'mudo' : 'som', filme.muted ? 'Ligar o som' : 'Desligar o som');
      janela.classList.toggle('mudo', filme.muted);
      janela.classList.toggle('parado', filme.paused);
    };
    for (const e of ['play', 'pause', 'volumechange']) filme.addEventListener(e, estado);
    filme.addEventListener('waiting', () => janela.classList.add('esperando'));
    for (const e of ['playing', 'pause', 'error']) filme.addEventListener(e, () => janela.classList.remove('esperando'));
    filme.addEventListener('error', () => { if (janela.open) recado('O vídeo não carregou.'); });
    filme.addEventListener('timeupdate', () => { feito.style.width = `${filme.duration ? (filme.currentTime / filme.duration) * 100 : 0}%`; });
    filme.addEventListener('ended', () => ir(atual + 1));
    barra.addEventListener('click', (e) => { e.stopPropagation(); const c = barra.getBoundingClientRect(); if (filme.duration) filme.currentTime = ((e.clientX - c.left) / c.width) * filme.duration; });

    // No celular: arrastar para cima ou para baixo troca de vídeo; tocar nas bordas também; no meio, pausa.
    let y = null, arrastou = false;
    palco.addEventListener('touchstart', (e) => { y = e.touches.length === 1 ? e.touches[0].clientY : null; arrastou = false; }, { passive: true });
    palco.addEventListener('touchend', (e) => { if (y === null) return; const d = e.changedTouches[0].clientY - y; y = null; if (Math.abs(d) > 60) { arrastou = true; ir(atual + (d < 0 ? 1 : -1)); } }, { passive: true });
    palco.addEventListener('click', (e) => {
      if (arrastou) { arrastou = false; return; }
      if (filme.classList.contains('calado')) { filme.muted = false; return tocar(filme); }
      const c = palco.getBoundingClientRect(), x = (e.clientX - c.left) / c.width;
      if (matchMedia('(max-width:767px)').matches && x > .78 && atual < itens.length - 1) return ir(atual + 1);
      if (matchMedia('(max-width:767px)').matches && x < .22 && atual > 0) return ir(atual - 1);
      alternar();
    });
    janela.addEventListener('click', (e) => { if (e.target === janela || e.target.classList.contains('v-lados')) fechar(); });
    janela.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
    janela.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); ir(atual + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); ir(atual - 1); }
      else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); alternar(); }
    });
    // O botão de voltar do celular fecha o vídeo e deixa a pessoa na mesma página.
    addEventListener('popstate', () => { if (janela.open) encerrar(); });
  }
  function alternar() { if (filme.paused) tocar(filme); else filme.pause(); }
  function ir(n) {
    if (n < 0 || n >= itens.length) return;
    atual = n;
    const m = itens[n], q = (s) => janela.querySelector(s);
    q('.v-titulo').textContent = m.titulo;
    q('.v-antes').hidden = n === 0; q('.v-depois').hidden = n === itens.length - 1;
    const lado = (de, ate) => itens.slice(Math.max(0, de), Math.max(0, ate)).map((x) => { const b = no('button', '', { type: 'button', ariaLabel: x.titulo }); const i = imagem(x.foto, '', 480); if (i) b.append(i); b.append(no('span', '', { textContent: x.titulo })); b.onclick = () => ir(itens.indexOf(x)); return b; });
    q('.v-esq').replaceChildren(...lado(n - 2, n)); q('.v-dir').replaceChildren(...lado(n + 1, n + 3));
    q('.v-barra i').style.width = 0;
    // É sempre o mesmo tocador: assim o som liberado no primeiro clique vale para os seguintes.
    filme.poster = fotoNo(m.foto, 960) ?? ''; filme.src = m.filme; janela.classList.add('esperando');
    tocar(filme);
    clearTimeout(contagem);
    contagem = setTimeout(() => { if (!lidos.has(m.slug)) { lidos.add(m.slug); navigator.sendBeacon('/l', JSON.stringify({ slug: m.slug, de: document.referrer.slice(0, 300), utm: new URLSearchParams(location.search).get('utm_source') ?? '' })); } }, 4000);
  }
  function encerrar() {
    clearTimeout(contagem);
    filme.pause(); filme.removeAttribute('src'); filme.load();
    janela.close(); document.documentElement.classList.remove('v-aberto'); foco?.focus?.({ preventScroll: true });
  }
  function fechar() { if (history.state?.video) history.back(); else encerrar(); }
  /** Abre a lista no vídeo clicado. Devolve falso se ele não tem arquivo, e o clique segue para a página. */
  window.abrirVideo = (lista, slug, porLink) => {
    const com = lista.filter((m) => m.filme), n = com.findIndex((m) => m.slug === slug);
    if (n < 0) return false;
    if (!janela) montar();
    itens = com; foco = document.activeElement; filme.muted = false; filme.classList.remove('calado');
    // Veio pelo link do vídeo: ao fechar, a pessoa fica na capa.
    if (porLink) history.replaceState(null, '', '/');
    document.documentElement.classList.add('v-aberto');
    janela.tabIndex = -1; janela.showModal(); janela.focus(); history.pushState({ video: true }, '');
    ir(n);
    return true;
  };

  // Página do próprio vídeo.
  const daPagina = document.querySelector('.filme video');
  if (daPagina) {
    const ligar = document.querySelector('.filme .ligar-som');
    const ver = () => { ligar.hidden = !daPagina.muted || daPagina.paused; };
    ligar.onclick = () => { daPagina.muted = false; daPagina.currentTime = 0; tocar(daPagina); };
    for (const e of ['volumechange', 'playing', 'pause']) daPagina.addEventListener(e, ver);
    tocar(daPagina);
  }
})();

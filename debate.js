// Em debate: o voto do leitor, na capa e na página do debate. O placar só aparece para quem votou.
// O navegador guarda em que lado votou, para não votar de novo; o servidor guarda só a soma.
window.ligarDebate = (raiz, slug, previa = false) => {
  const caixa = raiz.querySelector('.pergunta'), botoes = [...caixa.querySelectorAll('button')], aviso = caixa.querySelector('footer p'), total = caixa.querySelector('footer small');
  const chave = `debate:${slug}`;
  const lembrar = () => { try { return localStorage.getItem(chave); } catch { return null; } };
  const marcar = (lado) => botoes.forEach((b) => { b.classList.toggle('on', b.dataset.v === lado); b.setAttribute('aria-pressed', b.dataset.v === lado); b.disabled = !!lado; });
  function mostrar(lado, p) {
    const n = p.a_favor + p.contra;
    if (!n) return;
    const f = Math.round((100 * p.a_favor) / n);
    for (const [l, v] of [['f', f], ['c', 100 - f]]) {
      raiz.querySelectorAll(`[data-num="${l}"]`).forEach((x) => { x.textContent = `${v}%`; });
      raiz.querySelectorAll(`[data-barra="${l}"]`).forEach((x) => x.style.setProperty('--w', `${v}%`));
      raiz.querySelector(`.lado-${l}`)?.classList.toggle('meu', l === lado);
    }
    raiz.classList.add('votou');
    aviso.textContent = 'Seu voto foi registrado. Este é o resultado entre os leitores do portal; não é pesquisa.';
    total.textContent = n === 1 ? '1 leitor votou' : `${n.toLocaleString('pt-BR')} leitores votaram`;
    total.hidden = false;
  }
  const pedir = async (opcoes) => { const r = await fetch(`/voto/${slug}`, opcoes); if (!r.ok) throw Object.assign(new Error(r.status), { status: r.status }); return r.json(); };
  if (previa) { botoes.forEach((b) => { b.disabled = true; }); return; }
  const meu = lembrar();
  if (meu) { marcar(meu); aviso.textContent = 'Você já votou.'; pedir().then((p) => mostrar(meu, p)).catch(() => {}); }
  botoes.forEach((b) => { b.onclick = async () => {
    marcar(b.dataset.v);
    try {
      const p = await pedir({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a_favor: b.dataset.v === 'f' }) });
      try { localStorage.setItem(chave, b.dataset.v); } catch { /* navegador sem memória: vale o voto, sem lembrar */ }
      mostrar(b.dataset.v, p);
    } catch (erro) { marcar(null); aviso.textContent = erro.status === 429 ? 'Este debate já recebeu votos demais desta conexão hoje.' : 'Não foi possível registrar o voto agora. Tente de novo.'; }
  }; });
};
document.querySelectorAll('article[data-debate]').forEach((a) => window.ligarDebate(a, a.dataset.debate));

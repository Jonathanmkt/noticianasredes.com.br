/**
 * O infográfico dentro da matéria: `extras.infografico`, uma lista de quadros. Cada quadro diz onde entra:
 * `antes` (o intertítulo que ele antecede) ou `troca` (o intertítulo cuja seção ele substitui). Sem lugar achado, vai para o fim.
 * Tipos: `numeros` (cartões), `barras` (comparação) e `lista` (nomes em grupos).
 */
const TIPOS = {
  numeros: (q, e) => `<ul class="ig-numeros">${itens(q).map((i) => `<li><b>${e(i.valor)}</b><span>${e(i.rotulo)}</span></li>`).join('')}</ul>`,
  barras: (q, e) => {
    const maior = Math.max(...itens(q).map((i) => Number(i.valor) || 0), 1);
    return `<ul class="ig-barras">${itens(q).map((i) => `<li${i.destaque ? ' class="forte"' : ''}><span>${e(i.rotulo)}</span><i aria-hidden="true"><u style="width:${(((Number(i.valor) || 0) / maior) * 100).toFixed(1)}%"></u></i><b>${e(i.texto ?? i.valor)}</b></li>`).join('')}</ul>`;
  },
  lista: (q, e) => (q.grupos ?? []).map((g) => `<h4>${e(g.nome)}</h4><ul class="ig-lista">${itens(g).map((i) => `<li><span>${e(i.rotulo)}</span><b>${e(i.nome)}</b>${i.nota || i.selo ? `<small>${[i.nota && e(i.nota), i.selo && `<em>${e(i.selo)}</em>`].filter(Boolean).join(' · ')}</small>` : ''}</li>`).join('')}</ul>`).join(''),
};
const itens = (q) => (Array.isArray(q.itens) ? q.itens : []);

const quadro = (q, e) => `<section class="ig"><h3>${e(q.titulo)}</h3>${q.apoio ? `<p>${e(q.apoio)}</p>` : ''}${TIPOS[q.tipo](q, e)}${q.fonte ? `<footer>${e(q.fonte)}</footer>` : ''}</section>`;

/** Põe os quadros no texto já montado (`<h2>` abre cada seção). */
export function comInfografico(html, quadros, e) {
  const validos = (Array.isArray(quadros) ? quadros : []).filter((q) => q && Object.hasOwn(TIPOS, q.tipo));
  if (!validos.length) return html;
  const secoes = html.split(/(?=<h2>)/);
  for (const q of validos) {
    const alvo = secoes.findIndex((s) => s.startsWith(`<h2>${e(q.troca ?? q.antes)}</h2>`));
    if (alvo < 0) secoes.push(quadro(q, e));
    else if (q.troca) secoes[alvo] = quadro(q, e);
    else secoes[alvo - 1] = (secoes[alvo - 1] ?? '') + quadro(q, e);
  }
  return secoes.join('');
}

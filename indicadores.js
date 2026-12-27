// Clima da cidade do leitor e índices de economia, lidos direto das fontes quando a página abre.
// Clima: MET Norway (CC BY 4.0). Cidade: aproximada pelo endereço de internet (GeoJS), ou a escolhida.
// Ibovespa: B3. Dólar e euro: AwesomeAPI. O quadro que não responder fica escondido.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const pedir = (url) => fetch(url, { signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const n = (v, casas) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  const variacao = (e, p) => { e.className = p >= 0 ? 'sobe' : 'cai'; e.textContent = `${p >= 0 ? '▲' : '▼'} ${n(Math.abs(p), 2)}%`; };

  // ---------- Economia ----------
  const eco = $('.eco');
  const bolsa = $('.bolsa', eco);
  pedir('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL').then((d) => {
    eco.querySelectorAll('.moeda').forEach((m) => {
      const q = d[m.dataset.par];
      $('b', m).textContent = `R$ ${n(+q.bid, 3)}`;
      variacao($('em', m), +q.pctChange);
      m.classList.add('pronto');
    });
    eco.classList.add('pronto');
  }).catch(() => {});

  pedir('https://cotacao.b3.com.br/mds/api/v1/DailyFluctuationHistory/IBOV').then((d) => {
    const pontos = d.TradgFlr.scty.lstQtn, ultimo = pontos[pontos.length - 1];
    $('b', bolsa).replaceChildren(`${n(ultimo.closPric, 0)} `, Object.assign(document.createElement('small'), { textContent: 'pts' }));
    variacao($('em', bolsa), ultimo.prcFlcn);
    const [ano, mes, dia] = d.TradgFlr.date.split('-');
    $('span', bolsa).textContent = `Ibovespa · ${dia}/${mes}`;
    const v = pontos.map((p) => p.closPric), min = Math.min(...v), alto = Math.max(...v) - min || 1;
    const linha = v.map((x, i) => `${(i * 260 / (v.length - 1 || 1)).toFixed(1)},${(60 - (x - min) / alto * 56).toFixed(1)}`).join(' ');
    const cor = ultimo.prcFlcn >= 0 ? '#0f7a42' : '#d92d20';
    $('polyline', bolsa).setAttribute('points', linha);
    $('polyline', bolsa).setAttribute('stroke', cor);
    $('polygon', bolsa).setAttribute('points', `0,64 ${linha} 260,64`);
    $('polygon', bolsa).setAttribute('fill', cor);
    bolsa.classList.add('pronto');
    eco.classList.add('pronto');
  }).catch(() => {});

  // ---------- Clima ----------
  const CAPITAIS = [
    ['Aracaju', -10.91, -37.07], ['Belém', -1.46, -48.50], ['Belo Horizonte', -19.92, -43.94], ['Boa Vista', 2.82, -60.67, 'America/Boa_Vista'],
    ['Brasília', -15.78, -47.93], ['Campo Grande', -20.44, -54.65, 'America/Campo_Grande'], ['Cuiabá', -15.60, -56.10, 'America/Cuiaba'],
    ['Curitiba', -25.43, -49.27], ['Florianópolis', -27.60, -48.55], ['Fortaleza', -3.73, -38.53], ['Goiânia', -16.68, -49.25],
    ['João Pessoa', -7.12, -34.86], ['Macapá', 0.03, -51.07], ['Maceió', -9.67, -35.74], ['Manaus', -3.12, -60.02, 'America/Manaus'],
    ['Natal', -5.79, -35.21], ['Palmas', -10.18, -48.33], ['Porto Alegre', -30.03, -51.23], ['Porto Velho', -8.76, -63.90, 'America/Porto_Velho'],
    ['Recife', -8.05, -34.88], ['Rio Branco', -9.97, -67.81, 'America/Rio_Branco'], ['Rio de Janeiro', -22.91, -43.17], ['Salvador', -12.97, -38.50],
    ['São Luís', -2.53, -44.30], ['São Paulo', -23.55, -46.63], ['Teresina', -5.09, -42.80], ['Vitória', -20.32, -40.34],
  ].map(([nome, lat, lon, fuso = 'America/Sao_Paulo']) => ({ nome, lat, lon, fuso }));
  const PADRAO = CAPITAIS.find((c) => c.nome === 'Brasília');
  const CHAVE = 'clima:cidade';

  const sol = (cx, cy, r) => `<g stroke="#ffcb47" stroke-width="3"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffcb47"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="${cx}" y1="${cy - r - 3}" x2="${cx}" y2="${cy - r - 7}" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}</g>`;
  const nuvem = (cor) => `<path d="M15 36h20a8 8 0 0 0 1-15.9A11 11 0 0 0 15 19a8.5 8.5 0 0 0 0 17z" fill="${cor}"/>`;
  const gotas = '<g stroke="#8fd0ff" stroke-width="3"><path d="M18 40l-2 5M27 40l-2 5M36 40l-2 5"/></g>';
  function condicao(codigo = '') {
    if (codigo.includes('thunder')) return ['Chuva com trovoadas', nuvem('#dbe9f7') + gotas];
    if (/rain|sleet|snow/.test(codigo)) return ['Chuva', nuvem('#dbe9f7') + gotas];
    if (codigo.startsWith('partlycloudy')) return ['Sol entre nuvens', sol(31, 16, 7) + nuvem('#fff')];
    if (codigo.startsWith('fair')) return ['Poucas nuvens', sol(31, 16, 7) + nuvem('#fff')];
    if (codigo.startsWith('clearsky')) return ['Céu limpo', sol(24, 24, 9)];
    return ['Nublado', nuvem('#dbe9f7')];
  }
  const icone = (codigo, lado) => `<svg width="${lado}" height="${lado}" viewBox="0 0 48 48" fill="none" stroke-linecap="round" role="img" aria-label="${condicao(codigo)[0]}">${condicao(codigo)[1]}</svg>`;

  const grau = (v) => `${Math.round(v)}°`;
  const codigoDe = (t) => (t.data.next_1_hours ?? t.data.next_6_hours ?? t.data.next_12_hours)?.summary?.symbol_code;
  const temperaturas = (t) => [t.data.instant.details.air_temperature, t.data.next_6_hours?.details?.air_temperature_max, t.data.next_6_hours?.details?.air_temperature_min].filter((v) => v !== undefined);

  function desenhar(cidade, serie) {
    const caixa = $('.clima');
    const local = (t) => {
      const p = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: cidade.fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date(t.time)).map((x) => [x.type, x.value]));
      return { dia: `${p.year}-${p.month}-${p.day}`, hora: +p.hour, semana: p.weekday.replace('.', '').replace(/^./, (c) => c.toUpperCase()) };
    };
    // A previsão guardada no navegador pode começar antes de agora.
    const futuro = serie.filter((t) => Date.parse(t.time) > Date.now() - 3600000);
    const agora = futuro[0], proximas = futuro.filter((t) => Date.parse(t.time) < Date.now() + 86400000);
    const todas = proximas.flatMap(temperaturas);
    $('.agora svg', caixa).outerHTML = icone(codigoDe(agora), 76);
    $('.grau', caixa).textContent = grau(agora.data.instant.details.air_temperature);
    $('.cond', caixa).textContent = condicao(codigoDe(agora))[0];
    $('.mm b', caixa).textContent = `↑ ${grau(Math.max(...todas))}`;
    $('.mm span', caixa).textContent = `↓ ${grau(Math.min(...todas))}`;
    const chuva = proximas.reduce((s, t) => s + (t.data.next_1_hours?.details?.precipitation_amount ?? 0), 0);
    $('.chance b', caixa).textContent = `${n(chuva, chuva && chuva < 10 ? 1 : 0)} mm`;

    const NOMES = { 9: 'Manhã', 15: 'Tarde', 21: 'Noite' };
    const turnos = futuro.filter((t) => NOMES[local(t).hora]).slice(0, 3);
    caixa.querySelectorAll('.tu').forEach((e, i) => {
      const t = turnos[i];
      e.hidden = !t;
      if (t) e.innerHTML = `<small>${NOMES[local(t).hora]}</small>${icone(codigoDe(t), 36)}<b>${grau(t.data.instant.details.air_temperature)}</b>`;
    });

    const hoje = local({ time: new Date().toISOString() }).dia;
    const dias = [...new Set(futuro.map((t) => local(t).dia))].filter((d) => d > hoje).slice(0, 4);
    caixa.querySelectorAll('.dia').forEach((e, i) => {
      const doDia = futuro.filter((t) => local(t).dia === dias[i]);
      e.hidden = !doDia.length;
      if (!doDia.length) return;
      const meio = doDia.reduce((a, b) => (Math.abs(local(b).hora - 12) < Math.abs(local(a).hora - 12) ? b : a));
      const v = doDia.flatMap(temperaturas);
      e.innerHTML = `<small>${local(meio).semana}</small>${icone(codigoDe(meio), 26)}<span><b>${grau(Math.max(...v))}</b> ${grau(Math.min(...v))}</span>`;
    });
    caixa.classList.add('pronto');
  }

  async function previsao(cidade) {
    const chave = `clima:${cidade.lat},${cidade.lon}`;
    const guardada = JSON.parse(localStorage.getItem(chave) || 'null');
    if (guardada && guardada.ate > Date.now()) return desenhar(cidade, guardada.serie);
    const d = await pedir(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${cidade.lat.toFixed(2)}&lon=${cidade.lon.toFixed(2)}`);
    const serie = d.properties.timeseries;
    try { localStorage.setItem(chave, JSON.stringify({ ate: Date.now() + 1800000, serie })); } catch { /* sem espaço: busca de novo na próxima */ }
    desenhar(cidade, serie);
  }

  /** A cidade aproximada de quem está lendo; fora do Brasil ou sem resposta, Brasília. */
  async function daConexao() {
    try {
      const g = await pedir('https://get.geojs.io/v1/ip/geo.json');
      if (g.country_code === 'BR' && g.city) return { nome: g.city, lat: +g.latitude, lon: +g.longitude, fuso: g.timezone || 'America/Sao_Paulo' };
    } catch { /* segue com o padrão */ }
    return PADRAO;
  }

  (async () => {
    const escolha = $('.clima .cidade');
    const guardada = CAPITAIS.find((c) => c.nome === localStorage.getItem(CHAVE));
    const minha = await daConexao();
    escolha.replaceChildren(new Option(minha.nome, ''), ...CAPITAIS.filter((c) => c.nome !== minha.nome).map((c) => new Option(c.nome, c.nome)));
    escolha.value = guardada && guardada.nome !== minha.nome ? guardada.nome : '';
    const atual = () => CAPITAIS.find((c) => c.nome === escolha.value) ?? minha;
    escolha.onchange = () => {
      if (escolha.value) localStorage.setItem(CHAVE, escolha.value);
      else localStorage.removeItem(CHAVE);
      previsao(atual()).catch(() => {});
    };
    await previsao(atual());
  })().catch(() => {});
})();

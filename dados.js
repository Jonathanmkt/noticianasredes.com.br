// Acesso ao banco da redação. A chave é a pública: só alcança a capa e as matérias publicadas.
const BANCO = 'https://bajhksxpevkrbmywzrvm.supabase.co', CHAVE = 'sb_publishable_kVZ63OpyqRIT_yTWFTCiXw_F2FTVoJ_';
const EDITORIAS = { POL: 'Política', ECO: 'Economia', BRA: 'Brasil', MUN: 'Mundo', ESP: 'Esportes', TEC: 'Tecnologia', CUL: 'Cultura', SAU: 'Saúde', EDU: 'Educação', SER: 'Serviço' };
const chamar = (funcao, corpo = {}) => fetch(`${BANCO}/rest/v1/rpc/${funcao}`, { method: 'POST', signal: AbortSignal.timeout(8000), headers: { apikey: CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
const endereco = (m) => `/${['video', 'video_curto'].includes(m.tipo) ? 'v' : 'materia'}/${encodeURIComponent(m.slug)}`;
/** Cria um elemento; texto entra sempre como texto, nunca como HTML. */
const el = (marca, props = {}, ...filhos) => { const e = Object.assign(document.createElement(marca), props); e.append(...filhos.filter(Boolean)); return e; };
/** Foto do nosso banco passa pelo servidor do portal, no tamanho pedido; as outras vêm de onde estão. */
const NOSSAS = `${BANCO}/storage/v1/object/public/materias/`;
const fotoNo = (url, largura) => (url?.startsWith(NOSSAS) ? `/foto/${largura}/${url.slice(NOSSAS.length)}` : url);
const imagem = (url, alt = '', largura = 960) => (url && /^https?:/.test(url) ? el('img', { src: fotoNo(url, largura), alt }) : null);
const hojePorExtenso = () => { const t = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }); return t[0].toUpperCase() + t.slice(1); };
function haQuanto(data) {
  const min = Math.max(1, Math.round((Date.now() - new Date(data)) / 60000));
  if (min < 60) return `Há ${min} ${min === 1 ? 'minuto' : 'minutos'}`;
  const h = Math.round(min / 60);
  if (h < 24) return `Há ${h} ${h === 1 ? 'hora' : 'horas'}`;
  return new Date(data).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

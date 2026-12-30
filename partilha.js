// Botões da matéria e a contagem de leitura (só o endereço lido e de onde veio; nada que identifique o leitor).
(() => {
  const copiar = document.querySelector('[data-copiar]'), enviar = document.querySelector('[data-enviar]');
  if (copiar) copiar.onclick = async () => { try { await navigator.clipboard.writeText(copiar.dataset.copiar); copiar.textContent = 'Link copiado'; } catch { prompt('Copie o link:', copiar.dataset.copiar); } };
  if (enviar && navigator.share) { enviar.hidden = false; enviar.onclick = () => navigator.share({ title: document.title, url: enviar.dataset.enviar }).catch(() => {}); }
  const slug = document.querySelector('[data-slug]')?.dataset.slug;
  if (!slug) return;
  // Conta quem ficou na página, não quem abriu e saiu.
  setTimeout(() => navigator.sendBeacon('/l', JSON.stringify({ slug, de: document.referrer.slice(0, 300), utm: new URLSearchParams(location.search).get('utm_source') ?? '' })), 4000);
})();

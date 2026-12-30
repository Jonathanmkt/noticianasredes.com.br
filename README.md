# noticianasredes.com.br

Portal Notícia Nas Redes. Servidor Node sem framework (única dependência: `sharp`), na VPS em `/opt/portal`.

- `index.html`, `capa.js`, `indicadores.js`: a capa. `?previa=1` mostra o rascunho enviado pelo painel da redação.
- `servidor/server.mjs`: rotas, fotos no tamanho certo, prévia do link, vídeos, contagem de leitura.
- `videos.js`: os vídeos abertos por cima da página, com som, e o começo automático na página do vídeo. `/v/<slug>` é o link que abre a capa com o vídeo já tocando.
- `servidor/paginas.mjs`: matéria, editorias, busca, páginas da casa, mapa do site e RSS.
- Entre `<!--demo-->` e `<!--/demo-->` fica o que some quando o portal abre aos buscadores.

**No computador:** `npm i` e `node servidor/local.mjs` (porta 5500).

**Publicar:** push na `main`. O servidor confere a cada minuto, testa se o código abre e troca sem sair do ar
(`servidor/deploy/publicar.sh`, instalado à mão em `/opt/portal`). Registro em `/var/log/portal-publicar.log`.

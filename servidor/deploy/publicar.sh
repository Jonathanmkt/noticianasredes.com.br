#!/bin/bash
# Poe no ar a main do portal. Roda a cada minuto (cron `portal-publicar`) e so age quando a main muda.
# Copia instalada em /opt/portal/publicar.sh: mudar aqui nao muda la, e de proposito.
#
# Monta a versao nova numa pasta a parte, liga um conteiner de teste com ela e so entao troca a pasta.
# O conteiner no ar continua lendo a pasta antiga ate ser substituido. A versao anterior fica em antigas/.
set -euo pipefail
exec 9>/run/portal-publicar.lock
flock -n 9 || exit 0
cd /opt/portal
git -C repo fetch -q origin main
novo=$(git -C repo rev-parse origin/main)
[ "$novo" = "$(cat publicado 2>/dev/null || true)" ] && exit 0
[ "$novo" = "$(cat recusado 2>/dev/null || true)" ] && exit 0
marca=$(date +%Y%m%d-%H%M%S)
nova="versoes/$marca-${novo:0:8}"
recusar() { echo "$(date -Is) $novo $1, ficou a versao anterior"; echo "$novo" > recusado; exit 1; }

mkdir -p versoes antigas "$nova"
git -C repo checkout -q --detach "$novo"
rsync -a --exclude .git --exclude node_modules repo/ "$nova/"
for f in servidor/server.mjs servidor/paginas.mjs index.html package.json package-lock.json; do
  [ -f "$nova/$f" ] || recusar "sem $f"
done

# Mesmos pacotes: aproveita os que ja estao no ar. Mudaram: instala na pasta nova (falhou a rede, tenta no proximo minuto).
if cmp -s "$nova/package-lock.json" site/package-lock.json && [ -d site/node_modules/sharp ]; then
  cp -al site/node_modules "$nova/node_modules"
else
  chown 1000:1000 "$nova"
  docker run --rm -u 1000:1000 -e HOME=/tmp -v "/opt/portal/$nova:/p" -w /p node:22-alpine \
    npm ci --omit=dev --ignore-scripts --no-audit --no-fund
fi
chmod -R a+rX "$nova"

# O teste e o portal de verdade, com o banco de verdade: a capa e uma pagina precisam abrir.
docker run -d --rm --name portal_teste -u 1000:1000 -e PORT=8080 -e CACHE_DIR=/tmp/c --tmpfs /tmp \
  -v "/opt/portal/$nova:/app:ro" node:22-alpine node /app/servidor/server.mjs > /dev/null
bom=nao
for _ in 1 2 3 4 5 6 7 8; do
  sleep 2
  if docker exec portal_teste sh -c 'wget -q -O /dev/null http://127.0.0.1:8080/saude && wget -q -O - http://127.0.0.1:8080/ | grep -q "window.CAPA=" && wget -q -O /dev/null http://127.0.0.1:8080/quem-somos' 2>/dev/null; then bom=sim; break; fi
done
docker stop -t 1 portal_teste > /dev/null 2>&1 || true
[ "$bom" = sim ] || recusar "nao abriu no teste"

mv site "antigas/$marca"
mv "$nova" site
if ! docker service update -q --force portal_portal; then
  mv site "$nova"
  mv "antigas/$marca" site
  recusar "nao subiu"
fi
echo "$novo" > publicado
echo "$(date -Is) $novo no ar"

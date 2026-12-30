// No computador: porta 5500, a mesma que o painel local usa na prévia da capa.
Object.assign(process.env, { PORT: process.env.PORT || '5500', PAINEL: 'http://localhost:3000', SITE: process.env.SITE || 'http://localhost:5500' });
await import('./server.mjs');

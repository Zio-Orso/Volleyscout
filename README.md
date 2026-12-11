# VolleyScout

Miniscout errori per la pallavolo. È una PWA: dopo la prima apertura online funziona completamente offline, senza account.

## Uso sul telefono (Android)

1. Apri il link dell'app in Chrome con una connessione attiva.
2. Tocca **Installa App** (oppure menu ⋮ → *Installa app*).
3. Da quel momento si apre dall'icona anche in modalità aereo.

A fine partita: **Partite → Backup dati → Invia backup** per mandare i dati (WhatsApp, email, Drive).
Sul tuo dispositivo: **Importa backup**.

## Sviluppo

Serve Node.js 20 o superiore.

```bash
npm install
npm run dev       # sviluppo su http://localhost:3000
npm run build     # crea la cartella dist/
npm run preview   # prova la build (offline incluso) su http://localhost:4173
```

## Pubblicazione

I percorsi sono relativi (`base: './'`), quindi la stessa build funziona sia su GitHub Pages
(`utente.github.io/volleyscout/`) sia su Cloudflare Pages o su un dominio personale.

**GitHub Pages:** carica il progetto in un repository, poi in *Settings → Pages → Source* scegli
**GitHub Actions**. Il workflow `.github/workflows/deploy.yml` compila e pubblica a ogni push su `main`.

**Cloudflare Pages:** collega il repository, comando di build `npm run build`, cartella di output `dist`.

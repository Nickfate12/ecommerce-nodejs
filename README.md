# E-commerce con Node.js

Progetto PCTO: un negozio online con catalogo, carrello, ordini e pannello amministratore.

## Tecnologie

- **Backend:** Node.js, Fastify, JWT (`@fastify/jwt`), CORS
- **Frontend:** HTML, CSS e JavaScript senza framework
- **Dati:** file JSON nella cartella `backend`

## Come avviarlo

Serve [Node.js](https://nodejs.org) 20 o successivo.

```bash
cd backend
npm install
npm start
```

Il server risponde su `http://localhost:3000`. Poi apri nel browser il file `frontend/login/index.html`.

Al primo avvio viene creato l'account amministratore di prova:

- email: `admin@ecommerce.it`
- password: `123`

## Test

```bash
cd backend
npm test
```

I test usano una cartella temporanea e non modificano i dati del progetto.

## Funzionalità

**Cliente**

- registrazione e login
- catalogo prodotti
- carrello salvato sul server
- acquisto con controllo del magazzino
- cronologia degli ordini
- tema chiaro e scuro, adatto anche al telefono

**Amministratore**

- gestione di prodotti, ordini e utenti

## Sicurezza

- Le rotte di amministrazione controllano il ruolo sul server, non solo nel browser.
- Il prezzo di un acquisto viene sempre letto dal catalogo.
- La chiave che firma i token viene generata al primo avvio (oppure letta da `JWT_SECRET`) e non è nel repository.
- I testi inseriti dagli utenti vengono mostrati come testo, non come HTML.
- Dopo 8 ore, o se l'account viene eliminato, bisogna rifare il login.

## Limiti noti

È un progetto didattico pensato per girare in locale:

- le password sono salvate come hash SHA-256 senza salt (in un sito vero si userebbe `scrypt` o `bcrypt`);
- i file JSON non sono adatti a molti utenti contemporanei (servirebbe un database);
- il server accetta richieste da qualsiasi origine.

# E-commerce con Node.js e PostgreSQL

Progetto PCTO: un negozio online di accessori da scrivania con catalogo, carrello, ordini e pannello amministratore.

## Tecnologie

- **Backend:** Node.js, Fastify, JWT (`@fastify/jwt`), CORS
- **Database:** PostgreSQL 17 (avviato con Docker), libreria `pg`
- **Sicurezza:** password con hash Argon2id
- **Frontend:** HTML, CSS e JavaScript senza framework, tema chiaro e scuro

## Come avviarlo

Servono [Node.js](https://nodejs.org) 24.7 o successivo e [Docker Desktop](https://www.docker.com/products/docker-desktop/) acceso.

```bash
docker compose up -d
cd backend
npm install
npm start
```

Il server risponde su `http://localhost:3000`. Poi apri nel browser il file `frontend/login/index.html`.

Al primo avvio vengono create le tabelle e l'account amministratore di prova:

- email: `admin@ecommerce.it`
- password: `123`

Per usare un altro database imposta la variabile `DATABASE_URL`.

## Il database

Lo schema è in [`backend/schema.sql`](backend/schema.sql).

| Tabella | Contenuto | Collegamenti |
|---|---|---|
| `utenti` | account e hash della password | |
| `prodotti` | catalogo e magazzino | |
| `carrello` | articoli non ancora acquistati | utente, prodotto |
| `ordini` | intestazione dell'ordine | utente |
| `righe_ordine` | articoli di un ordine, con il prezzo pagato | ordine, prodotto |

L'acquisto è una **transazione**: scala il magazzino, crea l'ordine e svuota il carrello. Se un articolo è esaurito viene annullato tutto. Due clienti non possono comprare lo stesso ultimo pezzo.

Per guardare i dati:

```bash
docker compose exec database psql -U ecommerce
```

## Test

Con il database acceso:

```bash
cd backend
npm test
```

I test lavorano in uno schema temporaneo, che alla fine viene cancellato.

## Sicurezza

- Le password sono salvate come hash **Argon2id**, con un salt casuale diverso per ogni utente.
- Le query usano parametri (`$1`, `$2`...), quindi il testo dell'utente non può diventare SQL.
- Le rotte di amministrazione controllano il ruolo sul server.
- Il prezzo di un acquisto viene sempre letto dal database.
- La chiave che firma i token viene generata al primo avvio (oppure letta da `JWT_SECRET`) e non è nel repository.
- I testi inseriti dagli utenti vengono mostrati come testo, non come HTML.

## Limiti noti

È un progetto didattico pensato per girare in locale:

- la password del database in `docker-compose.yml` è di prova (il database è raggiungibile solo dal proprio computer);
- il server accetta richieste da qualsiasi origine;
- non c'è un limite ai tentativi di accesso.

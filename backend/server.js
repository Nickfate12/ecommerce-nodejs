const fastify = require('fastify')({ logger: require.main === module });
const cors = require('@fastify/cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');
const { creaHash, verificaPassword, eVecchioHash } = require('./password');

fastify.register(cors, {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
});

const CARTELLA_DATI = process.env.CARTELLA_DATI || __dirname;
const IMMAGINI = ['tastiera', 'mouse', 'cuffie', 'cassa', 'generico'];

function leggiSegretoJWT() {
    if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
    const fileSegreto = path.join(CARTELLA_DATI, '.segreto-jwt');
    if (!fs.existsSync(fileSegreto)) {
        fs.writeFileSync(fileSegreto, crypto.randomBytes(48).toString('hex'), 'utf8');
    }
    return fs.readFileSync(fileSegreto, 'utf8').trim();
}

fastify.register(require('@fastify/jwt'), {
    secret: leggiSegretoJWT(),
    sign: { expiresIn: '8h' }
});

fastify.addHook('onReady', db.inizializza);
fastify.addHook('onClose', db.chiudi);

const ERRORI_DATABASE = {
    '23505': "Questa email è già registrata.",
    '23502': "Mancano dei dati obbligatori.",
    '23514': "Uno dei valori inseriti non è valido.",
    '22P02': "Uno dei valori inseriti non è valido."
};

fastify.setErrorHandler((errore, request, reply) => {
    if (ERRORI_DATABASE[errore.code]) {
        return reply.code(400).send({ success: false, error: ERRORI_DATABASE[errore.code] });
    }
    const codice = errore.statusCode || 500;
    if (codice >= 500) request.log.error(errore);
    return reply.code(codice).send({ success: false, error: codice >= 500 ? "Errore nel server." : errore.message });
});

const errore = (codice, messaggio) => Object.assign(new Error(messaggio), { statusCode: codice });

function leggiId(testo) {
    const id = Number(testo);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw errore(404, "Elemento non trovato.");
    return id;
}

const scegliImmagine = immagine => IMMAGINI.includes(immagine) ? immagine : 'generico';

async function verificaTokenJWT(request, reply) {
    try {
        await request.jwtVerify();
    } catch (err) {
        return reply.code(401).send({ success: false, error: "Token non valido o scaduto. Effettua nuovamente il login."});
    }

    const { rows } = await db.query(
        'SELECT id, username, email, is_admin AS "isAdmin" FROM utenti WHERE id = $1 AND email = $2',
        [request.user.id, request.user.email]
    );
    if (rows.length === 0) {
        return reply.code(401).send({
            success: false,
            error: "Il tuo account è stato eliminato o modificato. Effettua nuovamente il login."
        });
    }
    request.user = rows[0];
}

async function verificaAdmin(request, reply) {
    if (!request.user.isAdmin) {
        return reply.code(403).send({ success: false, error: "Accesso riservato agli amministratori."});
    }
}

const soloUtenti = { preHandler: verificaTokenJWT };
const soloAdmin = { preHandler: [verificaTokenJWT, verificaAdmin] };

async function creaUtente({ username, email, password, isAdmin = false }) {
    const { rows } = await db.query(
        `INSERT INTO utenti (username, email, password_hash, is_admin) VALUES ($1, $2, $3, $4)
         RETURNING id, username, email, is_admin AS "isAdmin"`,
        [username, email, await creaHash(password), Boolean(isAdmin)]
    );
    return rows[0];
}

// --- ROTTE AUTENTICAZIONE & REGISTRAZIONE ---
fastify.post('/api/registrazione', async (request) => {
    const { username, email, password } = request.body || {};
    if (!username || !email || !password) throw errore(400, "Tutti i campi sono obbligatori.");

    await creaUtente({ username, email, password });
    return { success: true, message: "Registrazione completata con successo."};
});

fastify.post('/api/login', async (request) => {
    const { email, password } = request.body || {};
    if (!email || !password) throw errore(400, "Inserisci email e password.");

    const { rows } = await db.query('SELECT * FROM utenti WHERE LOWER(email) = LOWER($1)', [email]);
    const trovato = rows[0];
    if (!trovato || !await verificaPassword(password, trovato.password_hash)) {
        throw errore(401, "Credenziali non valide o errate.");
    }

    if (eVecchioHash(trovato.password_hash)) {
        await db.query('UPDATE utenti SET password_hash = $1 WHERE id = $2', [await creaHash(password), trovato.id]);
    }

    const utente = { id: trovato.id, username: trovato.username, email: trovato.email, isAdmin: trovato.is_admin };
    return { success: true, token: fastify.jwt.sign(utente), utente };
});

// --- ROTTE PRODOTTI ---
const COLONNE_PRODOTTO = 'id, nome, prezzo, descrizione, magazzino, immagine';

fastify.get('/api/prodotti', async () => {
    const { rows } = await db.query(`SELECT ${COLONNE_PRODOTTO} FROM prodotti ORDER BY id`);
    return rows;
});

fastify.post('/api/prodotti', soloAdmin, async (request) => {
    const { nome, prezzo, descrizione, magazzino, immagine } = request.body || {};
    if (!nome || prezzo === undefined || !descrizione || magazzino === undefined) {
        throw errore(400, "Tutti i campi sono obbligatori.");
    }

    const { rows } = await db.query(
        `INSERT INTO prodotti (nome, prezzo, descrizione, magazzino, immagine) VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLONNE_PRODOTTO}`,
        [nome, prezzo, descrizione, magazzino, scegliImmagine(immagine)]
    );
    return { success: true, prodotto: rows[0] };
});

fastify.put('/api/prodotti/:id', soloAdmin, async (request) => {
    const { nome, prezzo, descrizione, magazzino, immagine } = request.body || {};

    const { rows } = await db.query(
        `UPDATE prodotti SET
            nome = COALESCE($2, nome),
            prezzo = COALESCE($3, prezzo),
            descrizione = COALESCE($4, descrizione),
            magazzino = COALESCE($5, magazzino),
            immagine = COALESCE($6, immagine)
         WHERE id = $1 RETURNING ${COLONNE_PRODOTTO}`,
        [leggiId(request.params.id), nome || null, prezzo ?? null, descrizione || null, magazzino ?? null,
            immagine === undefined ? null : scegliImmagine(immagine)]
    );
    if (rows.length === 0) throw errore(404, "Prodotto non trovato.");
    return { success: true, prodotto: rows[0] };
});

fastify.delete('/api/prodotti/:id', soloAdmin, async (request) => {
    const { rowCount } = await db.query('DELETE FROM prodotti WHERE id = $1', [leggiId(request.params.id)]);
    if (rowCount === 0) throw errore(404, "Prodotto non trovato.");
    return { success: true };
});

// --- ROTTE CARRELLO ---
fastify.get('/api/carrello', soloUtenti, async (request) => {
    const { rows } = await db.query(
        `SELECT p.id AS "idProdotto", p.nome, p.prezzo, p.immagine
         FROM carrello c JOIN prodotti p ON p.id = c.prodotto_id
         WHERE c.utente_id = $1 ORDER BY c.id`,
        [request.user.id]
    );
    return rows;
});

fastify.post('/api/carrello', soloUtenti, async (request) => {
    const id = leggiId(request.body?.idProdotto);
    const { rows } = await db.query('SELECT nome, magazzino FROM prodotti WHERE id = $1', [id]);
    if (rows.length === 0) throw errore(404, "Prodotto non trovato.");
    if (rows[0].magazzino <= 0) throw errore(400, `Il prodotto "${rows[0].nome}" è esaurito.`);

    await db.query('INSERT INTO carrello (utente_id, prodotto_id) VALUES ($1, $2)', [request.user.id, id]);
    return { success: true };
});

fastify.delete('/api/carrello/:idProdotto', soloUtenti, async (request) => {
    const { rowCount } = await db.query(
        `DELETE FROM carrello WHERE id =
            (SELECT id FROM carrello WHERE utente_id = $1 AND prodotto_id = $2 LIMIT 1)`,
        [request.user.id, leggiId(request.params.idProdotto)]
    );
    if (rowCount === 0) throw errore(404, "Elemento non trovato.");
    return { success: true };
});

// --- ROTTE ORDINI ---
async function leggiOrdini(condizione = '', valori = []) {
    const { rows } = await db.query(
        `SELECT o.id, o.email_cliente AS "emailUtente", o.totale, o.data, o.stato,
                COALESCE(
                    json_agg(json_strip_nulls(json_build_object('idProdotto', r.prodotto_id, 'nome', r.nome, 'prezzo', r.prezzo)) ORDER BY r.id)
                    FILTER (WHERE r.id IS NOT NULL), '[]'
                ) AS prodotti
         FROM ordini o LEFT JOIN righe_ordine r ON r.ordine_id = o.id
         ${condizione}
         GROUP BY o.id ORDER BY o.id`,
        valori
    );
    return rows;
}

async function inserisciOrdine(client, { email, totale, stato, righe }) {
    const { rows } = await client.query(
        `INSERT INTO ordini (utente_id, email_cliente, totale, stato)
         VALUES ((SELECT id FROM utenti WHERE LOWER(email) = LOWER($1)), $1, $2, $3) RETURNING id`,
        [email, totale, stato || 'In lavorazione']
    );
    await inserisciRighe(client, rows[0].id, righe);
    return rows[0].id;
}

async function inserisciRighe(client, idOrdine, righe) {
    for (const riga of righe) {
        const voce = typeof riga === 'string' ? { nome: riga } : riga;
        await client.query(
            `INSERT INTO righe_ordine (ordine_id, prodotto_id, nome, prezzo)
             VALUES ($1, (SELECT id FROM prodotti WHERE id = $2), $3, $4)`,
            [idOrdine, voce.idProdotto ?? null, voce.nome, voce.prezzo ?? null]
        );
    }
}

fastify.get('/api/ordini-admin', soloAdmin, async () => leggiOrdini());

fastify.get('/api/ordini', soloUtenti, async (request) => leggiOrdini('WHERE o.utente_id = $1', [request.user.id]));

fastify.post('/api/ordini/checkout', soloUtenti, async (request) => {
    const idOrdine = await db.transazione(async client => {
        const { rows: articoli } = await client.query(
            `DELETE FROM carrello c USING prodotti p
             WHERE c.utente_id = $1 AND p.id = c.prodotto_id
             RETURNING p.id AS "idProdotto", p.nome, p.prezzo`,
            [request.user.id]
        );
        if (articoli.length === 0) throw errore(400, "Il carrello è vuoto.");

        articoli.sort((a, b) => a.idProdotto - b.idProdotto);
        for (const articolo of articoli) {
            const { rowCount } = await client.query(
                'UPDATE prodotti SET magazzino = magazzino - 1 WHERE id = $1 AND magazzino > 0',
                [articolo.idProdotto]
            );
            if (rowCount === 0) throw errore(400, `Il prodotto "${articolo.nome}" è esaurito.`);
        }

        const centesimi = articoli.reduce((somma, a) => somma + Math.round(a.prezzo * 100), 0);
        return inserisciOrdine(client, { email: request.user.email, totale: centesimi / 100, righe: articoli });
    });

    return { success: true, message: "Acquisto completato con successo!", ordineId: idOrdine };
});

fastify.post('/api/ordini', soloAdmin, async (request) => {
    const { emailUtente, prodotti, totale, stato } = request.body || {};
    if (!emailUtente || !Array.isArray(prodotti) || prodotti.length === 0) {
        throw errore(400, "Dati ordine non validi.");
    }

    const idOrdine = await db.transazione(client =>
        inserisciOrdine(client, { email: emailUtente, totale: Number(totale) || 0, stato, righe: prodotti }));

    return { success: true, message: "Ordine effettuato con successo!", ordineId: idOrdine };
});

fastify.put('/api/ordini/:id', soloAdmin, async (request) => {
    const id = leggiId(request.params.id);
    const { emailUtente, prodotti, totale, stato } = request.body || {};

    await db.transazione(async client => {
        const { rowCount } = await client.query(
            `UPDATE ordini SET
                email_cliente = COALESCE($2, email_cliente),
                utente_id = CASE WHEN $2::text IS NULL THEN utente_id
                                 ELSE (SELECT id FROM utenti WHERE LOWER(email) = LOWER($2)) END,
                totale = COALESCE($3, totale),
                stato = COALESCE($4, stato)
             WHERE id = $1`,
            [id, emailUtente || null, totale ?? null, stato || null]
        );
        if (rowCount === 0) throw errore(404, "Ordine non trovato.");

        if (prodotti) {
            await client.query('DELETE FROM righe_ordine WHERE ordine_id = $1', [id]);
            await inserisciRighe(client, id, Array.isArray(prodotti) ? prodotti : [prodotti]);
        }
    });

    const [ordine] = await leggiOrdini('WHERE o.id = $1', [id]);
    return { success: true, ordine };
});

fastify.delete('/api/ordini/:id', soloAdmin, async (request) => {
    const { rowCount } = await db.query('DELETE FROM ordini WHERE id = $1', [leggiId(request.params.id)]);
    if (rowCount === 0) throw errore(404, "Ordine non trovato.");
    return { success: true };
});

// --- ROTTE UTENTI ---
fastify.get('/api/utenti', soloAdmin, async () => {
    const { rows } = await db.query('SELECT id, username, email, is_admin AS "isAdmin" FROM utenti ORDER BY id');
    return rows;
});

fastify.post('/api/utenti', soloAdmin, async (request) => {
    const { username, email, password } = request.body || {};
    if (!username || !email || !password) throw errore(400, "Username, email e password sono obbligatori.");

    return { success: true, utente: await creaUtente(request.body) };
});

fastify.put('/api/utenti/:id', soloAdmin, async (request) => {
    const id = leggiId(request.params.id);
    const { username, email, password, isAdmin } = request.body || {};
    if (id === 1 && isAdmin === false) throw errore(400, "L'account Admin principale deve restare amministratore.");

    const { rowCount } = await db.query(
        `UPDATE utenti SET
            username = COALESCE($2, username),
            email = COALESCE($3, email),
            password_hash = COALESCE($4, password_hash),
            is_admin = COALESCE($5, is_admin)
         WHERE id = $1`,
        [id, username || null, email || null, password ? await creaHash(password) : null, isAdmin ?? null]
    );
    if (rowCount === 0) throw errore(404, "Utente non trovato.");
    return { success: true, message: "Utente aggiornato con successo."};
});

fastify.delete('/api/utenti/:id', soloAdmin, async (request) => {
    const id = leggiId(request.params.id);
    if (id === 1) throw errore(400, "Non puoi eliminare l'account Admin principale!");

    const { rowCount } = await db.query('DELETE FROM utenti WHERE id = $1', [id]);
    if (rowCount === 0) throw errore(404, "Utente non trovato.");
    return { success: true, message: "Utente eliminato." };
});

const start = async () => {
    try {
        await fastify.listen({ port: 3000 });
        console.log("Server in ascolto su http://localhost:3000");
    } catch (err) {
        if (err.code === 'ECONNREFUSED' || err.errors?.some(e => e.code === 'ECONNREFUSED')) {
            console.error("Database non raggiungibile: apri Docker Desktop e lancia \"docker compose up -d\".");
        } else {
            console.error(err);
        }
        process.exit(1);
    }
};
if (require.main === module) start();

module.exports = fastify;

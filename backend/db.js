const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');
const { creaHash } = require('./password');

types.setTypeParser(types.builtins.NUMERIC, Number);

const CARTELLA_DATI = process.env.CARTELLA_DATI || __dirname;
const SCHEMA = process.env.DB_SCHEMA || 'public';

const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgres://ecommerce:ecommerce@localhost:5432/ecommerce',
    options: `-c search_path=${SCHEMA}`
});

const query = (testo, valori) => pool.query(testo, valori);
const chiudi = () => pool.end();

async function transazione(operazioni) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const risultato = await operazioni(client);
        await client.query('COMMIT');
        return risultato;
    } catch (errore) {
        await client.query('ROLLBACK');
        throw errore;
    } finally {
        client.release();
    }
}

function leggiJSON(nome) {
    const file = path.join(CARTELLA_DATI, nome);
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

const PRODOTTI_INIZIALI = [
    { id: 1, nome: 'Tastiera meccanica', prezzo: 89.99, descrizione: 'Interruttori silenziosi, layout italiano.', magazzino: 10, immagine: 'tastiera' },
    { id: 2, nome: 'Mouse senza filo', prezzo: 49.99, descrizione: 'Leggero, batteria fino a 70 giorni.', magazzino: 15, immagine: 'mouse' },
    { id: 3, nome: 'Cuffie chiuse', prezzo: 249.99, descrizione: 'Cuscinetti morbidi e microfono staccabile.', magazzino: 5, immagine: 'cuffie' },
    { id: 4, nome: 'Cassa da scrivania', prezzo: 23.99, descrizione: 'Bluetooth, con bassi che si sentono.', magazzino: 8, immagine: 'cassa' }
];

async function riempiSeVuoto(client) {
    const { rows } = await client.query('SELECT COUNT(*)::int AS quanti FROM utenti');
    if (rows[0].quanti > 0) return;

    const utenti = leggiJSON('utenti.json') || [
        { id: 1, username: 'Admin', email: 'admin@ecommerce.it', password: await creaHash('123'), isAdmin: true }
    ];
    for (const u of utenti) {
        await client.query(
            'INSERT INTO utenti (id, username, email, password_hash, is_admin) VALUES ($1, $2, $3, $4, $5)',
            [u.id, u.username, u.email, u.password, u.isAdmin]
        );
    }

    for (const p of leggiJSON('prodotti.json') || PRODOTTI_INIZIALI) {
        await client.query(
            'INSERT INTO prodotti (id, nome, descrizione, prezzo, magazzino, immagine) VALUES ($1, $2, $3, $4, $5, $6)',
            [p.id, p.nome, p.descrizione || '', p.prezzo, p.magazzino, p.immagine || 'generico']
        );
    }

    for (const o of leggiJSON('ordini.json') || []) {
        await client.query(
            `INSERT INTO ordini (id, utente_id, email_cliente, totale, data, stato)
             VALUES ($1, (SELECT id FROM utenti WHERE LOWER(email) = LOWER($2)), $2, $3, $4, $5)`,
            [o.id, o.emailUtente, o.totale, o.data, o.stato || 'In lavorazione']
        );
        for (const riga of o.prodotti) {
            const voce = typeof riga === 'string' ? { nome: riga } : riga;
            await client.query(
                `INSERT INTO righe_ordine (ordine_id, prodotto_id, nome, prezzo)
                 VALUES ($1, (SELECT id FROM prodotti WHERE id = $2), $3, $4)`,
                [o.id, parseInt(voce.idProdotto) || null, voce.nome, voce.prezzo ?? null]
            );
        }
    }

    for (const c of leggiJSON('carrelli.json') || []) {
        await client.query(
            `INSERT INTO carrello (utente_id, prodotto_id)
             SELECT u.id, p.id FROM utenti u, prodotti p WHERE u.email = $1 AND p.id = $2`,
            [c.emailUtente, c.idProdotto]
        );
    }

    for (const tabella of ['utenti', 'prodotti', 'ordini']) {
        await client.query(
            `SELECT setval(pg_get_serial_sequence('${tabella}', 'id'), COALESCE(MAX(id), 0) + 1, false) FROM ${tabella}`
        );
    }
}

async function inizializza() {
    await query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`);
    await query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
    await transazione(riempiSeVuoto);
}

module.exports = { query, transazione, inizializza, chiudi };

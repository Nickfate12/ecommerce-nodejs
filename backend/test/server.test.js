const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.CARTELLA_DATI = fs.mkdtempSync(path.join(os.tmpdir(), 'ecommerce-test-'));
const app = require('../server');

const VECCHIO_SEGRETO = 'eij48hur59]80eu5rdsjjw43e9uwjekszcr4u[20389tvhgyn5g';

async function richiesta(method, url, token, payload) {
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    const risposta = await app.inject({ method, url, headers, payload });
    return { codice: risposta.statusCode, dati: risposta.json() };
}

async function login(email, password) {
    return (await richiesta('POST', '/api/login', null, { email, password })).dati;
}

async function nuovoCliente(nome) {
    const email = `${nome}@test.it`;
    await richiesta('POST', '/api/registrazione', null, { username: nome, email, password: 'password' });
    const { token, utente } = await login(email, 'password');
    return { token, utente, email };
}

let admin;
test.before(async () => {
    await app.ready();
    admin = (await login('admin@ecommerce.it', '123')).token;
});
test.after(async () => {
    await app.close();
    fs.rmSync(process.env.CARTELLA_DATI, { recursive: true, force: true });
});

test('il login restituisce l\'id dell\'utente', async () => {
    const { utente } = await login('admin@ecommerce.it', '123');
    assert.strictEqual(utente.id, 1);
});

test('un cliente non può usare le rotte da amministratore', async () => {
    const { token, utente } = await nuovoCliente('curioso');
    const rotte = [
        ['POST', '/api/prodotti', { nome: 'x', prezzo: 1, descrizione: 'x', magazzino: 1 }],
        ['PUT', '/api/prodotti/999', { prezzo: 0 }],
        ['DELETE', '/api/prodotti/999'],
        ['GET', '/api/ordini-admin'],
        ['POST', '/api/ordini', { prodotti: ['x'], totale: 1 }],
        ['PUT', '/api/ordini/999', { stato: 'Spedito' }],
        ['DELETE', '/api/ordini/999'],
        ['GET', '/api/utenti'],
        ['POST', '/api/utenti', { username: 'x', email: 'x@x.it', password: 'x', isAdmin: true }],
        ['PUT', `/api/utenti/${utente.id}`, { isAdmin: true }],
        ['DELETE', '/api/utenti/999']
    ];
    for (const [method, url, payload] of rotte) {
        const { codice } = await richiesta(method, url, token, payload);
        assert.strictEqual(codice, 403, `${method} ${url}`);
    }
});

test('un admin declassato perde subito i permessi', async () => {
    const socio = await nuovoCliente('socio');
    await richiesta('PUT', `/api/utenti/${socio.utente.id}`, admin, { isAdmin: true });
    const { token } = await login(socio.email, 'password');
    await richiesta('PUT', `/api/utenti/${socio.utente.id}`, admin, { isAdmin: false });
    assert.strictEqual((await richiesta('GET', '/api/utenti', token)).codice, 403);
});

test('l\'account admin principale resta amministratore', async () => {
    const { codice } = await richiesta('PUT', '/api/utenti/1', admin, { isAdmin: false });
    assert.strictEqual(codice, 400);
    await richiesta('PUT', '/api/utenti/1', admin, { isAdmin: true });
});

test('un token firmato con il vecchio segreto pubblicato viene rifiutato', async () => {
    const { createSigner } = require('fast-jwt');
    const falso = createSigner({ key: VECCHIO_SEGRETO })({ id: 1, email: 'admin@ecommerce.it', isAdmin: true });
    assert.strictEqual((await richiesta('GET', '/api/utenti', falso)).codice, 401);
});

test('il carrello richiede il login', async () => {
    assert.strictEqual((await richiesta('GET', '/api/carrello')).codice, 401);
    assert.strictEqual((await richiesta('POST', '/api/carrello', null, { idProdotto: 1 })).codice, 401);
});

test('il carrello usa i prezzi del catalogo, si svuota un pezzo alla volta ed è salvato su file', async () => {
    const { token } = await nuovoCliente('compratore');
    await richiesta('POST', '/api/carrello', token, { idProdotto: 1, prezzo: 0.01 });
    await richiesta('POST', '/api/carrello', token, { idProdotto: 2 });

    const carrello = (await richiesta('GET', '/api/carrello', token)).dati;
    assert.deepStrictEqual(carrello.map(p => [p.idProdotto, p.prezzo]), [[1, 89.99], [2, 49.99]]);
    assert.ok(fs.existsSync(path.join(process.env.CARTELLA_DATI, 'carrelli.json')));

    assert.strictEqual((await richiesta('DELETE', '/api/carrello/1', token)).codice, 200);
    const rimasto = (await richiesta('GET', '/api/carrello', token)).dati;
    assert.deepStrictEqual(rimasto.map(p => p.idProdotto), [2]);
});

test('il checkout crea l\'ordine, scala il magazzino e svuota il carrello', async () => {
    const { token } = await nuovoCliente('cassa');
    const magazzino = async () => (await richiesta('GET', '/api/prodotti')).dati.find(p => p.id === 3).magazzino;
    const prima = await magazzino();
    await richiesta('POST', '/api/carrello', token, { idProdotto: 3 });

    assert.strictEqual((await richiesta('POST', '/api/ordini/checkout', token, {})).codice, 200);

    assert.strictEqual(await magazzino(), prima - 1);
    assert.strictEqual((await richiesta('GET', '/api/ordini', token)).dati[0].totale, 249.99);
    assert.deepStrictEqual((await richiesta('GET', '/api/carrello', token)).dati, []);
});

test('l\'ordine manuale rispetta email e stato scelti e salva i prodotti come oggetti', async () => {
    await richiesta('POST', '/api/ordini', admin, {
        emailUtente: 'cliente@test.it', prodotti: ['Mouse'], totale: 10, stato: 'Spedito'
    });
    const ordine = (await richiesta('GET', '/api/ordini-admin', admin)).dati.at(-1);
    assert.strictEqual(ordine.emailUtente, 'cliente@test.it');
    assert.strictEqual(ordine.stato, 'Spedito');
    assert.deepStrictEqual(ordine.prodotti, [{ nome: 'Mouse' }]);
});

test('il prodotto salva l\'immagine scelta e rifiuta valori sconosciuti', async () => {
    const base = { nome: 'Cuffie', prezzo: 10, descrizione: 'x', magazzino: 1 };
    const scelta = await richiesta('POST', '/api/prodotti', admin, { ...base, immagine: 'cuffie' });
    assert.strictEqual(scelta.dati.prodotto.immagine, 'cuffie');

    const id = scelta.dati.prodotto.id;
    const cambiata = await richiesta('PUT', `/api/prodotti/${id}`, admin, { immagine: '"><script>' });
    assert.strictEqual(cambiata.dati.prodotto.immagine, 'generico');
});

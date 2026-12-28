const fastify = require('fastify')({ logger: require.main === module });
const cors = require('@fastify/cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

fastify.register(cors, { 
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
});

const CARTELLA_DATI = process.env.CARTELLA_DATI || __dirname;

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

const FILE_DATABASE_PRODOTTI = path.join(CARTELLA_DATI, 'prodotti.json');
const FILE_DATABASE_ORDINI = path.join(CARTELLA_DATI, 'ordini.json');
const FILE_DATABASE_UTENTI = path.join(CARTELLA_DATI, 'utenti.json');
const FILE_DATABASE_CARRELLI = path.join(CARTELLA_DATI, 'carrelli.json');


async function verificaTokenJWT(request, reply) {
    try {
        await request.jwtVerify();
    } catch (err) {
        return reply.code(401).send({ success: false, error: "Token non valido o scaduto. Effettua nuovamente il login."});
    }

    const utente = leggiUtentiDaFile().find(u => u.id === request.user.id && u.email === request.user.email);
    if (!utente) {
        return reply.code(401).send({
            success: false,
            error: "Il tuo account è stato eliminato o modificato. Effettua nuovamente il login."
        });
    }
    request.user = { id: utente.id, username: utente.username, email: utente.email, isAdmin: utente.isAdmin };
}

async function verificaAdmin(request, reply) {
    if (!request.user.isAdmin) {
        return reply.code(403).send({ success: false, error: "Accesso riservato agli amministratori."});
    }
}

const soloAdmin = { preHandler: [verificaTokenJWT, verificaAdmin] };

function leggiUtentiDaFile() {
    try {
        if(!fs.existsSync(FILE_DATABASE_UTENTI)) {
            const adminDefault = [
                {
                    id: 1,
                    username: "Admin",
                    email: "admin@ecommerce.it",
                    password: cifraPassword("123"),
                    isAdmin: true
                }
            ];
            fs.writeFileSync(FILE_DATABASE_UTENTI, JSON.stringify(adminDefault, null, 2), 'utf8');
            return adminDefault;
        }
        const datiGrezzi = fs.readFileSync(FILE_DATABASE_UTENTI, 'utf8');
        return JSON.parse(datiGrezzi);
    } catch (error) {
        console.error("Errore nella lettura del database utenti JSON:", error);
        return [];
    }
}

function salvaUtentiSuFile(nuoviUtenti) {
    try {
        fs.writeFileSync(FILE_DATABASE_UTENTI, JSON.stringify(nuoviUtenti, null, 2), 'utf8');
    } catch (error) {
        console.error("Errore nel salvataggio del database utenti JSON:", error);
    }
}

function cifraPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

function leggiOrdiniDaFile() {
    try {
        if (!fs.existsSync(FILE_DATABASE_ORDINI)) {
            fs.writeFileSync(FILE_DATABASE_ORDINI, JSON.stringify([], null, 2), 'utf8');
            return [];
        }
        const datiGrezzi = fs.readFileSync(FILE_DATABASE_ORDINI, 'utf8');
        return JSON.parse(datiGrezzi);
    } catch (error) {
        console.error("Errore nella lettura del database ordini JSON:", error);
        return [];
    }
}

function salvaOrdiniSuFile(nuoviOrdini) {
    try {
        fs.writeFileSync(FILE_DATABASE_ORDINI, JSON.stringify(nuoviOrdini, null, 2), 'utf8');
    } catch (error) {
        console.error("Errore nel salvataggio del database ordini JSON:", error);
    }
}

function leggiProdottiDaFile() {
    try {
        if (!fs.existsSync(FILE_DATABASE_PRODOTTI)) {
            const prodottiIniziali = [
                { id: 1, nome: "Tastiera meccanica", prezzo: 89.99, descrizione: "Interruttori silenziosi, layout italiano.", magazzino: 10, immagine: "tastiera" },
                { id: 2, nome: "Mouse senza filo", prezzo: 49.99, descrizione: "Leggero, batteria fino a 70 giorni.", magazzino: 15, immagine: "mouse" },
                { id: 3, nome: "Cuffie chiuse", prezzo: 249.99, descrizione: "Cuscinetti morbidi e microfono staccabile.", magazzino: 5, immagine: "cuffie" },
                { id: 4, nome: "Cassa da scrivania", prezzo: 23.99, descrizione: "Bluetooth, con bassi che si sentono.", magazzino: 8, immagine: "cassa" }
            ];
            fs.writeFileSync(FILE_DATABASE_PRODOTTI, JSON.stringify(prodottiIniziali, null, 2), 'utf8');
            return prodottiIniziali;
        }
        const datiGrezzi = fs.readFileSync(FILE_DATABASE_PRODOTTI, 'utf8');
        return JSON.parse(datiGrezzi);
    } catch (error) {
        console.error("Errore nella lettura del database JSON:", error);
        return [];
    }
}

function salvaProdottiSuFile(nuoviProdotti) {
    try {
        fs.writeFileSync(FILE_DATABASE_PRODOTTI, JSON.stringify(nuoviProdotti, null, 2), 'utf8');
    } catch (error) {
        console.error("Errore nel salvataggio del database JSON:", error);
    }
}

function leggiCarrelliDaFile() {
    try {
        if (!fs.existsSync(FILE_DATABASE_CARRELLI)) return [];
        return JSON.parse(fs.readFileSync(FILE_DATABASE_CARRELLI, 'utf8'));
    } catch (error) {
        console.error("Errore nella lettura del database carrelli JSON:", error);
        return [];
    }
}

function salvaCarrelliSuFile(carrelli) {
    try {
        fs.writeFileSync(FILE_DATABASE_CARRELLI, JSON.stringify(carrelli, null, 2), 'utf8');
    } catch (error) {
        console.error("Errore nel salvataggio del database carrelli JSON:", error);
    }
}

const IMMAGINI = ['tastiera', 'mouse', 'cuffie', 'cassa', 'generico'];

function scegliImmagine(immagine) {
    return IMMAGINI.includes(immagine) ? immagine : 'generico';
}

function normalizzaProdotti(prodotti) {
    const lista = Array.isArray(prodotti) ? prodotti : [prodotti];
    return lista.map(p => typeof p === 'string' ? { nome: p } : p);
}

// --- ROTTE AUTENTICAZIONE & REGISTRAZIONE ---
fastify.post('/api/registrazione', async (request, reply) => {
    try {
        const { username, email, password } = request.body;

        if (!username || !email || !password) {
            return reply.code(400).send({ success: false, error: "Tutti i campi sono obbligatori."});
        }

        const utenti = leggiUtentiDaFile();

        const emailEsistente = utenti.some(u => u.email.toLowerCase() === email.toLowerCase());
        if (emailEsistente) {
            return reply.code(400).send({ success: false, error: "Questa email è già registrata."});
        }

        const nuovoId = utenti.length > 0 ? Math.max(...utenti.map(u => u.id)) + 1 : 1;

        const nuovoUtente = {
            id: nuovoId,
            username: username,
            email: email,
            password: cifraPassword(password),
            isAdmin: false
        }

        utenti.push(nuovoUtente);
        salvaUtentiSuFile(utenti);

        return { success: true, message: "Registrazione completata con successo."};
    } catch (error) {
        console.error("Errore durante la registrazione:", error)
        return reply.code(500).send({ success: false, error: "Errore nel server." });
    }
});

fastify.post('/api/login', async (request, reply) => {
    try {
        const { email,password } = request.body;

        if (!email || !password) {
            return reply.code(400).send({ success: false, error: "Inserisci email e password."});
        }

        const utenti = leggiUtentiDaFile();
        const passwordCifrata = cifraPassword(password);
        const utenteTrovato = utenti.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === passwordCifrata);
        
        if (!utenteTrovato) {
            return reply.code(401).send({ success: false, error: "Credenziali non valide o errate."});
        }

        const token = fastify.jwt.sign({
            id: utenteTrovato.id,
            username: utenteTrovato.username,
            email: utenteTrovato.email,
            isAdmin: utenteTrovato.isAdmin
        });

        return {
            success: true,
            token: token,
            utente: {
                id: utenteTrovato.id,
                username: utenteTrovato.username,
                email: utenteTrovato.email,
                isAdmin: utenteTrovato.isAdmin
            }
        };
    } catch (error) {
        console.log("Errore durante il login:", error)
        return reply.code(500).send({ success: false, error: "Errore interno del server durante il login." });
    }
});

// --- GET: Leggi i prodotti ---
fastify.get('/api/prodotti', async (request, reply) => {
    return leggiProdottiDaFile();
});

// --- POST: Aggiungi un prodotto ---
fastify.post('/api/prodotti', soloAdmin, async (request, reply) => {
    try {
        const { nome, prezzo, descrizione, magazzino, immagine } = request.body;

        if (!nome || prezzo == undefined || !descrizione || magazzino === undefined) {
            return reply.code(400).send({ success: false, error: "Tutti i campi sono obbligatori."});
        }

        const GuideAttuali = leggiProdottiDaFile();

        const nuovoProdotto = {
            id: GuideAttuali.length > 0 ? Math.max(...GuideAttuali.map(p => p.id)) + 1 : 1,
            nome: nome,
            prezzo: parseFloat(prezzo),
            descrizione: descrizione,
            magazzino: parseInt(magazzino),
            immagine: scegliImmagine(immagine)
        };

        GuideAttuali.push(nuovoProdotto);
        salvaProdottiSuFile(GuideAttuali);

        return { success: true, prodotto: nuovoProdotto };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore nell'aggiunta del prodotto."});
    }
});

// --- PUT: Modifica un prodotto ---
fastify.put('/api/prodotti/:id', soloAdmin, async (request, reply) => {
    try {
        const { id } = request.params;
        const { nome, prezzo, descrizione, magazzino, immagine } = request.body;

        const prodottiAttuali = leggiProdottiDaFile();
        const prodotto = prodottiAttuali.find(p => p.id === parseInt(id));
        if (!prodotto) {
            return reply.code(404).send({ success: false, error: "Prodotto non trovato." });
        }

        if (nome) prodotto.nome = nome;
        if (prezzo !== undefined) prodotto.prezzo = parseFloat(prezzo);
        if (descrizione) prodotto.descrizione = descrizione;
        if (magazzino !== undefined) prodotto.magazzino = parseInt(magazzino);
        if (immagine !== undefined) prodotto.immagine = scegliImmagine(immagine);

        salvaProdottiSuFile(prodottiAttuali);

        return { success: true, prodotto };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante la modifica." });
    }
});

// --- DELETE: Elimina un prodotto ---
fastify.delete('/api/prodotti/:id', soloAdmin, async (request, reply) => {
    try {
        const { id } = request.params;
        const prodottiAttuali = leggiProdottiDaFile();
        const indice = prodottiAttuali.findIndex(p => p.id === parseInt(id));

        if (indice === -1) {
            return reply.code(404).send({ success: false, error: "Prodotto non trovato." });
        }

        prodottiAttuali.splice(indice, 1);
        salvaProdottiSuFile(prodottiAttuali);

        return { success: true };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante l'eliminazione." });
    }
});

// --- ROTTE CARRELLO ---
fastify.get('/api/carrello', { preHandler: verificaTokenJWT }, async (request) => {
    const catalogo = leggiProdottiDaFile();
    return leggiCarrelliDaFile()
        .filter(item => item.emailUtente === request.user.email)
        .flatMap(item => {
            const prodotto = catalogo.find(p => p.id === item.idProdotto);
            return prodotto ? [{ idProdotto: prodotto.id, nome: prodotto.nome, prezzo: prodotto.prezzo, immagine: prodotto.immagine }] : [];
        });
});

fastify.post('/api/carrello', { preHandler: verificaTokenJWT }, async (request, reply) => {
    const idProdotto = parseInt(request.body?.idProdotto);
    const prodotto = leggiProdottiDaFile().find(p => p.id === idProdotto);

    if (!prodotto) {
        return reply.code(404).send({ success: false, error: "Prodotto non trovato." });
    }
    if (prodotto.magazzino <= 0) {
        return reply.code(400).send({ success: false, error: `Il prodotto "${prodotto.nome}" è esaurito.` });
    }

    const carrelli = leggiCarrelliDaFile();
    carrelli.push({ emailUtente: request.user.email, idProdotto });
    salvaCarrelliSuFile(carrelli);
    return { success: true };
});

fastify.delete('/api/carrello/:idProdotto', { preHandler: verificaTokenJWT }, async (request, reply) => {
    const idProdotto = parseInt(request.params.idProdotto);
    const carrelli = leggiCarrelliDaFile();
    const indice = carrelli.findIndex(item => item.emailUtente === request.user.email && item.idProdotto === idProdotto);

    if (indice === -1) {
        return reply.code(404).send({ success: false, error: "Elemento non trovato." });
    }

    carrelli.splice(indice, 1);
    salvaCarrelliSuFile(carrelli);
    return { success: true };
});

// --- ROTTA ORDINI ADMIN ---
fastify.get('/api/ordini-admin', soloAdmin, async (request, reply) => {
    try {
        return leggiOrdiniDaFile();
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante il recupero degli ordini admin."});
    }
});

// --- ROTTE ORDINI ---
fastify.get('/api/ordini', { preHandler: verificaTokenJWT }, async (request, reply) => {
    try {
        const ordini = leggiOrdiniDaFile();
        const utenteLoggato = request.user;
        const ordiniPersonali = ordini.filter(o => o.emailUtente.toLowerCase() === utenteLoggato.email.toLowerCase());
        return ordiniPersonali;
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante il recupero degli ordini."});
    }
});

fastify.post('/api/ordini/checkout', { preHandler: verificaTokenJWT }, async (request, reply) => {
    try {
        const ordini = leggiOrdiniDaFile();
        const prodottiCatalogo = leggiProdottiDaFile();
        const utenteLoggato = request.user; 

        const carrelli = leggiCarrelliDaFile();
        const elementiCarrello = carrelli.filter(item => item.emailUtente === utenteLoggato.email);

        if (elementiCarrello.length === 0) {
            return reply.code(400).send({ success: false, error: "Il carrello è vuoto." });
        }

        let totaleOrdine = 0;
        const prodottiStrutturati = [];

        for (const item of elementiCarrello) {
            const prodottoInfo = prodottiCatalogo.find(p => p.id === item.idProdotto);
            
            if (!prodottoInfo) {
                return reply.code(400).send({ success: false, error: "Un prodotto nel carrello non è più in vendita." });
            }

            if (prodottoInfo.magazzino <= 0) {
                return reply.code(400).send({ success: false, error: `Il prodotto "${prodottoInfo.nome}" è esaurito.` });
            }

            prodottoInfo.magazzino -= 1;
            totaleOrdine += parseFloat(prodottoInfo.prezzo);

            prodottiStrutturati.push({
                idProdotto: item.idProdotto,
                nome: prodottoInfo.nome,
                prezzo: parseFloat(prodottoInfo.prezzo)
            });
        }

        salvaProdottiSuFile(prodottiCatalogo);

        const nuovoOrdine = {
            id: ordini.length > 0 ? ordini[ordini.length - 1].id + 1 : 1,
            emailUtente: utenteLoggato.email,
            prodotti: prodottiStrutturati,
            totale: parseFloat(totaleOrdine.toFixed(2)),
            data: new Date().toISOString(),
            stato: "In lavorazione"
        };

        ordini.push(nuovoOrdine);
        salvaOrdiniSuFile(ordini);

        salvaCarrelliSuFile(carrelli.filter(item => item.emailUtente !== utenteLoggato.email));

        return { success: true, message: "Acquisto completato con successo!", ordineId: nuovoOrdine.id };
    } catch (error) {
        console.error("Errore nel checkout:", error);
        return reply.code(500).send({ success: false, error: "Errore interno durante il checkout." });
    }
});


fastify.post('/api/ordini', soloAdmin, async (request, reply) => {
    try {
        const ordini = leggiOrdiniDaFile();
        const { emailUtente, prodotti, totale, stato } = request.body;

        if (!emailUtente || !Array.isArray(prodotti) || prodotti.length === 0) {
            return reply.code(400).send({ success: false, error: "Dati ordine non validi." });
        }

        const nuovoOrdine = {
            id: ordini.length > 0 ? ordini[ordini.length - 1].id + 1 : 1,
            emailUtente,
            prodotti: normalizzaProdotti(prodotti),
            totale: parseFloat(totale) || 0,
            data: new Date().toISOString(),
            stato: stato || "In lavorazione"
        };

        ordini.push(nuovoOrdine);
        salvaOrdiniSuFile(ordini);

        return { success: true, message: "Ordine effettuato con successo!", ordineId: nuovoOrdine.id };
    } catch (error) {
        console.error(error);
        return reply.code(500).send({ success: false, error: "Errore durante il salvataggio dell'ordine." });
    }
});

fastify.put('/api/ordini/:id', soloAdmin, async (request, reply) => {
    try {
        const { id } = request.params;
        const { emailUtente, prodotti, totale, stato } = request.body;

        const ordiniAttuali = leggiOrdiniDaFile();
        const ordine = ordiniAttuali.find(o => o.id === parseInt(id));

        if (!ordine) {
            return reply.code(404).send({ success: false, error: "Ordine non trovato."});
        }

        if (emailUtente) ordine.emailUtente = emailUtente;
        if (prodotti) ordine.prodotti = normalizzaProdotti(prodotti);
        if (totale !== undefined) ordine.totale = parseFloat(totale);
        if (stato) ordine.stato = stato;

        salvaOrdiniSuFile(ordiniAttuali);

        return { success: true, ordine };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante la modifica dell'ordine."});
    }
});

fastify.delete('/api/ordini/:id', soloAdmin, async (request, reply) => {
    try {
        const { id } = request.params;
        const ordiniAttuali = leggiOrdiniDaFile();
        const indice = ordiniAttuali.findIndex(o => o.id === parseInt(id));

        if (indice === -1) {
            return reply.code(404).send({ success: false, error: "Ordine non trovato."});
        }

        ordiniAttuali.splice(indice, 1);
        salvaOrdiniSuFile(ordiniAttuali);

        return { success: true };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante l'eliminazione dell'ordine."});
    }
})


fastify.get('/api/utenti', soloAdmin, async (request, reply) => {
    try {
        const utenti = leggiUtentiDaFile();
        return utenti.map(u => ({
            id: u.id,
            username: u.username,
            email: u.email,
            isAdmin: u.isAdmin
        }));
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore nel recupero degli utenti."});
    }
})

fastify.post('/api/utenti', soloAdmin, async (request, reply) => {
    try {
        const { username, email, password, isAdmin } = request.body;

        if (!username || !email || !password ) {
            return reply.code(400).send({ success: false, error: "Username, email e password sono obbligatori."});
        }

        const utenti = leggiUtentiDaFile();

        const emailEsistente = utenti.some(u => u.email.toLowerCase() === email.toLowerCase());
        if (emailEsistente) {
            return reply.code(400).send({ success: false, error: "Email già registrata."});
        }

        const nuovoId = utenti.length > 0 ? Math.max(...utenti.map(u => u.id)) + 1 : 1;

        const nuovoUtente = {
            id: nuovoId,
            username,
            email,
            password: cifraPassword(password),
            isAdmin: isAdmin || false
        };

        utenti.push(nuovoUtente);
        salvaUtentiSuFile(utenti);

        return { success: true, utente: { id: nuovoId, username, email, isAdmin: nuovoUtente.isAdmin } };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore nella creazione dell'utente"});
    }
})

fastify.put('/api/utenti/:id', soloAdmin, async (request, reply) => {
    try {
        const { id } = request.params;
        const { username, email, password, isAdmin } = request.body;

        const utenti = leggiUtentiDaFile();
        const utente = utenti.find(u => u.id === parseInt(id));

        if (!utente) {
            return reply.code(404).send({ success: false, error: "Utente non trovato."});
        }

        if (email && email.toLowerCase() !== utente.email.toLowerCase()) {
            const emailEsistente = utenti.some(u => u.email.toLowerCase() === email.toLowerCase());
            if (emailEsistente) {
                return reply.code(400).send({ success: false, error: "Email già utilizzata da un altro utente."});
            }
            utente.email = email;
        }

        if (utente.id === 1 && isAdmin === false) {
            return reply.code(400).send({ success: false, error: "L'account Admin principale deve restare amministratore."});
        }

        if (username) utente.username = username;
                if (password) utente.password = cifraPassword(password);
        if (isAdmin !== undefined) utente.isAdmin = isAdmin;

        salvaUtentiSuFile(utenti);
        return { success: true, message: "Utente aggiornato con successo."};
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante la modifica dell'utente."});
    }
});

fastify.delete('/api/utenti/:id', soloAdmin, async (request, reply) => {
    try {
        const { id } = request.params;
        const utenti = leggiUtentiDaFile();
        const indice = utenti.findIndex(u => u.id === parseInt(id));

        if (indice === -1) {
            return reply.code(404).send({ success: false, error: "Utente non trovato."});
        }

        if (utenti[indice].id === 1) {
            return reply.code(400).send({ success: false, error: "Non puoi eliminare l'account Admin principale!"});
        }

        utenti.splice(indice, 1);
        salvaUtentiSuFile(utenti);

        return { success: true, message: "Utente eliminato." };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante l'eliminazione dell'utente"});
    }
});

leggiOrdiniDaFile();
leggiUtentiDaFile();

const start = async () => {
    try {
        await fastify.listen({ port: 3000 });
        console.log("Server in ascolto su http://localhost:3000");
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};
if (require.main === module) start();

module.exports = fastify;
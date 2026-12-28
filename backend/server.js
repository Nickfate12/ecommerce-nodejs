const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Configurazione CORS completa per sbloccare PUT e DELETE nel browser
fastify.register(cors, { 
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
});

fastify.register(require('@fastify/jwt'), {
    secret: 'eij48hur59]80eu5rdsjjw43e9uwjekszcr4u[20389tvhgyn5g'
})

const FILE_DATABASE_PRODOTTI = path.join(__dirname, 'prodotti.json');
const FILE_DATABASE_ORDINI = path.join(__dirname, 'ordini.json');
const FILE_DATABASE_UTENTI = path.join(__dirname, 'utenti.json');


async function verificaTokenJWT(request, reply) {
    try {
        // 1. Decodifica e valida la firma/scadenza del JWT
        await request.jwtVerify();

        // 2. Controllo sul file utenti.json per verificare che l'utente esista ancora
        const utenti = leggiUtentiDaFile();
        const utenteEsistente = utenti.find(u => u.id === request.user.id);

        if (!utenteEsistente) {
            return reply.code(401).send({ 
                success: false, 
                error: "Il tuo account è stato eliminato o non esiste più. Effettua nuovamente il login." 
            });
        }
    } catch (err) {
        return reply.code(401).send({ success: false, error: "Token non valido o scaduto. Effettua nuovamente il login."});
    }
}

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
                { id: 1, nome: "Prodotto Esempio 1", prezzo: 89.99, descrizione: "Descrizione Prodotto Esempio 1.", magazzino: 10},
                { id: 2, nome: "Prodotto Esempio 2", prezzo: 49.99, descrizione: "Descrizione Prodotto Esempio 2.", magazzino: 15},
                { id: 3, nome: "Prodotto Esempio 3", prezzo: 249.99, descrizione: "Descrizione Prodotto Esempio 3.", magazzino: 5},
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

let databaseCarrello = [];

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
fastify.post('/api/prodotti', { preHandler: verificaTokenJWT }, async (request, reply) => {
    try {
        const { nome, prezzo, descrizione, magazzino } = request.body;

        if (!nome || prezzo == undefined || !descrizione || magazzino === undefined) {
            return reply.code(400).send({ success: false, error: "Tutti i campi sono obbligatori."});
        }

        const GuideAttuali = leggiProdottiDaFile();

        const nuovoProdotto = {
            id: GuideAttuali.length > 0 ? Math.max(...GuideAttuali.map(p => p.id)) + 1 : 1,
            nome: nome,
            prezzo: parseFloat(prezzo),
            descrizione: descrizione,
            magazzino: parseInt(magazzino)
        };

        GuideAttuali.push(nuovoProdotto);
        salvaProdottiSuFile(GuideAttuali);

        return { success: true, prodotto: nuovoProdotto };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore nell'aggiunta del prodotto."});
    }
});

// --- PUT: Modifica un prodotto ---
fastify.put('/api/prodotti/:id', { preHandler: verificaTokenJWT }, async (request, reply) => {
    try {
        const { id } = request.params;
        const { nome, prezzo, descrizione, magazzino } = request.body;

        const prodottiAttuali = leggiProdottiDaFile();
        const prodotto = prodottiAttuali.find(p => p.id === parseInt(id));
        if (!prodotto) {
            return reply.code(404).send({ success: false, error: "Prodotto non trovato." });
        }

        if (nome) prodotto.nome = nome;
        if (prezzo !== undefined) prodotto.prezzo = parseFloat(prezzo);
        if (descrizione) prodotto.descrizione = descrizione;
        if (magazzino !== undefined) prodotto.magazzino = parseInt(magazzino);

        salvaProdottiSuFile(prodottiAttuali);

        return { success: true, prodotto };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante la modifica." });
    }
});

// --- DELETE: Elimina un prodotto ---
fastify.delete('/api/prodotti/:id', { preHandler: verificaTokenJWT }, async (request, reply) => {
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
fastify.get('/api/carrello/:email', async (request, reply) => {
    try {
        const { email } = request.params;
        return databaseCarrello.filter(item => item.emailUtente.toLowerCase() === email.toLowerCase());
    } catch (error) {
        return [];
    }
});

fastify.post('/api/carrello', async (request, reply) => {
    try {
        let { emailUtente, idProdotto, nome, prezzo } = request.body;
        
        // FIX CRUCIALE: Se il frontend non invia idProdotto, lo troviamo tramite il nome
        if (!idProdotto) {
            const catalogo = leggiProdottiDaFile();
            const prodottoTrovato = catalogo.find(p => p.nome === nome);
            if (prodottoTrovato) {
                idProdotto = prodottoTrovato.id;
            } else {
                idProdotto = Date.now().toString(); // Fallback se il prodotto non esiste più
            }
        }

        databaseCarrello.push({ emailUtente, idProdotto: idProdotto, nome, prezzo });
        return { success: true };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore carrello." });
    }
});

fastify.delete('/api/carrello/:email', async (request, reply) => {
    try {
        const { email } = request.params;
        const { idProdotto } = request.query;
        
        const indice = databaseCarrello.findIndex(item => 
            item.emailUtente.toLowerCase() === email.toLowerCase() && 
            item.idProdotto == idProdotto
        );
        
        if (indice !== -1) {
            databaseCarrello.splice(indice, 1);
            return { success: true };
        }
        return reply.code(404).send({ success: false, error: "Elemento non trovato." });
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore rimozione carrello." });
    }
});

// --- ROTTA ORDINI ADMIN (MANCAVA NEL SERVER ORIGINALE) ---
fastify.get('/api/ordini-admin', { preHandler: verificaTokenJWT }, async (request, reply) => {
    try {
        const utenteLoggato = request.user;
        if (!utenteLoggato.isAdmin) {
            return reply.code(403).send({ success: false, error: "Accesso negato."});
        }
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

        const elementiCarrello = databaseCarrello.filter(
            item => item.emailUtente.toLowerCase() === utenteLoggato.email.toLowerCase()
        );

        if (!elementiCarrello || elementiCarrello.length === 0) {
            return reply.code(400).send({ success: false, error: "Il carrello è vuoto sul server!" });
        }

        let totaleOrdine = 0;
        const prodottiStrutturati = [];

        for (const item of elementiCarrello) {
            const prodottoInfo = prodottiCatalogo.find(p => p.id === parseInt(item.idProdotto));
            
            if (!prodottoInfo) {
                return reply.code(400).send({ success: false, error: `Il prodotto "${item.nome}" non esiste nel catalogo.` });
            }

            if (prodottoInfo.magazzino <= 0) {
                return reply.code(400).send({ success: false, error: `Il prodotto "${item.nome}" è esaurito.` });
            }

            prodottoInfo.magazzino -= 1;
            totaleOrdine += parseFloat(prodottoInfo.prezzo);

            prodottiStrutturati.push({
                idProdotto: item.idProdotto,
                nome: item.nome,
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

        databaseCarrello = databaseCarrello.filter(
            item => item.emailUtente.toLowerCase() !== utenteLoggato.email.toLowerCase()
        );

        return { success: true, message: "Acquisto completato con successo!", ordineId: nuovoOrdine.id };
    } catch (error) {
        console.error("Errore nel checkout:", error);
        return reply.code(500).send({ success: false, error: "Errore interno durante il checkout." });
    }
});


fastify.post('/api/ordini', { preHandler: verificaTokenJWT }, async (request, reply) => {
    try {
        const ordini = leggiOrdiniDaFile();
        const utenteLoggato = request.user; 
        const { prodotti, totale } = request.body; 

        if (!prodotti || !Array.isArray(prodotti)) {
            return reply.code(400).send({ success: false, error: "Dati ordine non validi." });
        }

        const nuovoOrdine = {
            id: ordini.length > 0 ? ordini[ordini.length - 1].id + 1 : 1,
            emailUtente: utenteLoggato.email,
            prodotti: prodotti, 
            totale: parseFloat(totale) || 0,
            data: new Date().toISOString(),
            stato: "In lavorazione"
        };

        ordini.push(nuovoOrdine);
        salvaOrdiniSuFile(ordini);

        return { success: true, message: "Ordine effettuato con successo!", ordineId: nuovoOrdine.id };
    } catch (error) {
        console.error(error);
        return reply.code(500).send({ success: false, error: "Errore durante il salvataggio dell'ordine." });
    }
});

fastify.put('/api/ordini/:id', { preHandler: verificaTokenJWT }, async (request, reply) => {
    try {
        const { id } = request.params;
        const { emailUtente, prodotti, totale, stato } = request.body;

        const ordiniAttuali = leggiOrdiniDaFile();
        const ordine = ordiniAttuali.find(o => o.id === parseInt(id));

        if (!ordine) {
            return reply.code(404).send({ success: false, error: "Ordine non trovato."});
        }

        if (emailUtente) ordine.emailUtente = emailUtente;
        if (prodotti) ordine.prodotti = Array.isArray(prodotti) ? prodotti : [prodotti];
        if (totale !== undefined) ordine.totale = parseFloat(totale);
        if (stato) ordine.stato = stato;

        salvaOrdiniSuFile(ordiniAttuali);

        return { success: true, ordine };
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante la modifica dell'ordine."});
    }
});

fastify.delete('/api/ordini/:id', { preHandler: verificaTokenJWT }, async (request, reply) => {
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


fastify.get('/api/utenti', { preHandler: verificaTokenJWT }, async (request, reply) => {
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

fastify.post('/api/utenti', { preHandler: verificaTokenJWT }, async (request, reply) => {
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

fastify.put('/api/utenti/:id', { preHandler: verificaTokenJWT}, async (request, reply) => {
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

        if (username) utente.username = username;
        // Cifriamo la password prima di salvarla se viene aggiornata
        if (password) utente.password = cifraPassword(password);
        if (isAdmin !== undefined) utente.isAdmin = isAdmin;

        salvaUtentiSuFile(utenti);
        return { success: true, message: "Utente aggiornato con successo."};
    } catch (error) {
        return reply.code(500).send({ success: false, error: "Errore durante la modifica dell'utente."});
    }
});

fastify.delete('/api/utenti/:id', { preHandler: verificaTokenJWT }, async (request, reply) => {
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
start();
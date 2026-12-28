const userDisplay = document.getElementById('user-display');
const btnLogout = document.getElementById('logout-btn');
const formAggiungi = document.getElementById('form-aggiungi-prodotto');
const tabellaProdotti = document.getElementById('tabella-prodotti-admin');
const btnInviaForm = document.getElementById('submit-btn');
const tabellaOrdini = document.getElementById('tabella-ordini-admin');
const formAggiungiOrdine = document.getElementById('form-aggiungi-ordine');
const btnSalvaUtente = document.getElementById('btn-salva-utente');

let idProdottoInModifica = null;

const datiSessione = localStorage.getItem("utenteLoggato");
const tokenJWT = localStorage.getItem("tokenJWT");
let utenteCorrente = null;

if (datiSessione && tokenJWT) {
    utenteCorrente = JSON.parse(datiSessione);

    if (!utenteCorrente.isAdmin) {
        alert("Accesso negato! Questa area è riservata agli amministratori.");
        window.location.href = "../homepage/homepage.html";
    } else {
        userDisplay.innerText = utenteCorrente.username;
    }
} else {
    alert("Devi prima effettuare il login!");
    window.location.href = "../login/index.html";
}

async function caricaTabellaProdottiAdmin() {
    try {
        const response = await fetch('http://localhost:3000/api/prodotti');
        if (!response.ok) throw new Error("Errore nel caricamento prodotti.");

        const prodotti = await response.json();
        tabellaProdotti.innerHTML = "";

        prodotti.forEach(prodotto => {
            const riga = document.createElement('tr');

            riga.innerHTML = `
                <td>#${prodotto.id}</td>
                <td><strong>${prodotto.nome}</strong><br><small style="color: #aaa;">${prodotto.descrizione || 'Nessuna descrizione'}</small></td>
                <td style="color: #00cc66;">${prodotto.prezzo.toFixed(2).replace('.', ',')}€</td>
                <td style="text-align: center;">${prodotto.magazzino} pz</td>
                <td style="text-align: center; display: flex; gap: 10px; justify-content: center;">
                    <button type="button" class="btn-modifica-admin" style="background-color: #ffcc00; color: black; border: 0; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold;">
                        Modifica
                    </button>
                    <button type="button" class="btn-elimina-admin" style="background-color: #dc3545; color: white; border: 0; padding: 6px 12px; border-radius: 4px; cursor: pointer;">
                        Elimina
                    </button>
                </td>
            `;

            riga.querySelector('.btn-modifica-admin').addEventListener('click', function() {
                avviaModificaProdotto(prodotto);
            });

            riga.querySelector('.btn-elimina-admin').addEventListener('click', function() {
                eliminaProdottoAdminPannello(prodotto.id);
            });

            tabellaProdotti.appendChild(riga);
        });

    } catch (error) {
        console.error("Errore:", error);
        tabellaProdotti.innerHTML = `<tr><td colspan="5" style="text-align: center; color: red; padding: 20px;">Impossibile connettersi al server.</td></tr>`;
    }
}

function avviaModificaProdotto(prodotto) {
    if (idProdottoInModifica === prodotto.id || idProdottoInModifica === prodotto.id) {
        resettaStatoForm();
        return;
    }

    idProdottoInModifica = prodotto.id;
    document.getElementById('admin-nome').value = prodotto.nome;
    document.getElementById('admin-prezzo').value = prodotto.prezzo;
    document.getElementById('admin-descrizione').value = prodotto.descrizione || "";
    document.getElementById('admin-magazzino').value = prodotto.magazzino || 0;

    btnInviaForm.innerText = "Salva Modifiche Prodotto";
    btnInviaForm.style.backgroundColor = "#00cc66";
}

function resettaStatoForm() {
    idProdottoInModifica = null;
    formAggiungi.reset();
    btnInviaForm.innerText = "Pubblica Prodotto nel Catalogo";
    btnInviaForm.style.backgroundColor = "#ffcc00";
}

if (formAggiungi) {
    formAggiungi.addEventListener('submit', async function(e) {
        e.preventDefault();

        const nomeIn = document.getElementById('admin-nome').value.trim();
        const prezzoRaw = document.getElementById('admin-prezzo').value;
        const descrizioneIn = document.getElementById('admin-descrizione').value.trim();
        const magazzinoIn = parseInt(document.getElementById('admin-magazzino').value);

        const PrezzoIn = parseFloat(prezzoRaw);

        if (!nomeIn || isNaN(PrezzoIn) || isNaN(magazzinoIn)) {
            mostraNotifica("Inserisci dati validi in tutti i campi.", "errore");
            return;
        }

        const URL_API = idProdottoInModifica
            ? `http://localhost:3000/api/prodotti/${idProdottoInModifica}`
            : 'http://localhost:3000/api/prodotti';

        const METODO_HTTP = idProdottoInModifica ? 'PUT' : 'POST';

        try {
            const response = await fetch(URL_API, {
                method: METODO_HTTP,
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${tokenJWT}`
                },
                body: JSON.stringify({
                    nome: nomeIn,
                    prezzo: PrezzoIn,
                    descrizione: descrizioneIn,
                    magazzino: magazzinoIn
                })
            });

            const data = await response.json();
            
            if (response.ok || data.success) {
                mostraNotifica(idProdottoInModifica ? "Prodotto modificato correttamente!" : "Nuovo prodotto inserito!", "successo");
                resettaStatoForm(); 
                caricaTabellaProdottiAdmin();
            } else {
                mostraNotifica(data.error || "Errore durante l'operazione", "errore");
            }

        } catch (error) {
            console.error("Errore invio form:", error);
            mostraNotifica("Errore di rete con il server.", "errore");
        }
    });
}

async function eliminaProdottoAdminPannello(idProdotto) {
    if (!confirm("Vuoi davvero rimuovere questo articolo dal catalogo?")) return;

    try {
        const response = await fetch(`http://localhost:3000/api/prodotti/${idProdotto}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${tokenJWT}`
            }
        });

        const data = await response.json();

        if (data.success || response.ok) {
            mostraNotifica("Articolo eliminato con successo!", "successo");
            caricaTabellaProdottiAdmin();
        } else {
            mostraNotifica(data.error || "Errore nell'eliminazione", "errore");
        }
    } catch (errore) {
        console.error("Errore eliminazione:", error);
        mostraNotifica("Impossibile connettersi al server per eliminare.", "errore");
    }
}

function toggleSezione(idSezione, bottone) {
    const sezione = document.getElementById(idSezione);
    const freccia = bottone.querySelector('.freccia');

    if (sezione.style.display === "none") {
        sezione.style.display = "block";
        freccia.innerText = "▲";
        bottone.classList.add('attivo');

        if (idSezione === 'sezione-ordini') {
            caricaTabellaOrdiniAdmin();
        }
    } else {
        sezione.style.display = "none";
        freccia.innerText = "▼";
        bottone.classList.remove('attivo');
    }
}

async function caricaTabellaOrdiniAdmin() {
    try {
        const response = await fetch('http://localhost:3000/api/ordini-admin', {
            headers: { 'Authorization': `Bearer ${tokenJWT}` }
        });
        if (!response.ok) throw new Error("Errore nel recupero degli ordini admin.");

        const ordini = await response.json();
        tabellaOrdini.innerHTML = "";

        ordini.forEach(ordine => {
            const tr = document.createElement('tr');

            // --- GESTIONE PRODOTTI SICURA (Stringhe od Oggetti) ---
            let stringaProdotti = "";
            if (ordine.prodotti && Array.isArray(ordine.prodotti)) {
                ordine.prodotti.forEach(p => {
                    if (typeof p === 'object' && p !== null) {
                        // Se l'ordine ha la nuova struttura con gli oggetti
                        const qta = p.quantita || 1;
                        const prc = p.prezzo ? `${parseFloat(p.prezzo).toFixed(2)}€` : "0.00€";
                        stringaProdotti += `• <strong>${p.nome}</strong> (x${qta}) - <span style="color: #00cc66;">${prc} cad.</span><br>`;
                    } else {
                        // Se l'ordine ha la vecchia struttura con le stringhe semplici
                        stringaProdotti += `• ${p} (x1)<br>`;
                    }
                });
            } else {
                stringaProdotti = ordine.prodotti || "Nessun dettaglio";
            }
            // --------------------------------------------------------

            const dataFormattata = ordine.data ? new Date(ordine.data).toLocaleString('it-IT') : "N/D";
            const totaleOrdine = ordine.totale ? `${parseFloat(ordine.totale).toFixed(2)}€` : "0.00€";

            tr.innerHTML = `
                <td><strong>#${ordine.id}</strong></td>
                <td>${ordine.emailUtente || ordine.username || 'N/D'}</td>
                <td><div style="text-align: left; font-size: 0.9rem;">${stringaProdotti}</div></td>
                <td style="color: #ffcc00; font-weight: bold;">${totaleOrdine}</td>
                <td><small>${dataFormattata}</small></td>
                <td>
                    <select onchange="cambiaStatoOrdine(${ordine.id}, this.value)" style="background: #222; color: #fff; padding: 4px; border-radius: 4px; border: 1px solid #44; font-size:0.85rem;">
                        <option value="In lavorazione" ${ordine.stato === 'In lavorazione' ? 'selected' : ''}>In lavorazione</option>
                        <option value="Spedito" ${ordine.stato === 'Spedito' ? 'selected' : ''}>Spedito</option>
                        <option value="Consegnato" ${ordine.stato === 'Consegnato' ? 'selected' : ''}>Consegnato</option>
                        <option value="Annullato" ${ordine.stato === 'Annullato' ? 'selected' : ''}>Annullato</option>
                    </select>
                </td>
                <td>
                    <button onclick="eliminaOrdineAdmin(${ordine.id})" class=\"hero-btn\" style=\"background-color: #ff3333; padding: 4px 8px; font-size: 0.8rem; margin: 0;\">Elimina</button>
                </td>
            `;
            tabellaOrdini.appendChild(tr);
        });
    } catch (error) {
        console.error(error);
        mostraNotifica("Impossibile caricare gli ordini amministratore.", "errore");
    }
}

async function cambiaStatoOrdine(idOrdine, nuovoStato) {
    try {
        const response = await fetch(`http://localhost:3000/api/ordini/${idOrdine}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenJWT}`
            },
            body: JSON.stringify({ stato: nuovoStato })
        });
        const data = await response.json();
        if (data.success || response.ok) {
            mostraNotifica("Stato ordine aggiornato!", "successo");
        } else {
            mostraNotifica(data.error || "Errore durante l'aggiornamento.", "errore");
        }
    } catch (error) {
        console.error("Errore modifica stato ordine:", error);
        mostraNotifica("Errore di rete.", "errore");
    }
}

async function eliminaOrdineAdmin(idOrdine) {
    if (!confirm(`Vuoi davvero eliminare l'ordine #${idOrdine} dal registro?`)) return;

    try {
        const response = await fetch(`http://localhost:3000/api/ordini/${idOrdine}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${tokenJWT}`
            }
        });

        const data = await response.json();

        if (data.success || response.ok) {
            mostraNotifica("Ordine rimosso con successo!", "successo");
            caricaTabellaOrdiniAdmin();
        } else {
            mostraNotifica(data.error || "Errore nell'eliminazione", "errore");
        }
    } catch (error) {
        console.error("Errore eliminazione:", error);
        mostraNotifica("Impossibile connettersi al server per eliminare l'ordine.", "errore");
    }
}


if (formAggiungiOrdine) {
    formAggiungiOrdine.addEventListener('submit', async function(e) {
        e.preventDefault();

        const emailInput = document.getElementById('ordine-email').value;
        const prodottiInput = document.getElementById('ordine-prodotti').value;
        const totaleInput = document.getElementById('ordine-totale').value;
        const statoInput = document.getElementById('ordine-stato').value;

        const arrayProdotti = prodottiInput.split(',').map(p => p.trim()).filter(p => p !== "");

        try {
            const response = await fetch('http://localhost:3000/api/ordini', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${tokenJWT}`
                },
                body: JSON.stringify({
                    emailUtente: emailInput,
                    prodotti: arrayProdotti,
                    totale: parseFloat(totaleInput),
                    stato: statoInput
                })
            });

            const data = await response.json();

            if (data.success || response.ok) {
                mostraNotifica("Ordine manuale registrato con successo!", "successo");
                formAggiungiOrdine.reset();
                caricaTabellaOrdiniAdmin();
            } else {
                mostraNotifica(data.error || "Errore nella registrazione dell'ordine.", "errore");
            }
        } catch (error) {
            console.error("Errore invio ordine manuale:", error);
            mostraNotifica("Impossibile connettersi al server per salvare l'ordine.", "errore");
        }
    });
}


async function caricaUtenti() {
    try {
        const response = await fetch('http://localhost:3000/api/utenti', {
            headers: { 'Authorization': `Bearer ${tokenJWT}` }
        });
        const utenti = await response.json();

        const tbody = document.getElementById('tabella-utenti-body');
        if (!tbody) return;
        tbody.innerHTML = "";

        utenti.forEach(u => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${u.id}</td>
                <td>${u.username}</td>
                <td>${u.email}</td>
                <td><span class="${u.isAdmin ? 'colore-admin' : 'colore-cliente'}">${u.isAdmin ? 'Admin' : 'Cliente'}</span></td>
                <td style="text-align: center;">
                    <button class="btn-tabella btn-modifica-ut" onclick="preparaModificaUtente(${u.id}, '${u.username}', '${u.email}', ${u.isAdmin})">Modifica</button>
                    <button class="btn-tabella btn-elimina-ut" onclick="eliminaUtente(${u.id})">Elimina</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error("Errore nel caricamento del registro utenti:", error);
        mostraNotifica("Impossibile caricare l'elenco utenti.", "errore");
    }
}

if (btnSalvaUtente) {
    btnSalvaUtente.addEventListener('click', async () => {
        const id = document.getElementById('utente-id').value;
        const username = document.getElementById('utente-username').value.trim();
        const email = document.getElementById('utente-email').value.trim();
        const password = document.getElementById('utente-password').value.trim();
        const isAdmin = document.getElementById('utente-is-admin').checked;

        if (!username || !email) {
            mostraNotifica("Username ed Email sono campi obbligatori!", "errore");
            return;
        }

        const payload = { username, email, isAdmin };
        if (password) payload.password = password;

        let url = 'http://localhost:3000/api/utenti';
        let method = 'POST';

        if (id) {
            url = `http://localhost:3000/api/utenti/${id}`;
            method = 'PUT';
        } else if (!password) {
            mostraNotifica("La password è obbligatoria per creare un nuovo account!", "errore");
            return;
        }

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type' : 'application/json',
                    'Authorization' : `Bearer ${tokenJWT}`
                },
                body: JSON.stringify(payload)
            });
            const data = await response.json();

            if (data.success) {
                mostraNotifica(id ? "Profilo utente aggiornato!" : "Nuovo utente creato con successo", "successo");
                resetFormUtente();
                caricaUtenti();
            } else {
                mostraNotifica(data.error || "Operazione fallita sul database.", "errore");
            }
        } catch (error) {
            console.error("Errore salvataggio utente:", error);
            mostraNotifica("Errore di connessione con il server.", "errore");
        }
    })
}

function preparaModificaUtente(id, username, email, isAdmin) {
    document.getElementById('utente-id').value = id;
    document.getElementById('utente-username').value = username;
    document.getElementById('utente-email').value = email;
    document.getElementById('utente-password').value = "";
    document.getElementById('utente-password').placeholder = "Inserisci una nuova password (opzionale)";
    document.getElementById('utente-is-admin').checked = isAdmin;
    document.getElementById('form-utente-titolo').innerText = `Modifica Account Utente (ID: ${id})`;

    const btnAnnulla = document.getElementById('btn-annulla-utente');
    if (btnAnnulla) btnAnnulla.style.display = "inline-block";
}

async function eliminaUtente(id) {
    // 1. Verifichiamo se l'ID da eliminare è esattamente quello dell'utente attualmente loggato
    const eStessoUtente = utenteCorrente && utenteCorrente.id === id;

    // 2. Personalizziamo il messaggio di conferma per una UX più chiara
    const messaggioConferma = eStessoUtente 
        ? "Attenzione: stai per eliminare il tuo stesso account! Verrai disconnesso immediatamente. Continuare?"
        : "Sei sicuro di voler eliminare definitivamente questo utente?";

    if (!confirm(messaggioConferma)) return;

    try {
        const response = await fetch(`http://localhost:3000/api/utenti/${id}`, {
            method: 'DELETE',
            headers: { 
                'Authorization': `Bearer ${tokenJWT}` 
            }
        });
        
        const data = await response.json();

        if (data.success) {
            mostraNotifica("Account rimosso con successo.", "successo");

            // 3. Gestione pulita del logout se si è eliminati da soli
            if (eStessoUtente) {
                // Svuotiamo le informazioni di sessione memorizzate nel browser
                localStorage.removeItem("utenteLoggato");
                localStorage.removeItem("tokenJWT");

                // Breve avviso visivo prima del reindirizzamento
                alert("Il tuo account è stato eliminato con successo.");
                window.location.href = "../login/index.html";
                return;
            }

            // Se abbiamo eliminato un altro utente, ricarichiamo semplicemente la lista
            caricaUtenti();
        } else {
            mostraNotifica(data.error || "Impossibile eliminare l'utente.", "errore");
        }
    } catch (error) {
        console.error("Errore eliminazione utente:", error);
        mostraNotifica("Errore di rete durante l'eliminazione.", "errore");
    }
}

function resetFormUtente() {
    document.getElementById('utente-id').value = "";
    document.getElementById('utente-username').value = "";
    document.getElementById('utente-email').value = "";
    document.getElementById('utente-password').value = "";
    document.getElementById('utente-password').placeholder = "Password Account";
    document.getElementById('utente-is-admin').checked = false;
    document.getElementById('form-utente-titolo').innerText = "Aggiungi Nuovo Utente nel Sistema";

    const btnAnnulla = document.getElementById('btn-annulla-utente');
    if (btnAnnulla) btnAnnulla.style.display = "none";
}

const btnAnnullaUtente = document.getElementById('btn-annulla-utente');
if (btnAnnullaUtente) {
    btnAnnullaUtente.addEventListener('click', resetFormUtente);
}




function mostraNotifica(messaggio, tipo="successo") {
    let container = document.getElementById('notifica-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notifica-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerText = messaggio;
    container.appendChild(toast);

    setTimeout(() => { toast.classList.add('mostra'); }, 10);
    setTimeout(() => {
        toast.classList.remove('mostra');
        toast.addEventListener('transitionend', () => { toast.remove(); });
    }, 3500);
}

if (btnLogout) {
    btnLogout.addEventListener('click', function() {
        localStorage.removeItem("utenteLoggato");
        localStorage.removeItem("tokenJWT");
        window.location.href = "../login/index.html";
    });
}

caricaTabellaOrdiniAdmin();
caricaTabellaProdottiAdmin();
caricaUtenti();
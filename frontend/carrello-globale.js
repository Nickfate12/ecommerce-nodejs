const datiSessioneGlobale = localStorage.getItem("utenteLoggato");
let utenteCorrenteGlobale = datiSessioneGlobale ? JSON.parse(datiSessioneGlobale) : null;
const modalCarrello = document.getElementById('carrello-modal');
const btnApriCarrello = document.getElementById('apri-carrello-link');
const btnChiudiCarrello = document.getElementById('chiudi-carrello');
const contenitoreElementiCarrello = document.getElementById('lista-elementi-carrello');
const totaleModaleCarrello = document.getElementById('totale-modale-carrello');
const btnCheckoutModal = document.getElementById('checkout-modal-btn');

if (btnApriCarrello) {
    btnApriCarrello.addEventListener('click', function(e) {
        e.preventDefault();
        aggiornaVisualizzaCarrelloModal();
    });
}

if (btnChiudiCarrello) {
    btnChiudiCarrello.addEventListener('click', function() {
        modalCarrello.classList.remove('open'); // Mantiene la tua classe CSS per chiudere
    });
}

if (modalCarrello) {
    modalCarrello.addEventListener('click', function(e) {
        if (e.target === modalCarrello) {
            modalCarrello.classList.remove('open');
        }
    });
}

// --- LEGGI I DATI DAL SERVER ---
async function aggiornaVisualizzaCarrelloModal() {
    if (!utenteCorrenteGlobale) return;

    try {
        // Interroghiamo la rotta GET filtrata per email dell'utente
        const response = await fetch(`http://localhost:3000/api/carrello/${utenteCorrenteGlobale.email}`);
        
        if (!response.ok) throw new Error("Impossibile recuperare il carrello");

        const elementiUtente = await response.json();

        contenitoreElementiCarrello.innerHTML = "";
        let totaleSottoscritta = 0;

        if (elementiUtente.length === 0) {
            contenitoreElementiCarrello.innerHTML = `<p style="color: #aaa; text-align: center; padding: 20px;">Il carrello è vuoto.</p>`;
            totaleModaleCarrello.innerText = "0,00€";
            modalCarrello.classList.add('open');
            return;
        }

        // Popoliamo il carrello con la tua esatta struttura grafica
        elementiUtente.forEach((item, index) => {
            totaleSottoscritta += item.prezzo;
            const riga = document.createElement('div');
            riga.style.cssText = "display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; background: #2b2b2b; padding: 10px; border-radius: 6px;";
            riga.innerHTML = `
                <div>
                    <strong style="color: #fff;">${item.nome}</strong><br>
                    <span style="color: #00cc66; font-size: 13px;">${item.prezzo.toFixed(2).replace('.', ',')}€</span>
                </div>
                <button class="btn-rimuovi-elemento-carrello" data-index="${index}" style="background: none; border: 0; color: #dc3545; cursor: pointer; font-size: 14px;">Rimuovi</button>
            `;

            riga.querySelector('.btn-rimuovi-elemento-carrello').addEventListener('click', function() {
                rimuoviDalCarrelloDB(index);
            });

            contenitoreElementiCarrello.appendChild(riga);
        });
        
        totaleModaleCarrello.innerText = `${totaleSottoscritta.toFixed(2).replace('.', ',')}€`;
        modalCarrello.classList.add('open'); // Mantiene la tua classe CSS per aprire

    } catch (error) {
        console.error("Errore recupero carrello:", error);
        contenitoreElementiCarrello.innerHTML = `<p style="color: red; text-align: center;">Errore nel caricamento.</p>`;
    }
}

// --- RIMUOVI UN ELEMENTO DAL CARRELLO DEL SERVER ---
async function rimuoviDalCarrelloDB(indexElemento) {
    try {
        const response = await fetch('http://localhost:3000/api/carrello/rimuovi', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: utenteCorrenteGlobale.email,
                index: indexElemento 
            })
        });

        const data = await response.json();
        if (data.success) {
            if (typeof mostraNotifica === "function") {
                mostraNotifica("Articolo rimosso dal carrello", "info");
            }
            aggiornaVisualizzaCarrelloModal(); // Ricarica la grafica aggiornata
        }
    } catch (error) {
        console.error("Errore rimozione:", error);
    }
}
// --- GESTIONE BOTTONE "ACQUISTA ORA" (CHECKOUT) ---
if (btnCheckoutModal) {
    btnCheckoutModal.addEventListener('click', async function () {
        if (!utenteCorrenteGlobale) return;

        try {
            // Inviamo le parentesi graffe vuote per soddisfare il Content-Type applicato da Fastify
            const response = await fetch('http://localhost:3000/api/ordini/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem("tokenJWT")}`
                },
                body: JSON.stringify({}) 
            });

            const data = await response.json();

            if (data.success) {
                modalCarrello.classList.remove('open');
                
                if (typeof mostraNotifica === "function") {
                    mostraNotifica("Ordine effettuato con successo!", "successo");
                }
                
                // Aggiorna la cronologia ordini se siamo nella pagina corretta
                if (typeof caricaCronologiaOrdini === "function") {
                    caricaCronologiaOrdini();
                }
                
                // Forza il rinfresco visivo del modale svuotato
                aggiornaVisualizzaCarrelloModal();
            } else {
                if (typeof mostraNotifica === "function") {
                    mostraNotifica(data.error, "errore");
                }
            }
        } catch (error) {
            console.error("Errore durante il checkout:", error);
            if (typeof mostraNotifica === "function") {
                mostraNotifica("Errore di connessione durante l'acquisto.", "errore");
            }
        }
    });
}

async function rimuoviDalCarrello(idProdotto) {
    const tokenJWTAttuale = localStorage.getItem("tokenJWT");
    if (!tokenJWTAttuale || !utenteCorrenteGlobale) return;

    try {
        const emailUtente = encodeURIComponent(utenteCorrenteGlobale.email);
        const url = `http://localhost:3000/api/carrello/${emailUtente}?idProdotto=${idProdotto}`;

        const response = await fetch(url, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${tokenJWTAttuale}`
            }
        });

        const data = await response.json();

        if (data.success) {
            if (typeof mostraNotifica === "function") {
                mostraNotifica("Prodotto rimosso dal carrello.", "successo");
            }
            aggiornaVisualizzaCarrelloModal();
        }
    } catch (error) {
        console.error("Errore durante la rimozione:", error);
    }
}
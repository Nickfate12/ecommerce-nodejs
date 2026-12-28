const modalCarrello = document.getElementById('carrello-modal');
const contenitoreElementiCarrello = document.getElementById('lista-elementi-carrello');
const totaleModaleCarrello = document.getElementById('totale-modale-carrello');

document.getElementById('apri-carrello-link').addEventListener('click', function(e) {
    e.preventDefault();
    aggiornaVisualizzaCarrelloModal();
});

document.getElementById('chiudi-carrello').addEventListener('click', () => {
    modalCarrello.classList.remove('open');
});

modalCarrello.addEventListener('click', function(e) {
    if (e.target === modalCarrello) {
        modalCarrello.classList.remove('open');
    }
});

async function aggiungiAlCarrello(idProdotto, nome) {
    try {
        const response = await fetch('http://localhost:3000/api/carrello', {
            method: 'POST',
            headers: intestazioniAuth({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ idProdotto })
        });
        const data = await response.json();

        if (data.success) {
            mostraNotifica(`${nome} aggiunto al carrello!`);
        } else {
            mostraNotifica(data.error || "Errore nel carrello", "errore");
        }
    } catch (error) {
        console.error("Errore di rete con il carrello:", error);
        mostraNotifica("Impossibile connettersi al server per il carrello.", "errore");
    }
}

async function aggiornaVisualizzaCarrelloModal() {
    try {
        const response = await fetch('http://localhost:3000/api/carrello', { headers: intestazioniAuth() });
        if (!response.ok) throw new Error("Impossibile recuperare il carrello");
        const elementi = await response.json();

        contenitoreElementiCarrello.innerHTML = "";
        if (elementi.length === 0) {
            contenitoreElementiCarrello.innerHTML = `<p style="color: #aaa; text-align: center; padding: 20px;">Il carrello è vuoto.</p>`;
        }

        elementi.forEach(item => {
            const riga = document.createElement('div');
            riga.style.cssText = "display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; background: #2b2b2b; padding: 10px; border-radius: 6px;";
            riga.innerHTML = `
                <div>
                    <strong style="color: #fff;">${escapeHTML(item.nome)}</strong><br>
                    <span style="color: #00cc66; font-size: 13px;">${formattaPrezzo(item.prezzo)}</span>
                </div>
                <button class="btn-rimuovi-elemento-carrello" style="background: none; border: 0; color: #dc3545; cursor: pointer; font-size: 14px;">Rimuovi</button>
            `;
            riga.querySelector('button').addEventListener('click', () => rimuoviDalCarrello(item.idProdotto));
            contenitoreElementiCarrello.appendChild(riga);
        });

        const totale = elementi.reduce((somma, item) => somma + item.prezzo, 0);
        totaleModaleCarrello.innerText = formattaPrezzo(totale);
        modalCarrello.classList.add('open');
    } catch (error) {
        console.error("Errore recupero carrello:", error);
        mostraNotifica("Impossibile caricare il carrello.", "errore");
    }
}

async function rimuoviDalCarrello(idProdotto) {
    try {
        const response = await fetch(`http://localhost:3000/api/carrello/${idProdotto}`, {
            method: 'DELETE',
            headers: intestazioniAuth()
        });
        const data = await response.json();

        if (data.success) {
            mostraNotifica("Prodotto rimosso dal carrello.");
            aggiornaVisualizzaCarrelloModal();
        } else {
            mostraNotifica(data.error || "Errore nella rimozione", "errore");
        }
    } catch (error) {
        console.error("Errore durante la rimozione:", error);
        mostraNotifica("Errore di connessione con il server.", "errore");
    }
}

document.getElementById('checkout-modal-btn').addEventListener('click', async function() {
    try {
        const response = await fetch('http://localhost:3000/api/ordini/checkout', {
            method: 'POST',
            headers: intestazioniAuth({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({})
        });
        const data = await response.json();

        if (data.success) {
            modalCarrello.classList.remove('open');
            mostraNotifica("Ordine effettuato con successo!");
            if (typeof caricaCronologiaOrdini === "function") caricaCronologiaOrdini();
            if (typeof caricaProdotti === "function") caricaProdotti();
        } else {
            mostraNotifica(data.error, "errore");
        }
    } catch (error) {
        console.error("Errore durante il checkout:", error);
        mostraNotifica("Errore di connessione durante l'acquisto.", "errore");
    }
});

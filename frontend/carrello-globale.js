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

function creaScheda(prodotto) {
    const esaurito = prodotto.magazzino <= 0;
    const card = document.createElement('article');
    card.className = 'product-card';
    card.innerHTML = `
        ${fotoProdotto(prodotto.immagine)}
        <h3>${escapeHTML(prodotto.nome)}</h3>
        <p class="product-description">${escapeHTML(prodotto.descrizione)}</p>
        <div class="riga">
            <span class="price">${formattaPrezzo(prodotto.prezzo)}</span>
            ${esaurito
                ? '<span class="stato stato-annullato">Esaurito</span>'
                : `<button type="button" class="btn btn-tondo btn-carrello" aria-label="Aggiungi ${escapeHTML(prodotto.nome)} al carrello">+</button>`}
        </div>
    `;
    card.querySelector('.btn-carrello')?.addEventListener('click', () => aggiungiAlCarrello(prodotto.id, prodotto.nome));
    return card;
}

async function leggiCarrello() {
    const response = await fetch('http://localhost:3000/api/carrello', { headers: intestazioniAuth() });
    if (!response.ok) throw new Error("Impossibile recuperare il carrello");
    return response.json();
}

function mostraConteggio(quanti) {
    document.getElementById('conteggio-carrello').textContent = quanti || '';
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') modalCarrello.classList.remove('open');
});

leggiCarrello().then(elementi => mostraConteggio(elementi.length)).catch(() => {});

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
            mostraConteggio((await leggiCarrello()).length);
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
        const elementi = await leggiCarrello();
        mostraConteggio(elementi.length);

        contenitoreElementiCarrello.innerHTML = "";
        if (elementi.length === 0) {
            contenitoreElementiCarrello.innerHTML = `<p>Il carrello è vuoto.</p>`;
        }

        elementi.forEach(item => {
            const riga = document.createElement('div');
            riga.className = 'voce';
            riga.innerHTML = `
                ${fotoProdotto(item.immagine)}
                <div>
                    <strong>${escapeHTML(item.nome)}</strong><br>
                    <button type="button" class="link">Rimuovi</button>
                </div>
                <span>${formattaPrezzo(item.prezzo)}</span>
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
            mostraConteggio(0);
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

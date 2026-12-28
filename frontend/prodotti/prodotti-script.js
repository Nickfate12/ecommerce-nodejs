const utenteCorrente = avviaSessione();
const catalogo = document.getElementById('catalogo-completo');

function renderProdotti(prodotti) {
    catalogo.innerHTML = "";

    prodotti.forEach(prodotto => {
        const esaurito = prodotto.magazzino <= 0;
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-image-placeholder">Immagine Articolo</div>
            <h3>${escapeHTML(prodotto.nome)}</h3>
            <p class="product-description" style="color: #a0a0a0; font-size: 14px; margin: 10px 0; min-height: 30px;">
                ${escapeHTML(prodotto.descrizione || "Nessuna descrizione disponibile.")}
            </p>
            <p class="price">${formattaPrezzo(prodotto.prezzo)}</p>
            <div class="product-action" style="margin-top: 15px; display: flex; flex-direction: column; gap: 10px;">
                <button class="hero-btn btn-carrello" style="font-size: 14px; padding: 8px 20px; width: 100%; border: 0; cursor: pointer;" ${esaurito ? 'disabled' : ''}>
                    ${esaurito ? 'Esaurito' : 'Aggiungi al carrello'}
                </button>
            </div>
        `;
        card.querySelector('.btn-carrello').addEventListener('click', () => aggiungiAlCarrello(prodotto.id, prodotto.nome));

        if (utenteCorrente.isAdmin) {
            const adminButtons = document.createElement('div');
            adminButtons.style.cssText = "display: flex; gap: 10px;";
            adminButtons.innerHTML = `
                <button class="hero-btn btn-modifica" style="background-color: #007bff; font-size: 13px; padding: 8px 12px; flex: 1; border: 0; cursor: pointer">Modifica</button>
                <button class="hero-btn btn-elimina" style="background-color: #dc3545; font-size: 13px; padding: 8px 12px; flex: 1; border: 0; cursor: pointer">Elimina</button>
            `;
            adminButtons.querySelector('.btn-modifica').addEventListener('click', () => {
                window.location.href = `../admin/admin.html?modifica=${prodotto.id}`;
            });
            adminButtons.querySelector('.btn-elimina').addEventListener('click', () => eliminaProdotto(prodotto.id));
            card.querySelector('.product-action').prepend(adminButtons);
        }
        catalogo.appendChild(card);
    });
}

async function caricaProdotti() {
    try {
        const response = await fetch('http://localhost:3000/api/prodotti');
        if (!response.ok) throw new Error("Errore nella risposta del server");
        renderProdotti(await response.json());
    } catch (error) {
        console.error("Errore durante il recupero dei prodotti:", error);
        mostraNotifica("Impossibile caricare il catalogo prodotti dal server.", "errore");
    }
}

async function eliminaProdotto(idProdotto) {
    if (!confirm("Sei sicuro di voler eliminare definitivamente questo prodotto?")) return;

    try {
        const response = await fetch(`http://localhost:3000/api/prodotti/${idProdotto}`, {
            method: 'DELETE',
            headers: intestazioniAuth()
        });
        const data = await response.json();

        if (data.success) {
            mostraNotifica("Prodotto rimosso con successo!");
            caricaProdotti();
        } else {
            mostraNotifica(data.error || "Errore nell'eliminazione", "errore");
        }
    } catch (error) {
        console.error("Errore eliminazione:", error);
        mostraNotifica("Impossibile connettersi al server.", "errore");
    }
}

if (utenteCorrente) caricaProdotti();

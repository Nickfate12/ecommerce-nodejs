const utenteCorrente = avviaSessione();
const catalogo = document.getElementById('catalogo-completo');

function renderProdotti(prodotti) {
    catalogo.innerHTML = "";

    prodotti.forEach(prodotto => {
        const card = creaScheda(prodotto);

        if (utenteCorrente.isAdmin) {
            const adminButtons = document.createElement('div');
            adminButtons.className = 'azioni-admin';
            adminButtons.innerHTML = `
                <button type="button" class="btn btn-secondario btn-piccolo btn-modifica">Modifica</button>
                <button type="button" class="btn btn-pericolo btn-piccolo btn-elimina">Elimina</button>
            `;
            adminButtons.querySelector('.btn-modifica').addEventListener('click', () => {
                window.location.href = `../admin/admin.html?modifica=${prodotto.id}`;
            });
            adminButtons.querySelector('.btn-elimina').addEventListener('click', () => eliminaProdotto(prodotto.id));
            card.appendChild(adminButtons);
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

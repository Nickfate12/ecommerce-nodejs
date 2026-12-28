const utenteCorrente = avviaSessione();
const inEvidenza = document.getElementById('prodotti-in-evidenza');

if (utenteCorrente) {
    document.getElementById('saluto-utente').innerText = `Benvenuto, ${utenteCorrente.username}`;
    caricaProdotti();
}

async function caricaProdotti() {
    try {
        const response = await fetch('http://localhost:3000/api/prodotti');
        if (!response.ok) throw new Error("Errore nella risposta del server");
        const prodotti = await response.json();

        inEvidenza.innerHTML = "";
        prodotti.slice(0, 3).forEach(prodotto => {
            const card = document.createElement('div');
            card.className = 'product-card';
            card.innerHTML = `
                <div class="product-image-placeholder">Immagine Prodotto</div>
                <h3>${escapeHTML(prodotto.nome)}</h3>
                <p class="price">${formattaPrezzo(prodotto.prezzo)}</p>
            `;
            inEvidenza.appendChild(card);
        });
    } catch (error) {
        console.error("Errore durante il recupero dei prodotti:", error);
        mostraNotifica("Impossibile caricare i prodotti dal server.", "errore");
    }
}

const utenteCorrente = avviaSessione();
const inEvidenza = document.getElementById('prodotti-in-evidenza');

if (utenteCorrente) {
    document.getElementById('saluto-utente').innerText = `Ciao, ${utenteCorrente.username}!`;
    document.getElementById('hero-figura').innerHTML = fotoProdotto('tastiera');
    caricaProdotti();
}

async function caricaProdotti() {
    try {
        const response = await fetch('http://localhost:3000/api/prodotti');
        if (!response.ok) throw new Error("Errore nella risposta del server");
        const prodotti = await response.json();

        inEvidenza.innerHTML = "";
        prodotti.slice(0, 4).forEach(prodotto => inEvidenza.appendChild(creaScheda(prodotto)));
    } catch (error) {
        console.error("Errore durante il recupero dei prodotti:", error);
        mostraNotifica("Impossibile caricare i prodotti dal server.", "errore");
    }
}

const userDisplay = document.getElementById('user-display');
const btnLogout = document.getElementById('logout-btn');
const corpoCarrello = document.getElementById('corpo-carrello');
const carrelloVuotoMsg = document.getElementById('carrello-vuoto-msg');
const totaleCarrello = document.getElementById('totale-carrello');
const conteggioProdotti = document.getElementById('conteggio-prodotti');
const btnCheckout = document.getElementById('checkout-btn');
const nome_DB = "EcommerceDB";
const datiSessione = localStorage.getItem("utenteLoggato");
let utenteCorrente = null;

if (datiSessione) {
    utenteCorrente = JSON.parse(datiSessione);
    userDisplay.innerText = utenteCorrente.username;
    if (utenteCorrente.isAdmin) {
        userDisplay.classList.add("colore-admin");
    } else {
        userDisplay.classList.add("colore-cliente");
    }
} else {
    alert("Accesso negato! Devi prima effettuare il login.");
    window.location.href = "../login/index.html";
}

document.addEventListener('DOMContentLoaded', caricaCarrello);

function caricaCarrello() {
    const request = indexedDB.open(nome_DB, 3);
    request.onsuccess = function(e) {
        const db = e.target.result;
        const transaction = db.transaction(["carrello"], "readonly");
        const store = transaction.objectStore("carrello");
        const index = store.index("emailUtente");
        const query = index.getAll(utenteCorrente.email);

        query.onsuccess = function() {
            const prodottiCarrello = query.result;
            renderCarrello(prodottiCarrello);
        };
    };
}

function renderCarrello(prodotti) {
    corpoCarrello.innerHTML = "";
    if (prodotti.length === 0) {
        carrelloVuotoMsg.style.display = "block";
        conteggioProdotti.innerText = "0";
        totaleCarrello.innerText = "0,00€";
        btnCheckout.disabled = true;
        return;
    }

    carrelloVuotoMsg.style.display = "none";
    btnCheckout.disabled = false;
    let totale = 0;
    conteggioProdotti.innerText = prodotti.length;
    prodotti.forEach(prodotto => {
        totale += prodotto.prezzo;

        const riga = document.createElement('tr');
        riga.innerHTML = `
            <td>${prodotto.nome}</td>
            <td>${prodotto.prezzo.toFixed(2).replace('.', ',')}€</td>
            <td><button class="btn-remove" data-id="${prodotto.id}">Rimuovi</button></td>
            `;
        corpoCarrello.appendChild(riga);
    });
    totaleCarrello.innerText = `${totale.toFixed(2).replace('.', ',')}€`;
}

if (corpoCarrello) {
    corpoCarrello.addEventListener('click', function(e) {
        if (e.target.classList.contains('btn-remove')) {
            const id = parseInt(e.target.getAttribute('data-id'));
            eliminaDalCarrello(id);
        }
    });
}

function eliminaDalCarrello(id) {
    const request = indexedDB.open(nome_DB, 3);
    request.onsuccess = function(e) {
        const db = e.target.result;
        const transaction = db.transaction(["carrello"], "readwrite");
        const store = transaction.objectStore("carrello");
        store.delete(id);
        transaction.oncomplete = function() {
            mostraNotifica("Prodotto rimosso dal carrello", "successo");
            caricaCarrello();
        };
    };
}

btnCheckout.addEventListener('click', function() {
    const request = indexedDB.open(nome_DB, 3);
    request.onsuccess = function(e) {
        const db = e.target.result;
        const transactionCarrello = db.transaction(["carrello"], "readonly");
        const storeCarrello = transactionCarrello.objectStore("carrello");
        const index = storeCarrello.index("emailUtente");
        const query = index.getAll(utenteCorrente.email);

        query.onsuccess = function() {
            const prodottiDaAcquistare = query.result;
            if (prodottiDaAcquistare.length === 0) return;
            let totaleSpeso = 0;
            const listaNomiProdotti = [];
            prodottiDaAcquistare.forEach(p => {
                totaleSpeso += p.prezzo;
                listaNomiProdotti.push(p.nome);
            });
            const nuovoOrdine = {
                emailUtente: utenteCorrente.email,
                prodotti: listaNomiProdotti,
                totale: totaleSpeso,
                data: new Date().toISOString()
            };
            const transactionOrdini = db.transaction(["ordini", "carrello"], "readwrite");
            const ordiniStore = transactionOrdini.objectStore("ordini");
            ordiniStore.add(nuovoOrdine);
            const carrelloStore = transactionOrdini.objectStore("carrello");
            prodottiDaAcquistare.forEach(prodotto => {
                carrelloStore.delete(prodotto.id);
            });
            transactionOrdini.oncomplete = function() {
                mostraNotifica("Acquisto completato con successo! Il tuo ordine è stato registrato.", "successo");
                setTimeout(() => {
                    window.location.reload();
                }, 3750);
            };
        };
    };
});

btnLogout.addEventListener('click', function() {
    localStorage.removeItem("utenteLoggato");
    window.location.href = "../login/index.html";
});

window.addEventListener('storage', function(e) {
    if (e.key === 'utenteLoggato' && !e.newValue) {
        alert("Sessione terminata!");
        window.location.href = "../login/index.html";
    }
});

function mostraNotifica(messaggio, tipo="successo") {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container)
    }
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerText = messaggio;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('mostra');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('mostra');
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, 3500);
}
const userDisplay = document.getElementById('user-display');
const btnLogout = document.getElementById('logout-btn');
const catalogo = document.getElementById('catalogo-completo');
// Recuperiamo i dati dell'utente salvati durante il login
const datiSessione = localStorage.getItem("utenteLoggato");
const tokenJWT = localStorage.getItem("tokenJWT");
let utenteCorrente = null;

if(datiSessione && tokenJWT) {
    // Trasformiamo la stringa di testo in un oggetto JS
    utenteCorrente = JSON.parse(datiSessione);
    userDisplay.innerText = `${utenteCorrente.username}`;
    if(utenteCorrente.isAdmin) {
        userDisplay.classList.add("colore-admin");
        const navLinks = document.querySelector('.nav-links');
        if (navLinks) {
            const linkAdmin = document.createElement('a');
            linkAdmin.href = "../admin/admin.html";
            linkAdmin.textContent = "Pannello Admin";
            navLinks.appendChild(linkAdmin);
        }
    } else {
        userDisplay.classList.add("colore-cliente");
    }
} else {
    alert("Accesso negato! Devi prima effettuare il login.");
    window.location.href = "../login/index.html";
}

btnLogout.addEventListener('click', function(){
    localStorage.removeItem("utenteLoggato");
    localStorage.removeItem("tokenJWT");
    window.location.href = "../login/index.html";
})

if (catalogo) {
    catalogo.addEventListener('click', function(e) {
        // Gestione click Cliente: Aggiungi al carrello
        if (e.target.classList.contains('hero-btn') && !utenteCorrente.isAdmin) {
            const productCard = e.target.closest('.product-card');
            const nomeProdotto = productCard.querySelector('h3').innerText;
            const prezzoTesto = productCard.querySelector('.price').innerText;
            const prezzoNumerico = parseFloat(prezzoTesto.replace('€', '').replace(',', '.').trim());
            const prodottoDaSalvare = {
                emailUtente: utenteCorrente.email,
                nome: nomeProdotto,
                prezzo: prezzoNumerico,
                dataAggiunta: new Date().toISOString()
            };
            salvaNelCarrelloDB(prodottoDaSalvare);
        }
        
        // Gestione click Admin: Elimina prodotto
        if (e.target.classList.contains('btn-remove')) {
            const productCard = e.target.closest('.product-card');
            const nomeProdotto = productCard.querySelector('h3').innerText;
            const prodottoId = e.target.getAttribute('data-id');
            mostraNotifica(`Richiesta eliminazione per: ${nomeProdotto}`, "info");
            console.log("Richiesta eliminazione ID prodotto:", prodottoId);
            // Inserire qui l'eventuale chiamata a eliminaProdottoDB(prodottoId);
        }
    });
}

async function salvaNelCarrelloDB(prodotto) {
    try {
        const response = await fetch('http://localhost:3000/api/carrello', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(prodotto)
        });

        const data = await response.json();

        if (data.success) {
            mostraNotifica(`${prodotto.nome} aggiunto al carrello!`, "successo");
        } else {
            mostraNotifica(data.error || "Errore nel carrello", "errore");
        }
    } catch (error) {
        console.error("Errore di rete con il carrello:", error);
        mostraNotifica("Impossibile connettersi al server per il carrello.", "errore");
    }
}

function renderProdotti(prodotti) {
    const grid = document.getElementById('catalogo-completo');
    if (!grid) return;

    // Svuota i vecchi prodotti statici scritti a mano nell'HTML
    grid.innerHTML = "";

    // Ciclo per inserire i prodotti del Database mantenendo la tua struttura esatta
    prodotti.forEach(prodotto => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-image-placeholder">Immagine Articolo</div>
            <h3>${prodotto.nome}</h3>
            <p class="product-description" style="color: #a0a0a0; font-size: 14px; margin: 10px 0; min-height: 30px;">
                ${prodotto.descrizione || "Nessuna descrizione disponibile."}
            </p>
            <p class="price">${prodotto.prezzo.toFixed(2).replace('.', ',')}€</p>
            <div class="product-action" style="margin-top: 15px;">
            </div>
        `;

        const actionsContainer = card.querySelector('.product-action');
        
        if (utenteCorrente.isAdmin) {
            const adminButtons = document.createElement('div');
            adminButtons.style.display = "flex";
            adminButtons.style.flexDirection = "column";
            adminButtons.style.gap = "10px";
            adminButtons.innerHTML = `
            <div style="display: flex; gap: 10px;">
                <button class="hero-btn btn-modifica" style="background-color: #007bff; font-size: 13px; padding: 8px 12px; flex: 1; border: 0; cursor: pointer">Modifica</button>
                <button class="hero-btn btn-elimina" style="background-color: #dc3545; font-size: 13px; padding: 8px 12px; flex: 1; border: 0; cursor: pointer">Elimina</button>
            </div>
            <button class="hero-btn btn-carrello-admin" style="background-color: #ffcc00; color: #000; font-size: 13px; padding: 8px 12px; border: 0; cursor: pointer; width: 100%;">Aggiungi al carrello</button>
            `;
            adminButtons.querySelector('.btn-modifica').addEventListener('click', () => modificaProdottoAdmin(prodotto.id));
            adminButtons.querySelector('.btn-elimina').addEventListener('click', () => eliminaProdottoAdmin(prodotto.id));
            adminButtons.querySelector('.btn-carrello-admin').addEventListener('click', () => {
                const prodottoDaSalvare = {
                    emailUtente: utenteCorrente.email,
                    nome: prodotto.nome,
                    prezzo: prodotto.prezzo,
                    dataAggiunta: new Date().toISOString()
                };
                salvaNelCarrelloDB(prodottoDaSalvare);
            })
            actionsContainer.appendChild(adminButtons);
        } else {
            const cartButton = document.createElement('button');
            cartButton.className = 'hero-btn btn-carrello';
            cartButton.style.cssText = 'font-size: 14px; padding: 8px 20px; width: 100%; border: 0; cursor: pointer;';
            cartButton.innerText = 'Aggiungi al carrello';

            // cartButton.addEventListener('click', () => {
            //     salvaNelCarrelloDB(prodotto);
            // });

            actionsContainer.appendChild(cartButton);
        }
        grid.appendChild(card);
    });
}

async function caricaProdotti() {
    try {
        const response = await fetch('http://localhost:3000/api/prodotti');

        if (!response.ok) {
            throw new Error("Errore nella risposta del server");
        }

        const prodottiDalServer = await response.json();

        renderProdotti(prodottiDalServer);
    } catch (error) {
        console.error("Errore durante il recupero dei prodotti:", error);
        mostraNotifica("Impossibile caricare il catalogo prodotti dal server.", "errore");
    }
}
caricaProdotti();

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

function aggiungiProdottoAdmin() {
    const nome = prompt("Inserisci il nome del nuovo prodotto:");
    if (!nome || nome.trim() === "") {
        mostraNotifica("Nome prodotto non valido!", "errore");
        return;
    }
    const prezzoTesto = prompt("Inserisci il prezzo del prodotto:");
    if (!prezzoTesto) return;
    const prezzoNumerico = parseFloat(prezzoTesto.replace(',', '.').trim());
    if (isNaN(prezzoNumerico) || prezzoNumerico <= 0) {
        mostraNotifica("Prezzo non valido!", "errore");
        return;
    }
    const request = indexedDB.open("EcommerceDB", 3);
    request.onsuccess = function (e) {
        const dbLocal = e.target.result;
        const transaction = dbLocal.transaction(["prodotti"], "readwrite");
        const store = transaction.objectStore("prodotti");
        const nuovoProdotto = {
            nome: nome.trim(),
            prezzo: prezzoNumerico
        };
        const addRequest = store.add(nuovoProdotto);
        addRequest.onsuccess = function() {
            mostraNotifica("Prodotto aggiunto con successo!", "successo");
            caricaProdotti();
        };
    };
}

function eliminaProdottoAdmin(idProdotto) {
    if (!confirm("Sei sicuro di voler eliminare definitivamente questo prodotto?")) return;

    const request = indexedDB.open("EcommerceDB", 3);
    request.onsuccess = function(e) {
        const dbLocal = e.target.result;
        const transaction = dbLocal.transaction(["prodotti"], "readwrite");
        const store = transaction.objectStore("prodotti");

        const deleteRequest = store.delete(idProdotto);
        deleteRequest.onsuccess = function() {
            mostraNotifica("Prodotto rimosso con successo!", "successo");
            caricaProdotti();
        };
    };
}

function modificaProdottoAdmin(idProdotto) {
    const request = indexedDB.open("EcommerceDB", 3);
    request.onsuccess = function(e) {
        const dbLocal = e.target.result;
        const transaction = dbLocal.transaction(["prodotti"], "readwrite");
        const store = transaction.objectStore("prodotti");
        
        const getRequest = store.get(idProdotto);
        getRequest.onsuccess = function() {
            const prodotto = getRequest.result;
            if (!prodotto) return;

            const nuovoNome = prompt("Modifica il nome del prodotto:", prodotto.nome);
            if (!nuovoNome || nuovoNome.trim() === "") return;

            const nuovoPrezzoTesto = prompt("Modifica il prezzo del prodotto:", prodotto.prezzo);
            if (!nuovoPrezzoTesto) return;

            const nuovoPrezzoNumerico = parseFloat(nuovoPrezzoTesto.toString().replace(',', '.').trim());
            if (isNaN(nuovoPrezzoNumerico) || nuovoPrezzoNumerico <= 0) {
                mostraNotifica("Prezzo non valido!", "errore");
                return;
            }
            prodotto.nome = nuovoNome.trim();
            prodotto.prezzo = nuovoPrezzoNumerico;
            
            const putRequest = store.put(prodotto);
            putRequest.onsuccess = function() {
                mostraNotifica("Prodotto modificato con successo!", "successo");
                caricaProdotti();
            };
        };
    };
}


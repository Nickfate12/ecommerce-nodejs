const utenteCorrente = avviaSessione();
const tokenJWT = localStorage.getItem("tokenJWT");
const contenitoreOrdini = document.getElementById('contenitore-ordini');
const ordiniVuotiMsg = document.getElementById('ordini-vuoti-msg');

caricaCronologiaOrdini();

async function caricaCronologiaOrdini() {
    if (!tokenJWT) return;

    try {
        const response = await fetch('http://localhost:3000/api/ordini', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${tokenJWT}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error("Errore nel recupero degli ordini.");
        }

        const ordini = await response.json();
        contenitoreOrdini.innerHTML = "";

        if (!ordini || ordini.length === 0) {
            ordiniVuotiMsg.style.display = "block";
            return;
        }

        ordiniVuotiMsg.style.display = "none";

        ordini.forEach(ordine => {
            const divOrdine = document.createElement('div');
            divOrdine.className = 'ordine';
            
            let listaProdottiHTML = "";

            if (ordine.prodotti && Array.isArray(ordine.prodotti)) {
                ordine.prodotti.forEach(p => {
                    const voce = typeof p === 'object' && p !== null ? p : { nome: p };
                    const prezzo = voce.prezzo ? `<span>${formattaPrezzo(voce.prezzo)}</span>` : "";
                    listaProdottiHTML += `<li><span>${escapeHTML(voce.nome)}</span>${prezzo}</li>`;
                });
            } else {
                listaProdottiHTML += `<li>Nessun dettaglio disponibile</li>`;
            }

            const totaleOrdine = parseFloat(ordine.totale) || 0;
            const dataOrdine = ordine.data ? new Date(ordine.data).toLocaleDateString('it-IT') : "N/D";

            const stato = ordine.stato || 'In lavorazione';
            divOrdine.innerHTML = `
                <div class="riga">
                    <div>
                        <h3>Ordine #${ordine.id}</h3>
                        <small>Effettuato il ${dataOrdine}</small>
                    </div>
                    <span class="stato stato-${escapeHTML(stato.split(' ')[0].toLowerCase())}">${escapeHTML(stato)}</span>
                </div>
                <ul>${listaProdottiHTML}</ul>
                <div class="riga"><span>Totale</span><span class="price">${formattaPrezzo(totaleOrdine)}</span></div>
            `;
            
            contenitoreOrdini.appendChild(divOrdine);
        });

    } catch (error) {
        console.error("Errore:", error);
        mostraNotifica("Impossibile caricare la cronologia degli ordini.", "errore");
    }
}

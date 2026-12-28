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
            divOrdine.className = 'ordine-card';
            divOrdine.style = "background-color: #1e1f22; padding: 20px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #333; box-shadow: 0 4px 6px rgba(0,0,0,0.2);";
            
            let listaProdottiHTML = "";

            if (ordine.prodotti && Array.isArray(ordine.prodotti)) {
                ordine.prodotti.forEach(p => {
                    if (typeof p === 'object' && p !== null) {
                        const prezzoProdotto = p.prezzo ? ` - <span style="color: #00cc66;">${formattaPrezzo(p.prezzo)}</span>` : "";
                        listaProdottiHTML += `<li style="margin-bottom: 8px; color: #ddd;"><span style="color: #fff; font-weight: bold;">${escapeHTML(p.nome)}</span>${prezzoProdotto}</li>`;
                    } else {
                        listaProdottiHTML += `<li style="margin-bottom: 8px; color: #ddd;"><span style="color: #fff; font-weight: bold;">${escapeHTML(p)}</span></li>`;
                    }
                });
            } else {
                listaProdottiHTML += `<li style="color: #aaa;">Nessun dettaglio disponibile</li>`;
            }

            const totaleOrdine = parseFloat(ordine.totale) || 0;
            const dataOrdine = ordine.data ? new Date(ordine.data).toLocaleDateString('it-IT') : "N/D";

            divOrdine.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #333; padding-bottom: 10px; margin-bottom: 12px;">
                    <div>
                        <h4 style="margin: 0; color: #00cc66; font-size: 1.1rem;">Ordine #${ordine.id}</h4>
                        <small style="color: #777;">Effettuato il: ${dataOrdine}</small>
                    </div>
                    <span style="font-size: 0.85rem; background: #2b2d31; padding: 6px 12px; border-radius: 4px; color: #ffcc00; border: 1px solid #444; font-weight: bold;">
                        Stato: ${escapeHTML(ordine.stato || 'In lavorazione')}
                    </span>
                </div>
                <ul style="padding-left: 20px; margin: 10px 0; line-height: 1.6; list-style-type: square;">
                    ${listaProdottiHTML}
                </ul>
                <div style="text-align: right; font-weight: bold; color: #ffcc00; margin-top: 15px; font-size: 1.15rem; border-top: 1px solid #2b2d31; padding-top: 10px;">
                    Totale Speso: <span style="color: #fff;">${formattaPrezzo(totaleOrdine)}</span>
                </div>
            `;
            
            contenitoreOrdini.appendChild(divOrdine);
        });

    } catch (error) {
        console.error("Errore:", error);
        mostraNotifica("Impossibile caricare la cronologia degli ordini.", "errore");
    }
}

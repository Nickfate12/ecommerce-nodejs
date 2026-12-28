function chiudiSessione() {
    localStorage.removeItem("utenteLoggato");
    localStorage.removeItem("tokenJWT");
    window.location.href = "../login/index.html";
}

const fetchOriginale = window.fetch.bind(window);
let sessioneScaduta = false;

window.fetch = async function (risorsa, opzioni) {
    const risposta = await fetchOriginale(risorsa, opzioni);
    if (risposta.status === 401 && !sessioneScaduta) {
        sessioneScaduta = true;
        alert("Sessione non più valida. Effettua nuovamente il login.");
        chiudiSessione();
    }
    return risposta;
};

function intestazioniAuth(extra = {}) {
    return { ...extra, 'Authorization': `Bearer ${localStorage.getItem("tokenJWT")}` };
}

function escapeHTML(testo) {
    const caratteri = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(testo ?? '').replace(/[&<>"']/g, c => caratteri[c]);
}

function formattaPrezzo(prezzo) {
    return `${Number(prezzo).toFixed(2).replace('.', ',')}€`;
}

function mostraNotifica(messaggio, tipo = "successo") {
    let container = document.getElementById('notifica-container') || document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerText = messaggio;
    container.appendChild(toast);

    setTimeout(() => toast.classList.add('mostra'), 10);
    setTimeout(() => {
        toast.classList.remove('mostra');
        toast.addEventListener('transitionend', () => toast.remove());
    }, 3500);
}

function avviaSessione() {
    const datiSessione = localStorage.getItem("utenteLoggato");
    if (!datiSessione || !localStorage.getItem("tokenJWT")) {
        alert("Accesso negato! Devi prima effettuare il login.");
        window.location.href = "../login/index.html";
        return null;
    }

    const utente = JSON.parse(datiSessione);
    const userDisplay = document.getElementById('user-display');
    userDisplay.innerText = utente.username;
    userDisplay.classList.add(utente.isAdmin ? "colore-admin" : "colore-cliente");

    const navLinks = document.querySelector('.nav-links');
    if (utente.isAdmin && !navLinks.querySelector('a[href$="admin.html"]')) {
        const linkAdmin = document.createElement('a');
        linkAdmin.href = "../admin/admin.html";
        linkAdmin.textContent = "Pannello Admin";
        navLinks.appendChild(linkAdmin);
    }

    document.getElementById('logout-btn').addEventListener('click', chiudiSessione);
    window.addEventListener('storage', e => {
        if (e.key === 'tokenJWT' && !e.newValue) window.location.href = "../login/index.html";
    });
    return utente;
}

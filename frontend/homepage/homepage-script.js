const saluto = document.getElementById('saluto-utente');
const userDisplay = document.getElementById('user-display');
const btnLogout = document.getElementById('logout-btn');
// Recuperiamo i dati dell'utente salvati durante il login
const datiSessione = localStorage.getItem("utenteLoggato");
const tokenJWT = localStorage.getItem("tokenJWT");

if(datiSessione && tokenJWT) {
    // Trasformiamo la stringa di testo in un oggetto JS
    const utente = JSON.parse(datiSessione);
    userDisplay.innerText = `${utente.username}`;
    saluto.innerText = `Benvenuto, ${utente.username}`;
    if(utente.isAdmin) {
        userDisplay.style.color = "#ffcc00";
        const navLinks = document.querySelector('.nav-links');
        if (navLinks) {
            const linkAdmin = document.createElement('a');
            linkAdmin.href = "../admin/admin.html";
            linkAdmin.textContent = "Pannello Admin";
            navLinks.appendChild(linkAdmin);
        }
    } else {
        userDisplay.style.color = "#00cc66";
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
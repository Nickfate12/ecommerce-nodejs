const inputEmail = document.getElementById('email');
const inputPsw = document.getElementById('password');
const boxLogin = document.getElementById('box-login');

const msgErrore = document.createElement('p');
msgErrore.className = 'messaggio';
boxLogin.appendChild(msgErrore);

async function gestisciLogin() {
    const emailScritta = inputEmail.value.trim();
    const pswScritta = inputPsw.value.trim();

    msgErrore.classList.remove('ok');

    if (emailScritta === "" || pswScritta === "") {
        msgErrore.innerText = "Inserisci tutti i dati!";
        return;
    }

    try {
        const response = await fetch('http://localhost:3000/api/login', {
            method: 'POST',
            headers: {
                'Content-type': 'application/json'
            },
            body: JSON.stringify({
                email: emailScritta,
                password: pswScritta
            })
        });

        const data = await response.json();

        if (data.success) {
            msgErrore.classList.add('ok');
            msgErrore.innerText = "Accesso eseguito.";

            localStorage.setItem("utenteLoggato", JSON.stringify(data.utente));
            localStorage.setItem("tokenJWT", data.token);

            setTimeout(() => {
                window.location.href = "../homepage/homepage.html";
            }, 800);
        } else {
            msgErrore.innerText = data.error || "E-Mail o Password errati!";
        }
    } catch (e) {
        console.error("Errore nella chiamata di login: ", e);
        msgErrore.innerText = "Impossibile connettersi al server back-end.";
    }
}

document.getElementById('box-login').addEventListener('submit', e => {
    e.preventDefault();
    gestisciLogin();
});
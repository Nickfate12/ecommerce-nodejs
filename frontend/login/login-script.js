const inputEmail = document.getElementById('email');
const inputPsw = document.getElementById('password');
const btnLogin = document.getElementById('login-btn');
const boxLogin = document.getElementById('box-login');

const msgErrore = document.createElement('p');
msgErrore.style.color = 'red';
msgErrore.style.fontWeight = 'bold';
msgErrore.style.textAlign = 'center';
msgErrore.style.marginTop = '10px';
boxLogin.appendChild(msgErrore);

async function gestisciLogin() {
    const emailScritta = inputEmail.value.trim();
    const pswScritta = inputPsw.value.trim();

    msgErrore.style.color = 'red';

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
            msgErrore.style.color = 'green';
            msgErrore.innerText = "Accesso eseguito.";

            // Salviamo sia i dati dell'utente che il token JWT richiesto dall'homepage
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

btnLogin.addEventListener('click', gestisciLogin);
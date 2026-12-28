const inputNome = document.getElementById('nomeUtente');
const inputEmail = document.getElementById('email');
const inputPsw = document.getElementById('password');
const inputPswConfirm = document.getElementById('passwordConfirm');
const btnSignUp = document.getElementById('registrazione-btn');
const boxSignUp = document.getElementById('box-registrazione');
const msgErrore = document.createElement('p');
msgErrore.style.color = 'red';
msgErrore.style.fontWeight = 'bold'
msgErrore.style.textAlign = 'center';
msgErrore.style.marginTop = '10px';
boxSignUp.appendChild(msgErrore);

async function gestisciSignUp() {
    const nomeScritto = inputNome.value.trim();
    const emailScritta = inputEmail.value.trim();
    const pswScritta = inputPsw.value.trim();
    const pswScrittaConfirm = inputPswConfirm.value.trim();

    msgErrore.style.color = 'red';

    if (nomeScritto === "" || emailScritta === "" || pswScritta === "" || pswScrittaConfirm === "") {
        msgErrore.innerText = "Inserisci tutti i dati!";
        return;
    }

    if (pswScritta !== pswScrittaConfirm) {
        msgErrore.innerText = "Le password non corrispondono.";
        return;
    }

    if (pswScritta.length < 5) {
        msgErrore.innerText = "La password deve contentere almeno 5 caratteri!";
        return;
    }

    try {
        const response = await fetch('http://localhost:3000/api/registrazione', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: nomeScritto,
                email: emailScritta,
                password: pswScritta
            })
        });
        
        const data = await response.json();

        if (data.success) {
            msgErrore.style.color = 'green';
            msgErrore.innerText = "Registrazione completata!";
            console.log("Nuovo utente salvato nel server: ", nomeScritto);

            inputNome.value = "";
            inputEmail.value = "";
            inputPsw.value = "";
            inputPswConfirm.value = "";

            setTimeout(function() {
                window.location.href = "../login/index.html";
            }, 2000);
        } else {
            msgErrore.style.color = 'red';
            msgErrore.innerText = data.error || "Errore durante la registrazione.";
        }
    } catch (e) {
        console.error("Errore durante la registrazione: ", e);
        msgErrore.style.color = 'red',
        msgErrore.innerText = "Impossibile connettersi al server back-end.";
    }
}

btnSignUp.addEventListener('click', gestisciSignUp);
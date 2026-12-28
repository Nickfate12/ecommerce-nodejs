CREATE TABLE IF NOT EXISTS utenti (
    id            SERIAL PRIMARY KEY,
    username      TEXT NOT NULL,
    email         TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    is_admin      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX IF NOT EXISTS utenti_email_unica ON utenti (LOWER(email));

CREATE TABLE IF NOT EXISTS prodotti (
    id          SERIAL PRIMARY KEY,
    nome        TEXT NOT NULL,
    descrizione TEXT NOT NULL DEFAULT '',
    prezzo      NUMERIC(10, 2) NOT NULL CHECK (prezzo >= 0),
    magazzino   INTEGER NOT NULL CHECK (magazzino >= 0),
    immagine    TEXT NOT NULL DEFAULT 'generico'
);

CREATE TABLE IF NOT EXISTS carrello (
    id          SERIAL PRIMARY KEY,
    utente_id   INTEGER NOT NULL REFERENCES utenti (id) ON DELETE CASCADE,
    prodotto_id INTEGER NOT NULL REFERENCES prodotti (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ordini (
    id            SERIAL PRIMARY KEY,
    utente_id     INTEGER REFERENCES utenti (id) ON DELETE SET NULL,
    email_cliente TEXT NOT NULL,
    totale        NUMERIC(10, 2) NOT NULL CHECK (totale >= 0),
    data          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    stato         TEXT NOT NULL DEFAULT 'In lavorazione'
                  CHECK (stato IN ('In lavorazione', 'Spedito', 'Consegnato', 'Annullato'))
);

CREATE TABLE IF NOT EXISTS righe_ordine (
    id          SERIAL PRIMARY KEY,
    ordine_id   INTEGER NOT NULL REFERENCES ordini (id) ON DELETE CASCADE,
    prodotto_id INTEGER REFERENCES prodotti (id) ON DELETE SET NULL,
    nome        TEXT NOT NULL,
    prezzo      NUMERIC(10, 2)
);

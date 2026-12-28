const crypto = require('crypto');
const { promisify } = require('util');

const argon2 = promisify(crypto.argon2);
const PARAMETRI = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 };

const base64 = buffer => buffer.toString('base64').replace(/=+$/, '');

async function creaHash(password) {
    const salt = crypto.randomBytes(16);
    const hash = await argon2('argon2id', { message: password, nonce: salt, ...PARAMETRI });
    const { memory, passes, parallelism } = PARAMETRI;
    return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${base64(salt)}$${base64(hash)}`;
}

const eVecchioHash = salvato => /^[0-9a-f]{64}$/.test(salvato);

async function verificaPassword(password, salvato) {
    if (eVecchioHash(salvato)) {
        const sha256 = crypto.createHash('sha256').update(password).digest();
        return crypto.timingSafeEqual(sha256, Buffer.from(salvato, 'hex'));
    }

    const [, , , opzioni, salt, hash] = salvato.split('$');
    const { m, t, p } = Object.fromEntries(opzioni.split(',').map(o => o.split('=')));
    const atteso = Buffer.from(hash, 'base64');
    const calcolato = await argon2('argon2id', {
        message: password,
        nonce: Buffer.from(salt, 'base64'),
        memory: Number(m),
        passes: Number(t),
        parallelism: Number(p),
        tagLength: atteso.length
    });
    return crypto.timingSafeEqual(calcolato, atteso);
}

module.exports = { creaHash, verificaPassword, eVecchioHash };

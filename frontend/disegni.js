const DISEGNI = {
    tastiera() {
        let tasti = '';
        [12, 11, 10].forEach((quanti, r) => {
            for (let i = 0; i < quanti; i++) {
                const colorato = (r === 0 && i === 0) || (r === 1 && i === 10);
                tasti += `<rect x="${22 + r * 9 + i * 22}" y="${28 + r * 22}" width="18" height="18" rx="4" fill="${colorato ? '#ff6a3d' : '#f4f4f6'}"/>`;
            }
        });
        return `<rect x="8" y="16" width="292" height="112" rx="16" fill="var(--gomma)"/>${tasti}<rect x="80" y="96" width="132" height="18" rx="4" fill="#f4f4f6"/>`;
    },
    mouse: () => `<rect x="104" y="10" width="100" height="134" rx="50" fill="var(--gomma)"/><path d="M154 10v56M106 66h96" stroke="var(--gomma-chiara)" stroke-width="3"/><rect x="147" y="28" width="14" height="28" rx="7" fill="#ff6a3d"/>`,
    cuffie: () => `<path d="M82 88C82 -8 226 -8 226 88" fill="none" stroke="var(--gomma)" stroke-width="16"/><rect x="60" y="70" width="48" height="70" rx="22" fill="#ff6a3d"/><rect x="200" y="70" width="48" height="70" rx="22" fill="#ff6a3d"/><rect x="96" y="78" width="18" height="54" rx="9" fill="var(--gomma)"/><rect x="194" y="78" width="18" height="54" rx="9" fill="var(--gomma)"/>`,
    cassa: () => `<rect x="96" y="6" width="116" height="136" rx="28" fill="var(--gomma)"/><circle cx="154" cy="94" r="34" fill="var(--gomma-chiara)"/><circle cx="154" cy="94" r="14" fill="#ff6a3d"/><circle cx="154" cy="36" r="13" fill="#f4f4f6"/>`,
    generico: () => `<rect x="90" y="34" width="128" height="104" rx="14" fill="var(--gomma)"/><path d="M90 62h128" stroke="var(--gomma-chiara)" stroke-width="4"/><rect x="138" y="34" width="32" height="50" fill="#ff6a3d"/>`
};

function fotoProdotto(immagine) {
    const nome = DISEGNI[immagine] ? immagine : 'generico';
    return `<div class="foto t-${nome}"><svg viewBox="0 0 308 148" aria-hidden="true">${DISEGNI[nome]()}</svg></div>`;
}

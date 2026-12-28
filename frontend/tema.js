const temaSalvato = localStorage.getItem('tema');
document.documentElement.dataset.tema = temaSalvato || (matchMedia('(prefers-color-scheme: dark)').matches ? 'scuro' : 'chiaro');

document.addEventListener('DOMContentLoaded', () => {
    const bottone = document.querySelector('.btn-tema');
    const aggiorna = () => {
        const scuro = document.documentElement.dataset.tema === 'scuro';
        bottone.textContent = scuro ? '☀' : '☾';
        bottone.setAttribute('aria-label', scuro ? 'Passa al tema chiaro' : 'Passa al tema scuro');
        bottone.title = bottone.getAttribute('aria-label');
    };
    bottone.addEventListener('click', () => {
        const nuovo = document.documentElement.dataset.tema === 'scuro' ? 'chiaro' : 'scuro';
        document.documentElement.dataset.tema = nuovo;
        localStorage.setItem('tema', nuovo);
        aggiorna();
    });
    aggiorna();
});

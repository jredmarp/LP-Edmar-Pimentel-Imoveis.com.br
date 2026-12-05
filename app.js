/* Edite os dados desta lista para atualizar os cartões de imóveis. */
const properties = [
  {
    title: 'Apartamento com 2 quartos',
    location: 'Morretes · Itapema',
    details: ['2 quartos', '64 m²', '1 vaga'],
    price: 'R$ 670.000',
    priceNote: 'Consulte condições atuais',
    type: 'Em construção',
    image: '/images/meia-praia-aerea.jpg',
    imageAlt: 'Vista aérea da orla de Itapema, imagem de referência da região',
    url: 'https://www.edmarpimentelimoveis.com.br/imovel/apartamento-a-venda-2-quartos-morretes-itapema-sc-64m2-id-3'
  },
  {
    title: 'Apartamento com 3 quartos',
    location: 'Balneário Perequê · Porto Belo',
    details: ['3 quartos', '115 m²', '2 vagas'],
    price: 'Consulte o valor',
    priceNote: 'Disponibilidade sob consulta',
    type: 'Em construção',
    image: '/images/pereque-costa.jpg',
    imageAlt: 'Vista costeira do litoral catarinense, imagem de referência da região',
    url: 'https://www.edmarpimentelimoveis.com.br/imovel/apartamento-a-venda-3-quartos-balneario-pereque-porto-belo-sc-115m2-id-24'
  },
  {
    title: 'Apartamento com 3 quartos',
    location: 'Meia Praia · Itapema',
    details: ['3 quartos', '120 m²', '1 vaga'],
    price: 'Consulte o valor',
    priceNote: 'Consulte condições atuais',
    type: 'À venda',
    image: '/images/itapema-vista.webp',
    imageAlt: 'Edifícios e orla de Itapema ao entardecer, imagem de referência da região',
    url: 'https://www.edmarpimentelimoveis.com.br/imoveis/a-venda'
  },
  {
    title: 'Apartamento com 2 quartos',
    location: 'Jardim Praia Mar · Itapema',
    details: ['2 quartos', '69 m²', 'Consulte vagas'],
    price: 'R$ 770.000',
    priceNote: 'Consulte condições atuais',
    type: 'À venda',
    image: '/images/itapema-hero.webp',
    imageAlt: 'Vista aérea da faixa litorânea de Itapema, imagem de referência da região',
    url: 'https://www.edmarpimentelimoveis.com.br/imovel/apartamento-a-venda-2-quartos-jardim-praia-mar-itapema-sc-69m2-id-29'
  }
];

const listingGrid = document.querySelector('#listing-grid');
if (listingGrid) {
  listingGrid.innerHTML = properties.map((property) => `
    <article class="listing-card">
      <div class="listing-image-wrap">
        <img class="listing-image" src="${property.image}" alt="${property.imageAlt}" loading="lazy" />
        <span class="listing-type">${property.type}</span>
        <span class="image-disclaimer">Imagem ilustrativa</span>
      </div>
      <div class="listing-copy">
        <p class="listing-location">${property.location}</p>
        <h3>${property.title}</h3>
        <div class="listing-meta">${property.details.map((detail) => `<span>${detail}</span>`).join('')}</div>
        <p class="listing-price">${property.price}<small>${property.priceNote}</small></p>
        <a class="listing-link" href="${property.url}" target="_blank" rel="noreferrer">Ver detalhes do imóvel <span aria-hidden="true">↗</span></a>
      </div>
    </article>`).join('');
}

const menuButton = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('#primary-nav');
if (menuButton && primaryNav) {
  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Abrir menu' : 'Fechar menu');
    primaryNav.classList.toggle('is-open', !isOpen);
  });
  primaryNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    primaryNav.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menu');
  }));
}

const contactForm = document.querySelector('#contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const data = new FormData(contactForm);
    const message = [
      `Olá Edmar! Meu nome é ${data.get('name')}.`,
      `Meu e-mail: ${data.get('email')}.`,
      `Tenho interesse em: ${data.get('interest')}.`,
      data.get('message') ? `Mais detalhes: ${data.get('message')}` : ''
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/5547991575758?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  });
}

const year = document.querySelector('#current-year');
if (year) year.textContent = new Date().getFullYear();

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.value-card, .listing-card, .testimonial-card').forEach((element) => {
    element.classList.add('reveal');
    revealObserver.observe(element);
  });
}

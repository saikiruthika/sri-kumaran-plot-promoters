
// Sri Kumaran Plot Promoters - public website
// Uses the same Supabase project and public publishable key as admin.html.

const languageSelect = document.getElementById('languageSelect');
let publicProperties = [];

function setLanguage(lang) {
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-en][data-ta]').forEach(el => {
    const value = el.dataset[lang];
    if (value !== undefined) el.innerHTML = value;
  });

  try {
    localStorage.setItem('skpp-language', lang);
  } catch (e) {}

  renderProperties();
}

if (languageSelect) {
  languageSelect.addEventListener('change', e => setLanguage(e.target.value));

  try {
    const saved = localStorage.getItem('skpp-language');
    if (saved === 'ta' || saved === 'en') {
      languageSelect.value = saved;
    }
  } catch (e) {}

  setLanguage(languageSelect.value || 'en');
}

const yearElement = document.getElementById('year');

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

if (menuToggle && navLinks) {
  menuToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');

    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.textContent = open ? '×' : '☰';
  });

  navLinks.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.textContent = '☰';
    });
  });
}

const enquiryForm = document.getElementById('enquiryForm');

if (enquiryForm) {
  enquiryForm.addEventListener('submit', event => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') || '').trim();
    const phone = String(form.get('phone') || '').trim();
    const propertyType = String(form.get('propertyType') || '');
    const message = String(form.get('message') || '').trim();
    const lang = languageSelect ? languageSelect.value : 'en';

    const text = lang === 'ta'
      ? `வணக்கம் ஸ்ரீ குமரன் பிளாட் புரமோட்டர்ஸ்,
பெயர்: ${name}
தொலைபேசி: ${phone}
சொத்து வகை: ${propertyType}
தேவை: ${message || 'மேலும் விவரங்கள் தேவை'}`
      : `Hello Sri Kumaran Plot Promoters,
Name: ${name}
Phone: ${phone}
Property type: ${propertyType}
Requirements: ${message || 'Please share more details.'}`;

    window.open(
      `https://wa.me/919843045031?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener'
    );
  });
}

function formatPrice(price) {
  if (price === null || price === undefined || price === '') {
    return 'Price on request';
  }

  return '₹ ' + Number(price).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  });
}

function renderProperties() {
  const host = document.getElementById('propertyListings');

  if (!host) return;

  const lang = languageSelect ? languageSelect.value : 'en';

  host.replaceChildren();

  if (!publicProperties.length) {
    const message = document.createElement('p');

    message.className = 'public-listing-message';

    message.textContent = lang === 'ta'
      ? 'தற்போது கிடைக்கும் சொத்துகள் எதுவும் இல்லை. விவரங்களுக்கு எங்களைத் தொடர்புகொள்ளுங்கள்.'
      : 'No properties are currently available. Please contact us for more information.';

    host.appendChild(message);
    return;
  }

  publicProperties.forEach(property => {
    const card = document.createElement('article');

    card.className = 'public-property-card';

    const images = Array.isArray(property.image_urls)
      ? property.image_urls
      : [];

    if (images[0]) {
      const image = document.createElement('img');

      image.className = 'public-property-image';
      image.src = images[0];
      image.alt = property.title
        ? `${property.title} property photo`
        : 'Property photo';
      image.loading = 'lazy';

      image.onerror = () => {
        const placeholder = document.createElement('div');

        placeholder.className =
          'public-property-image public-property-image-placeholder';

        placeholder.textContent = 'Sri Kumaran Plot Promoters';

        image.replaceWith(placeholder);
      };

      card.appendChild(image);

    } else {
      const placeholder = document.createElement('div');

      placeholder.className =
        'public-property-image public-property-image-placeholder';

      placeholder.textContent = 'Sri Kumaran Plot Promoters';

      card.appendChild(placeholder);
    }

    const content = document.createElement('div');

    content.className = 'public-property-content';

    const title = document.createElement('h3');

    title.textContent = property.title || 'Property';

    const location = document.createElement('p');

    location.className = 'public-property-location';

    location.textContent = [
      property.location,
      property.district
    ].filter(Boolean).join(', ');

    const facts = document.createElement('p');

    facts.className = 'public-property-facts';

    const size = property.plot_size
      ? `${Number(property.plot_size).toLocaleString('en-IN')} ${property.plot_size_unit || 'sq.ft'}`
      : '';

    facts.textContent = [
      formatPrice(property.price),
      size
    ].filter(Boolean).join(' · ');

    const status = document.createElement('span');

    status.className = 'public-property-status';
    status.textContent = property.status || 'Available';

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'btn public-property-button';

    button.textContent = lang === 'ta'
      ? 'மேலும் விவரங்கள்'
      : 'View Details';

    button.addEventListener('click', () => {
      showPropertyDetails(property);
    });

    content.append(title, location, facts, status, button);

    card.appendChild(content);
    host.appendChild(card);
  });
}

/* Format property descriptions into readable sections */
function formatPropertyDescription(container, rawDescription) {
  const text = String(rawDescription || '').trim();

  if (!text) return;

  const parts = text
    .replace(/\r\n/g, '\n')
    .split(/\s+[–—-]\s+/)
    .map(part => part.trim())
    .filter(Boolean);

  const headingNames = {
    'property highlights': 'Property Highlights',
    'nearby landmarks': 'Nearby Landmarks',
    'investment potential': 'Investment Potential'
  };

  let currentSection = '';
  let currentList = null;
  let foundKnownHeading = false;

  function addParagraph(value) {
    const paragraph = document.createElement('p');

    paragraph.className = 'formatted-property-paragraph';
    paragraph.textContent = value;

    container.appendChild(paragraph);
  }

  function startSection(name) {
    const heading = document.createElement('h3');

    heading.className = 'formatted-property-heading';
    heading.textContent = name;

    container.appendChild(heading);

    currentSection = name.toLowerCase();
    currentList = null;

    if (
      currentSection === 'property highlights' ||
      currentSection === 'nearby landmarks'
    ) {
      currentList = document.createElement('ul');
      currentList.className = 'formatted-property-list';

      container.appendChild(currentList);
    }
  }

  function addListItem(value) {
    if (!currentList) {
      currentList = document.createElement('ul');
      currentList.className = 'formatted-property-list';

      container.appendChild(currentList);
    }

    const item = document.createElement('li');

    item.textContent = value;

    currentList.appendChild(item);
  }

  parts.forEach(part => {
    const headingMatch = part.match(
      /^(Property Highlights|Nearby Landmarks|Investment Potential)\s*:\s*(.*)$/i
    );

    if (headingMatch) {
      startSection(headingNames[headingMatch[1].toLowerCase()]);
      foundKnownHeading = true;

      const remainingText = headingMatch[2].trim();

      if (remainingText) {
        if (
          currentSection === 'property highlights' ||
          currentSection === 'nearby landmarks'
        ) {
          addListItem(remainingText);
        } else {
          addParagraph(remainingText);
        }
      }

      return;
    }

    if (!foundKnownHeading) {
      addParagraph(part);
    } else if (
      currentSection === 'property highlights' ||
      currentSection === 'nearby landmarks'
    ) {
      addListItem(part);
    } else {
      addParagraph(part);
    }
  });
}

function showPropertyDetails(property) {
  const images = Array.isArray(property.image_urls)
    ? property.image_urls
    : [];

  let modal = document.getElementById('propertyDetailsModal');

  if (!modal) {
    modal = document.createElement('div');

    modal.id = 'propertyDetailsModal';
    modal.className = 'property-modal';

    modal.innerHTML = `
      <div class="property-modal-content"
           role="dialog"
           aria-modal="true"
           aria-labelledby="modalPropertyTitle">

        <button type="button"
                class="property-modal-close"
                aria-label="Close">&times;</button>

        <div class="property-modal-gallery"></div>

        <div class="property-modal-info">
          <h2 id="modalPropertyTitle"></h2>
          <div class="property-modal-description"></div>
          <a class="btn property-modal-enquiry"
             target="_blank"
             rel="noopener">Enquire on WhatsApp</a>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('.property-modal-close')
      .addEventListener('click', () => {
        modal.classList.remove('open');
      });

    modal.addEventListener('click', event => {
      if (event.target === modal) {
        modal.classList.remove('open');
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        modal.classList.remove('open');
      }
    });
  }

  const gallery = modal.querySelector('.property-modal-gallery');

  gallery.replaceChildren();

  images.forEach((url, index) => {
    const image = document.createElement('img');

    image.src = url;
    image.alt = `${property.title || 'Property'} photo ${index + 1}`;
    image.loading = 'lazy';

    image.onerror = () => image.remove();

    gallery.appendChild(image);
  });

  if (!images.length) {
    gallery.textContent = 'No property photos available.';
  }

  modal.querySelector('#modalPropertyTitle').textContent =
    property.title || 'Property details';

  const description = modal.querySelector('.property-modal-description');

  description.replaceChildren();

  const details = [
    [
      'Location',
      [property.location, property.district]
        .filter(Boolean).join(', ') || 'Not specified'
    ],
    ['Price', formatPrice(property.price)],
    [
      'Plot size',
      property.plot_size
        ? `${Number(property.plot_size).toLocaleString('en-IN')} ${property.plot_size_unit || 'sq.ft'}`
        : 'Not specified'
    ],
    ['Status', property.status || 'Available']
  ];

  details.forEach(([label, value]) => {
    const paragraph = document.createElement('p');

    const strong = document.createElement('strong');

    strong.textContent = `${label}: `;

    paragraph.append(
      strong,
      document.createTextNode(value)
    );

    description.appendChild(paragraph);
  });

  if (property.description) {
    formatPropertyDescription(description, property.description);
  }

  const enquiry = modal.querySelector('.property-modal-enquiry');

  const message =
    `Hello Sri Kumaran Plot Promoters, I am interested in ${property.title || 'your property'} at ${property.location || 'your location'}. Please share more details.`;

  enquiry.href =
    `https://wa.me/919843045031?text=${encodeURIComponent(message)}`;

  modal.classList.add('open');
}

async function loadPublicProperties() {
  const host = document.getElementById('propertyListings');

  if (!host) return;

  if (
    !window.supabase ||
    !window.SKPP_SUPABASE_URL ||
    !window.SKPP_SUPABASE_PUBLISHABLE_KEY
  ) {
    host.textContent =
      'Property listings are temporarily unavailable. Please contact us.';

    console.error('Supabase public configuration was not loaded.');

    return;
  }

  try {
    const client = window.supabase.createClient(
      window.SKPP_SUPABASE_URL,
      window.SKPP_SUPABASE_PUBLISHABLE_KEY
    );

    const { data, error } = await client
      .from('properties')
      .select('id,title,location,district,price,plot_size,plot_size_unit,description,status,image_urls,created_at')
      .eq('status', 'available')
      .order('created_at', { ascending: false });

    if (error) throw error;

    publicProperties = data || [];

    renderProperties();

  } catch (error) {
    console.error('Could not load public property listings:', error);

    host.textContent =
      'We could not load property listings just now. Please contact us on WhatsApp.';
  }
}

loadPublicProperties();

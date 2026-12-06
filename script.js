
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
  try { localStorage.setItem('skpp-language', lang); } catch (e) {}
  renderProperties();
}

if (languageSelect) {
  languageSelect.addEventListener('change', e => setLanguage(e.target.value));
  try {
    const saved = localStorage.getItem('skpp-language');
    if (saved === 'ta' || saved === 'en') languageSelect.value = saved;
  } catch (e) {}
  setLanguage(languageSelect.value || 'en');
}

const yearElement = document.getElementById('year');
if (yearElement) yearElement.textContent = new Date().getFullYear();

const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
if (menuToggle && navLinks) {
  menuToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.textContent = open ? '×' : '☰';
  });
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.textContent = '☰';
  }));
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
      ? `வணக்கம் ஸ்ரீ குமரன் பிளாட் புரமோட்டர்ஸ்,\nபெயர்: ${name}\nதொலைபேசி: ${phone}\nசொத்து வகை: ${propertyType}\nதேவை: ${message || 'மேலும் விவரங்கள் தேவை'}`
      : `Hello Sri Kumaran Plot Promoters,\nName: ${name}\nPhone: ${phone}\nProperty type: ${propertyType}\nRequirements: ${message || 'Please share more details.'}`;
    window.open(`https://wa.me/919843045031?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}

function formatPrice(price) {
  if (price === null || price === undefined || price === '') return 'Price on request';
  return '₹ ' + Number(price).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function renderProperties() {
  const host = document.getElementById('publicPropertyListings');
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

    const imageUrl = Array.isArray(property.image_urls) ? property.image_urls[0] : '';
    if (imageUrl) {
      const image = document.createElement('img');
      image.className = 'public-property-image';
      image.src = imageUrl;
      image.alt = property.title ? `${property.title} property photo` : 'Property photo';
      image.loading = 'lazy';
      image.onerror = () => {
        image.replaceWith(Object.assign(document.createElement('div'), {
          className: 'public-property-image public-property-image-placeholder',
          textContent: 'Sri Kumaran Plot Promoters'
        }));
      };
      card.appendChild(image);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'public-property-image public-property-image-placeholder';
      placeholder.textContent = 'Sri Kumaran Plot Promoters';
      card.appendChild(placeholder);
    }

    const content = document.createElement('div');
    content.className = 'public-property-content';
    const title = document.createElement('h3');
    title.textContent = property.title || 'Property';
    const location = document.createElement('p');
    location.className = 'public-property-location';
    location.textContent = [property.location, property.district].filter(Boolean).join(', ');
    const facts = document.createElement('p');
    facts.className = 'public-property-facts';
    const size = property.plot_size
      ? `${Number(property.plot_size).toLocaleString('en-IN')} ${property.plot_size_unit || 'sq.ft'}`
      : '';
    facts.textContent = [formatPrice(property.price), size].filter(Boolean).join(' · ');
    content.append(title, location, facts);

    if (property.description) {
      const description = document.createElement('p');
      description.className = 'public-property-description';
      description.textContent = property.description;
      content.appendChild(description);
    }

    const button = document.createElement('a');
    button.className = 'btn public-property-button';
    button.target = '_blank';
    button.rel = 'noopener';
    const enquiryText = `Hello Sri Kumaran Plot Promoters, I am interested in ${property.title || 'a property'} at ${property.location || 'your listing'}. Please share more details.`;
    button.href = `https://wa.me/919843045031?text=${encodeURIComponent(enquiryText)}`;
    button.textContent = lang === 'ta' ? 'விசாரிக்க' : 'Enquire on WhatsApp';
    content.appendChild(button);
    card.appendChild(content);
    host.appendChild(card);
  });
}

async function loadPublicProperties() {
  const host = document.getElementById('publicPropertyListings');
  if (!host) return;

  if (!window.supabase || !window.SKPP_SUPABASE_URL || !window.SKPP_SUPABASE_PUBLISHABLE_KEY) {
    host.textContent = 'Property listings are temporarily unavailable. Please contact us.';
    console.error('Supabase public configuration was not loaded. Check config.js and the script order in index.html.');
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
    host.textContent = 'We could not load property listings just now. Please contact us on WhatsApp.';
  }
}

loadPublicProperties();

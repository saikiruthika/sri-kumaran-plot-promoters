(() => {
  const $ = (id) => document.getElementById(id);
  $('year').textContent = new Date().getFullYear();

  if (!window.supabase || !window.SKPP_SUPABASE_URL || !window.SKPP_SUPABASE_PUBLISHABLE_KEY ||
      window.SKPP_SUPABASE_URL.includes('PASTE_') || window.SKPP_SUPABASE_PUBLISHABLE_KEY.includes('PASTE_')) {
    $('loginMessage').textContent = 'Setup needed: add your Project URL and publishable key in config.js.';
    $('loginMessage').classList.add('error');
    return;
  }

  const client = window.supabase.createClient(window.SKPP_SUPABASE_URL, window.SKPP_SUPABASE_PUBLISHABLE_KEY);
  let currentImages = [];

  const showDashboard = async (session) => {
    $('loginPanel').hidden = !!session;
    $('dashboardPanel').hidden = !session;
    if (session) await loadProperties();
  };

  $('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    $('loginMessage').textContent = 'Signing in…';
    $('loginMessage').classList.remove('error');
    const { error } = await client.auth.signInWithPassword({
      email: $('loginEmail').value.trim(),
      password: $('loginPassword').value
    });
    if (error) {
      $('loginMessage').textContent = error.message;
      $('loginMessage').classList.add('error');
    }
  });

  $('logoutButton').addEventListener('click', async () => {
    await client.auth.signOut();
    resetForm();
  });

  client.auth.onAuthStateChange((_event, session) => {
    showDashboard(session);
  });

  async function loadProperties() {
    $('propertyList').innerHTML = '<p class="muted">Loading properties…</p>';
    const { data, error } = await client.from('properties').select('*').order('created_at', { ascending: false });
    if (error) {
      $('propertyList').textContent = 'Could not load properties: ' + error.message;
      return;
    }
    $('totalCount').textContent = data.length;
    $('availableCount').textContent = data.filter(p => p.status === 'available').length;
    $('reservedCount').textContent = data.filter(p => p.status === 'reserved').length;
    $('soldCount').textContent = data.filter(p => p.status === 'sold').length;
    const filter = $('statusFilter').value;
    const rows = filter === 'all' ? data : data.filter(p => p.status === filter);
    if (!rows.length) {
      $('propertyList').innerHTML = '<p class="muted">No properties here yet. Add your first listing above.</p>';
      return;
    }
    $('propertyList').innerHTML = rows.map(p => {
      const photo = p.image_urls && p.image_urls[0] ? p.image_urls[0] : '';
      const price = p.price ? '₹ ' + Number(p.price).toLocaleString('en-IN') : 'Price on request';
      const size = p.plot_size ? Number(p.plot_size).toLocaleString('en-IN') + ' ' + (p.plot_size_unit || 'sq.ft') : '';
      return `<article class="property-item">
        ${photo ? `<img src="${escapeHtml(photo)}" alt="">` : '<div class="photo-placeholder"></div>'}
        <div><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.location)}${p.district ? ', ' + escapeHtml(p.district) : ''}</p><p>${escapeHtml(price)}${size ? ' · ' + escapeHtml(size) : ''}</p><span class="status-pill ${escapeHtml(p.status)}">${escapeHtml(p.status)}</span></div>
        <div class="item-actions"><button class="button outline" data-edit="${p.id}">Edit</button><button class="button outline" data-delete="${p.id}">Delete</button></div>
      </article>`;
    }).join('');
    $('propertyList').querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => editProperty(data.find(p => p.id === b.dataset.edit))));
    $('propertyList').querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', () => deleteProperty(b.dataset.delete)));
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function editProperty(p) {
    if (!p) return;
    $('propertyId').value = p.id;
    $('title').value = p.title || '';
    $('location').value = p.location || '';
    $('district').value = p.district || '';
    $('price').value = p.price ?? '';
    $('plotSize').value = p.plot_size ?? '';
    $('plotSizeUnit').value = p.plot_size_unit || 'sq.ft';
    $('description').value = p.description || '';
    $('status').value = p.status || 'available';
    currentImages = p.image_urls || [];
    $('existingImages').innerHTML = currentImages.map(url => `<img src="${escapeHtml(url)}" alt="Current property photo">`).join('');
    $('formHeading').textContent = 'Edit property';
    $('saveButton').textContent = 'Update property';
    $('cancelEditButton').hidden = false;
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  async function deleteProperty(id) {
    if (!confirm('Delete this property listing? This cannot be undone.')) return;
    const { error } = await client.from('properties').delete().eq('id', id);
    if (error) alert('Delete failed: ' + error.message);
    else await loadProperties();
  }

  $('propertyForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    $('formMessage').textContent = 'Saving…';
    $('formMessage').classList.remove('error');
    $('saveButton').disabled = true;
    try {
      const files = Array.from($('photos').files || []);
      if (files.length > 8) throw new Error('Please select no more than 8 photos.');
      for (const file of files) {
        if (!file.type.startsWith('image/')) throw new Error('Only image files are allowed.');
        if (file.size > 5 * 1024 * 1024) throw new Error('Each image must be under 5 MB.');
      }
      const uploaded = [];
      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
        const path = `${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await client.storage.from('property-images').upload(path, file, { upsert: false });
        if (uploadError) throw uploadError;
        const { data } = client.storage.from('property-images').getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
      const record = {
        title: $('title').value.trim(),
        location: $('location').value.trim(),
        district: $('district').value.trim() || 'Trichy',
        price: $('price').value ? Number($('price').value) : null,
        plot_size: $('plotSize').value ? Number($('plotSize').value) : null,
        plot_size_unit: $('plotSizeUnit').value,
        description: $('description').value.trim(),
        status: $('status').value,
        image_urls: [...currentImages, ...uploaded]
      };
      const id = $('propertyId').value;
      const result = id
        ? await client.from('properties').update(record).eq('id', id)
        : await client.from('properties').insert(record);
      if (result.error) throw result.error;
      $('formMessage').textContent = 'Property saved successfully.';
      resetForm(false);
      await loadProperties();
    } catch (error) {
      $('formMessage').textContent = error.message || 'Something went wrong.';
      $('formMessage').classList.add('error');
    } finally {
      $('saveButton').disabled = false;
    }
  });

  function resetForm(clearMessage = true) {
    $('propertyForm').reset();
    $('propertyId').value = '';
    $('district').value = 'Trichy';
    currentImages = [];
    $('existingImages').innerHTML = '';
    $('formHeading').textContent = 'Add a property';
    $('saveButton').textContent = 'Save property';
    $('cancelEditButton').hidden = true;
    if (clearMessage) $('formMessage').textContent = '';
  }
  $('cancelEditButton').addEventListener('click', () => resetForm());
  $('statusFilter').addEventListener('change', loadProperties);

  client.auth.getSession().then(({ data: { session } }) => showDashboard(session));
})();

// ─── CUSTOMER PAGE ───
async function renderMasterCustomer() {
  const customers = await api('/customers');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-customer-page');
  page.querySelector('[data-action="add-customer"]').onclick = () => openAddCustomerModal();
  page.querySelector('#cust-search').oninput = filterCustTable;
  page.querySelector('[data-bind="count"]').textContent = `${customers.length} customer`;
  const tbody = page.querySelector('[data-slot="customer-rows"]');
  customers.forEach(c => {
    const row = cloneTpl('tpl-customer-row');
    row.querySelector('.c-id').textContent = c.id;
    row.querySelector('.c-name').textContent = c.name;
    row.querySelector('.c-email').textContent = c.email;
    row.querySelector('.c-wa').textContent = c.wa;
    row.querySelector('.c-ktp').textContent = c.ktp;
    row.querySelector('.c-room').innerHTML = c.room ? `<span class="badge badge-green">${c.room}</span>` : '-';
    row.querySelector('[data-action="view"]').onclick = () => openCustomerDetail(c.id);
    row.querySelector('[data-action="edit"]').onclick = () => openEditCustomerModal(c.id);
    row.querySelector('[data-action="delete"]').onclick = () => deleteCustomer(c.id);
    tbody.appendChild(row);
  });
  el.appendChild(page);
}

function filterCustTable() {
  const q = document.getElementById('cust-search').value.toLowerCase();
  document.querySelectorAll('#cust-tbody tr').forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

function openAddCustomerModal() {
  const modal = cloneTpl('tpl-modal-add-customer');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('[data-action="save"]').onclick = () => saveNewCustomer();
  openModal(modal);
}

async function saveNewCustomer() {
  try {
    await api('/customers', 'POST', {
      name: document.getElementById('ac-name').value, email: document.getElementById('ac-email').value,
      wa: document.getElementById('ac-wa').value, ktp: document.getElementById('ac-ktp').value,
      emergency1: document.getElementById('ac-em1').value, emergency2: document.getElementById('ac-em2').value
    });
    closeModal(); showToast('Customer berhasil ditambahkan'); navigate('master-customer');
  } catch (e) { showToast(e.message, 'error'); }
}

async function openEditCustomerModal(id) {
  const c = await api('/customers/' + id);
  const modal = cloneTpl('tpl-modal-edit-customer');
  modal.querySelector('.modal-title').textContent = `Edit ${c.name}`;
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('#ec-name').value = c.name;
  modal.querySelector('#ec-email').value = c.email;
  modal.querySelector('#ec-wa').value = c.wa;
  modal.querySelector('#ec-ktp').value = c.ktp;
  modal.querySelector('#ec-em1').value = c.emergency1 || '';
  modal.querySelector('#ec-em2').value = c.emergency2 || '';
  modal.querySelector('[data-action="save"]').onclick = () => saveEditCustomer(c.id);
  openModal(modal);
}

async function saveEditCustomer(id) {
  try {
    await api('/customers/' + id, 'PUT', {
      name: document.getElementById('ec-name').value, email: document.getElementById('ec-email').value,
      wa: document.getElementById('ec-wa').value, ktp: document.getElementById('ec-ktp').value,
      emergency1: document.getElementById('ec-em1').value, emergency2: document.getElementById('ec-em2').value
    });
    closeModal(); showToast('Customer diperbarui'); navigate('master-customer');
  } catch (e) { showToast(e.message, 'error'); }
}

async function openCustomerDetail(id) {
  const c = await api('/customers/' + id);
  const modal = cloneTpl('tpl-modal-customer-detail');
  modal.querySelector('.modal-title').textContent = c.name;
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('.cd-id').textContent = c.id;
  modal.querySelector('.cd-email').textContent = c.email;
  modal.querySelector('.cd-wa').textContent = c.wa;
  modal.querySelector('.cd-ktp').textContent = c.ktp;
  modal.querySelector('.cd-room').textContent = c.room || '-';
  modal.querySelector('.cd-em1').textContent = c.emergency1 || '-';
  modal.querySelector('.cd-em2').textContent = c.emergency2 || '-';
  openModal(modal);
}

function deleteCustomer(id) {
  showConfirm('Hapus Customer?', 'Customer akan dihapus permanen.', async () => {
    try { await api('/customers/' + id, 'DELETE'); showToast('Customer dihapus'); navigate('master-customer'); }
    catch (e) { showToast(e.message, 'error'); }
  });
}

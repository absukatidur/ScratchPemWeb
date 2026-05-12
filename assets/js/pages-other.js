// ─── PINDAH KAMAR PAGE ───
async function renderPindahKamar() {
  const rooms = await api('/rooms');
  const occupied = rooms.filter(r => r.status === 'occupied');
  const empty = rooms.filter(r => r.status === 'empty');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-pindah-kamar-page');
  page.querySelector('.pk-avail-title').textContent = `Kamar Tersedia (${empty.length})`;
  const occSlot = page.querySelector('[data-slot="occupied"]');
  if (occupied.length === 0) {
    occSlot.innerHTML = '<div class="empty-state"><p>Tidak ada kamar terisi</p></div>';
  } else {
    occupied.forEach(r => {
      const item = cloneTpl('tpl-occupied-room-item');
      item.querySelector('.pk-room-id').textContent = r.id;
      item.querySelector('.pk-tenant').textContent = r.tenant;
      item.onclick = () => openPindahModal(r.id, r.tenant);
      occSlot.appendChild(item);
    });
  }
  const empSlot = page.querySelector('[data-slot="empty"]');
  if (empty.length === 0) {
    empSlot.innerHTML = '<div class="empty-state"><p>Tidak ada kamar kosong</p></div>';
  } else {
    empty.forEach(r => {
      const item = cloneTpl('tpl-empty-room-item');
      item.querySelector('.er-id').textContent = r.id;
      item.querySelector('.er-info').textContent = `${r.type} · ${fmtRupiah(r.price)}`;
      empSlot.appendChild(item);
    });
  }
  el.appendChild(page);
}

async function openPindahModal(fromId, tenant) {
  const rooms = await api('/rooms');
  const empty = rooms.filter(r => r.status === 'empty');
  const modal = cloneTpl('tpl-modal-pindah-kamar');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('.pk-tenant-name').value = tenant;
  modal.querySelector('#pk-from').value = fromId;
  modal.querySelector('#pk-start').value = todayStr();
  const sel = modal.querySelector('#pk-to');
  empty.forEach(e => { const o = document.createElement('option'); o.value = e.id; o.textContent = `${e.id} – ${e.type} (${fmtRupiah(e.price)})`; sel.appendChild(o); });
  modal.querySelector('[data-action="confirm"]').onclick = () => doRoomTransfer(fromId, tenant);
  openModal(modal);
}

async function doRoomTransfer(fromRoom, tenant) {
  try {
    await api('/room-transfer', 'POST', {
      fromRoom, toRoom: document.getElementById('pk-to').value, tenant,
      newStart: document.getElementById('pk-start').value,
      newEnd: document.getElementById('pk-end').value,
      note: document.getElementById('pk-note').value
    });
    closeModal(); showToast('Pindah kamar berhasil'); navigate('pindah-kamar');
  } catch (e) { showToast(e.message, 'error'); }
}

// ─── PERBAIKAN PAGE ───
async function renderPerbaikanPage() {
  const repairs = await api('/repairs');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-perbaikan-page');
  page.querySelector('[data-action="add-repair"]').onclick = () => openRepairModal();
  page.querySelector('#rep-search').oninput = filterRepTable;
  const tbody = page.querySelector('[data-slot="repair-rows"]');
  repairs.forEach(r => {
    const row = cloneTpl('tpl-repair-row');
    row.querySelector('.rp-id').textContent = r.id;
    row.querySelector('.rp-target').textContent = r.target;
    row.querySelector('.rp-issue').textContent = r.issue;
    row.querySelector('.rp-reported').textContent = r.reported;
    row.querySelector('.rp-tech').textContent = r.tech;
    row.querySelector('.rp-status').innerHTML = statusBadge(r.status);
    row.querySelector('[data-action="update"]').onclick = () => openUpdateRepairModal(r.id);
    row.querySelector('[data-action="delete"]').onclick = () => deleteRepair(r.id);
    tbody.appendChild(row);
  });
  el.appendChild(page);
}

function filterRepTable() {
  const q = document.getElementById('rep-search').value.toLowerCase();
  document.querySelectorAll('#rep-tbody tr').forEach(tr => { tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none'; });
}

async function openRepairModal() {
  const rooms = await api('/rooms');
  const facilities = await api('/facilities');
  const modal = cloneTpl('tpl-modal-add-repair');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  const targetSel = modal.querySelector('#nr-target');
  rooms.forEach(r => { const o = document.createElement('option'); o.value = `Kamar ${r.id}`; o.textContent = `Kamar ${r.id}`; o.className = 'room-opt'; targetSel.appendChild(o); });
  facilities.forEach(f => { const o = document.createElement('option'); o.value = f.name; o.textContent = f.name; o.className = 'fac-opt'; o.style.display = 'none'; targetSel.appendChild(o); });
  modal.querySelector('#nr-type').onchange = () => {
    const type = document.getElementById('nr-type').value;
    document.querySelectorAll('#nr-target option').forEach(o => {
      if (type === 'kamar') o.style.display = o.classList.contains('fac-opt') ? 'none' : '';
      else o.style.display = o.classList.contains('room-opt') ? 'none' : '';
    });
    document.getElementById('nr-target').selectedIndex = 0;
  };
  modal.querySelector('[data-action="save"]').onclick = () => saveNewRepair();
  openModal(modal);
}

async function saveNewRepair() {
  try {
    await api('/repairs', 'POST', {
      target: document.getElementById('nr-target').value, type: document.getElementById('nr-type').value,
      issue: document.getElementById('nr-issue').value, tech: document.getElementById('nr-tech').value || '-'
    });
    closeModal(); showToast('Laporan berhasil disimpan'); navigate('perbaikan');
  } catch (e) { showToast(e.message, 'error'); }
}

async function openUpdateRepairModal(id) {
  const r = await api('/repairs/' + id);
  const modal = cloneTpl('tpl-modal-update-repair');
  modal.querySelector('.modal-title').textContent = `Update ${r.id}`;
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('.ur-target').textContent = r.target;
  modal.querySelector('.ur-issue').textContent = r.issue;
  modal.querySelector('#ur-status').value = r.status;
  modal.querySelector('#ur-tech').value = r.tech;
  modal.querySelector('[data-action="save"]').onclick = () => saveUpdateRepair(r.id);
  openModal(modal);
}

async function saveUpdateRepair(id) {
  try {
    await api('/repairs/' + id, 'PUT', { status: document.getElementById('ur-status').value, tech: document.getElementById('ur-tech').value });
    closeModal(); showToast('Perbaikan diperbarui'); navigate('perbaikan');
  } catch (e) { showToast(e.message, 'error'); }
}

function deleteRepair(id) {
  showConfirm('Hapus Laporan?', 'Laporan perbaikan akan dihapus.', async () => {
    try { await api('/repairs/' + id, 'DELETE'); showToast('Laporan dihapus'); navigate('perbaikan'); }
    catch (e) { showToast(e.message, 'error'); }
  });
}

// ─── FASILITAS PAGE ───
async function renderFasilitasPage() {
  const facilities = await api('/facilities');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-fasilitas-page');
  page.querySelector('[data-action="add-facility"]').onclick = () => openAddFacilityModal();
  const grid = page.querySelector('[data-slot="facility-cards"]');
  facilities.forEach(f => {
    const card = cloneTpl('tpl-facility-card');
    card.querySelector('.fc-status').innerHTML = statusBadge(f.status);
    card.querySelector('.fc-name').textContent = f.name;
    card.querySelector('.fc-meta').textContent = `Lantai ${f.floor} · ${f.id}`;
    card.querySelector('.fc-desc').textContent = f.desc;
    card.querySelector('[data-action="edit"]').onclick = () => openEditFacilityModal(f.id);
    card.querySelector('[data-action="delete"]').onclick = () => deleteFacility(f.id);
    grid.appendChild(card);
  });
  el.appendChild(page);
}

function openAddFacilityModal() {
  const modal = cloneTpl('tpl-modal-add-facility');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('[data-action="save"]').onclick = () => saveNewFacility();
  openModal(modal);
}

async function saveNewFacility() {
  try {
    await api('/facilities', 'POST', {
      name: document.getElementById('af-name').value, floor: document.getElementById('af-floor').value,
      desc: document.getElementById('af-desc').value, status: document.getElementById('af-status').value
    });
    closeModal(); showToast('Fasilitas ditambahkan'); navigate('fasilitas');
  } catch (e) { showToast(e.message, 'error'); }
}

async function openEditFacilityModal(id) {
  const f = await api('/facilities/' + id);
  const modal = cloneTpl('tpl-modal-edit-facility');
  modal.querySelector('.modal-title').textContent = `Edit ${f.name}`;
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('#ef-name').value = f.name;
  modal.querySelector('#ef-floor').value = f.floor;
  modal.querySelector('#ef-status').value = f.status;
  modal.querySelector('#ef-desc').value = f.desc;
  modal.querySelector('[data-action="save"]').onclick = () => saveEditFacility(f.id);
  openModal(modal);
}

async function saveEditFacility(id) {
  try {
    await api('/facilities/' + id, 'PUT', {
      name: document.getElementById('ef-name').value, floor: document.getElementById('ef-floor').value,
      desc: document.getElementById('ef-desc').value, status: document.getElementById('ef-status').value
    });
    closeModal(); showToast('Fasilitas diperbarui'); navigate('fasilitas');
  } catch (e) { showToast(e.message, 'error'); }
}

function deleteFacility(id) {
  showConfirm('Hapus Fasilitas?', 'Fasilitas akan dihapus.', async () => {
    try { await api('/facilities/' + id, 'DELETE'); showToast('Fasilitas dihapus'); navigate('fasilitas'); }
    catch (e) { showToast(e.message, 'error'); }
  });
}

// ─── LOG PAGE ───
async function renderLogPage() {
  const logs = await api('/logs');
  const icons = { order: 'file-text', room: 'door-open', customer: 'user', invoice: 'send', repair: 'wrench' };
  const colors = { order: 'ic-blue', room: 'ic-green', customer: 'ic-purple', invoice: 'ic-amber', repair: 'ic-red' };
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-log-page');
  page.querySelector('#log-search').oninput = filterLogList;
  page.querySelector('[data-bind="count"]').textContent = `${logs.length} aktivitas`;
  const list = page.querySelector('[data-slot="log-items"]');
  logs.forEach(l => {
    const item = cloneTpl('tpl-log-item');
    item.querySelector('.act-dot').classList.add(colors[l.type] || 'ic-gray');
    item.querySelector('.act-dot i').setAttribute('data-lucide', icons[l.type] || 'circle');
    item.querySelector('.act-title').textContent = l.action;
    item.querySelector('.act-detail').textContent = l.detail;
    item.querySelector('.log-time').textContent = l.time;
    list.appendChild(item);
  });
  el.appendChild(page);
}

function filterLogList() {
  const q = document.getElementById('log-search').value.toLowerCase();
  document.querySelectorAll('#log-list .activity-item').forEach(el => { el.style.display = el.textContent.toLowerCase().includes(q) ? '' : 'none'; });
}

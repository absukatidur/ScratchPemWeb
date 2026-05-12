// ─── MASTER KAMAR PAGE ───
async function renderMasterKamar() {
  const rooms = await api('/rooms');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-master-kamar-page');

  page.querySelector('[data-action="add-room"]').onclick = () => openAddKamarModal();
  page.querySelector('#room-search').oninput = filterRoomTable;
  page.querySelector('[data-bind="count"]').textContent = `Menampilkan ${rooms.length} kamar`;

  const tbody = page.querySelector('[data-slot="room-rows"]');
  rooms.forEach(r => {
    const row = cloneTpl('tpl-room-table-row');
    row.querySelector('.r-id').textContent = r.id;
    row.querySelector('.r-type').textContent = r.type;
    row.querySelector('.r-floor').textContent = `Lantai ${r.floor}`;
    row.querySelector('.r-rent').textContent = r.rent;
    row.querySelector('.r-price').textContent = fmtRupiah(r.price);
    row.querySelector('.r-status').innerHTML = statusBadge(r.status);
    row.querySelector('[data-action="view"]').onclick = () => showRoomDetail(r.id);
    row.querySelector('[data-action="edit"]').onclick = () => openEditKamarModal(r.id);
    row.querySelector('[data-action="delete"]').onclick = () => deleteRoom(r.id);
    tbody.appendChild(row);
  });

  el.appendChild(page);
}

function filterRoomTable() {
  const q = document.getElementById('room-search').value.toLowerCase();
  document.querySelectorAll('#room-tbody tr').forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

function openAddKamarModal() {
  const modal = cloneTpl('tpl-modal-add-room');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('[data-action="save"]').onclick = () => saveNewRoom();
  openModal(modal);
}

async function saveNewRoom() {
  try {
    await api('/rooms', 'POST', {
      id: document.getElementById('mk-id').value,
      floor: parseInt(document.getElementById('mk-floor').value),
      type: document.getElementById('mk-type').value,
      rent: document.getElementById('mk-rent').value,
      price: parseInt(document.getElementById('mk-price').value),
      facilities: document.getElementById('mk-fac').value
    });
    closeModal(); showToast('Kamar berhasil ditambahkan'); navigate('master-kamar');
  } catch (e) { showToast(e.message, 'error'); }
}

async function openEditKamarModal(id) {
  const r = await api('/rooms/' + id);
  const modal = cloneTpl('tpl-modal-edit-room');
  modal.querySelector('.modal-title').textContent = `Edit Kamar ${r.id}`;
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('#ek-floor').value = r.floor;
  modal.querySelector('#ek-type').value = r.type;
  modal.querySelector('#ek-rent').value = r.rent;
  modal.querySelector('#ek-price').value = r.price;
  modal.querySelector('#ek-fac').value = r.facilities || '';
  modal.querySelector('[data-action="save"]').onclick = () => saveEditRoom(r.id);
  openModal(modal);
}

async function saveEditRoom(id) {
  try {
    await api('/rooms/' + id, 'PUT', {
      floor: parseInt(document.getElementById('ek-floor').value),
      type: document.getElementById('ek-type').value,
      rent: document.getElementById('ek-rent').value,
      price: parseInt(document.getElementById('ek-price').value),
      facilities: document.getElementById('ek-fac').value
    });
    closeModal(); showToast('Kamar berhasil diperbarui'); navigate(currentPage);
  } catch (e) { showToast(e.message, 'error'); }
}

function deleteRoom(id) {
  showConfirm('Hapus Kamar?', `Kamar ${id} akan dihapus permanen.`, async () => {
    try { await api('/rooms/' + id, 'DELETE'); showToast('Kamar dihapus'); navigate(currentPage); }
    catch (e) { showToast(e.message, 'error'); }
  });
}

async function showRoomDetail(id) {
  const r = await api('/rooms/' + id);
  const modal = cloneTpl('tpl-modal-room-detail');
  modal.querySelector('.modal-title').textContent = `Detail Kamar ${r.id}`;
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('.rd-badge').innerHTML = statusBadge(r.status);
  modal.querySelector('#rd-status').value = r.status;
  modal.querySelector('.rd-id').textContent = r.id;
  modal.querySelector('.rd-floor').textContent = `Lantai ${r.floor}`;
  modal.querySelector('.rd-type').textContent = r.type;
  modal.querySelector('.rd-rent').textContent = r.rent;
  modal.querySelector('.rd-price').textContent = fmtRupiah(r.price);
  modal.querySelector('.rd-tenant').textContent = r.tenant;
  modal.querySelector('.rd-until').textContent = r.until;
  modal.querySelector('.rd-fac').textContent = r.facilities || '-';
  modal.querySelector('[data-action="save-status"]').onclick = () => saveRoomStatus(r.id);
  openModal(modal);
}

async function saveRoomStatus(id) {
  const status = document.getElementById('rd-status').value;
  try {
    const update = { status };
    if (status !== 'occupied') { update.tenant = '-'; update.until = '-'; }
    await api('/rooms/' + id, 'PUT', update);
    closeModal(); showToast('Status kamar diperbarui'); navigate(currentPage);
  } catch (e) { showToast(e.message, 'error'); }
}

// ─── MANAJEMEN KAMAR PAGE ───
async function renderManajemenKamar() {
  const rooms = await api('/rooms');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-manajemen-kamar-page');

  page.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      page.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (btn.dataset.tab === 'overview') renderKamarOverview(rooms);
      else renderKamarList(rooms);
    };
  });

  el.appendChild(page);
  window._cachedRooms = rooms;
  renderKamarOverview(rooms);
}

function renderKamarOverview(rooms) {
  const occupied = rooms.filter(r => r.status === 'occupied').length;
  const empty = rooms.filter(r => r.status === 'empty').length;
  const cleaning = rooms.filter(r => r.status === 'cleaning').length;
  const maint = rooms.filter(r => r.status === 'maintenance').length;
  const container = document.getElementById('kamar-tab-content');
  container.innerHTML = '';

  // Legend
  const legend = document.createElement('div');
  legend.className = 'legend';
  [
    { color: 'var(--green-400)', text: `Terisi (${occupied})` },
    { color: 'var(--blue-400)', text: `Kosong (${empty})` },
    { color: 'var(--amber-400)', text: `Cleaning (${cleaning})` },
    { color: 'var(--red-400)', text: `Maintenance (${maint})` },
  ].forEach(ld => {
    const li = cloneTpl('tpl-legend-item');
    li.querySelector('.legend-dot').style.background = ld.color;
    li.querySelector('.legend-text').textContent = ld.text;
    legend.appendChild(li);
  });
  container.appendChild(legend);

  // Room grid
  const grid = document.createElement('div');
  grid.className = 'room-grid';
  rooms.forEach(r => {
    const cell = cloneTpl('tpl-room-cell');
    cell.classList.add(r.status);
    cell.querySelector('.room-num').textContent = r.id;
    cell.querySelector('.room-type').textContent = r.type;
    const st = r.status === 'occupied' ? (r.tenant || '').split(' ')[0] : r.status === 'empty' ? 'Kosong' : r.status === 'cleaning' ? 'Cleaning' : 'Perbaikan';
    cell.querySelector('.room-status-text').textContent = st;
    cell.onclick = () => showRoomDetail(r.id);
    grid.appendChild(cell);
  });
  container.appendChild(grid);
  lucide.createIcons();
}

function renderKamarList(rooms) {
  const container = document.getElementById('kamar-tab-content');
  container.innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card';
  card.style.padding = '0';
  const tableWrap = document.createElement('div');
  tableWrap.className = 'table-wrap';
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML = '<tr><th>Kamar</th><th>Tipe</th><th>Penghuni</th><th>Harga</th><th>Status</th><th>Aksi</th></tr>';
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  rooms.forEach(r => {
    const row = cloneTpl('tpl-kamar-list-row');
    row.querySelector('.kl-id').textContent = r.id;
    row.querySelector('.kl-floor').textContent = `Lantai ${r.floor}`;
    row.querySelector('.kl-type').textContent = r.type;
    const tenantEl = row.querySelector('.kl-tenant');
    if (r.tenant !== '-') tenantEl.innerHTML = `<span style="font-weight:500">${r.tenant}</span>`;
    else tenantEl.textContent = '-';
    row.querySelector('.kl-price').textContent = fmtRupiah(r.price);
    row.querySelector('.kl-status').innerHTML = statusBadge(r.status);
    row.querySelector('[data-action="edit-status"]').onclick = () => showRoomDetail(r.id);
    tbody.appendChild(row);
  });
  table.appendChild(tbody);
  tableWrap.appendChild(table);
  card.appendChild(tableWrap);
  container.appendChild(card);
  lucide.createIcons();
}

// ─── ORDER PAGE ───
async function renderOrderPage() {
  const orders = await api('/orders');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-order-page');
  page.querySelector('[data-action="add-order"]').onclick = () => openOrderModal();
  page.querySelector('#ord-search').oninput = filterOrdTable;
  page.querySelector('[data-bind="count"]').textContent = `${orders.length} order`;
  const tbody = page.querySelector('[data-slot="order-rows"]');
  orders.forEach(o => {
    const row = cloneTpl('tpl-order-row');
    row.querySelector('.o-id').textContent = o.id;
    row.querySelector('.o-customer').textContent = o.customer;
    row.querySelector('.o-room').textContent = o.room;
    row.querySelector('.o-start').textContent = o.start;
    row.querySelector('.o-end').textContent = `s/d ${o.end}`;
    row.querySelector('.o-type').textContent = o.type;
    row.querySelector('.o-total').textContent = fmtRupiah(o.total);
    row.querySelector('.o-status').innerHTML = statusBadge(o.status);
    const actions = row.querySelector('.o-actions');
    const viewBtn = document.createElement('button');
    viewBtn.className = 'btn btn-secondary btn-sm';
    viewBtn.innerHTML = '<i data-lucide="eye" style="width:12px;height:12px"></i>';
    viewBtn.onclick = () => openOrderDetail(o.id);
    actions.appendChild(viewBtn);
    if (o.status === 'pending') {
      const paidBtn = document.createElement('button');
      paidBtn.className = 'btn btn-success btn-sm';
      paidBtn.textContent = 'Lunas';
      paidBtn.onclick = () => markOrderPaid(o.id);
      actions.appendChild(paidBtn);
    }
    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.innerHTML = '<i data-lucide="trash-2" style="width:12px;height:12px"></i>';
    delBtn.onclick = () => deleteOrder(o.id);
    actions.appendChild(delBtn);
    tbody.appendChild(row);
  });
  el.appendChild(page);
}

function filterOrdTable() {
  const q = document.getElementById('ord-search').value.toLowerCase();
  document.querySelectorAll('#ord-tbody tr').forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

async function openOrderModal() {
  const customers = await api('/customers');
  const rooms = await api('/rooms');
  const emptyRooms = rooms.filter(r => r.status === 'empty');
  const modal = cloneTpl('tpl-modal-add-order');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });

  const custSel = modal.querySelector('#no-cust');
  customers.forEach(c => { const o = document.createElement('option'); o.value = c.name; o.textContent = c.name; custSel.appendChild(o); });

  const roomSel = modal.querySelector('#no-room');
  emptyRooms.forEach(r => { const o = document.createElement('option'); o.value = r.id; o.dataset.price = r.price; o.textContent = `${r.id} - ${r.type} (${fmtRupiah(r.price)})`; roomSel.appendChild(o); });

  modal.querySelector('#no-start').value = todayStr();
  const updatePrice = () => {
    const opt = roomSel.options[roomSel.selectedIndex];
    const price = parseInt(opt?.dataset?.price || 0);
    const type = modal.querySelector('#no-type').value;
    let total = price;
    if (type === 'Tahunan') total = price * 12;
    modal.querySelector('#no-total-display').textContent = fmtRupiah(total);
    const start = modal.querySelector('#no-start').value;
    if (start) {
      const d = new Date(start);
      if (type === 'Harian') d.setDate(d.getDate() + 1);
      else if (type === 'Bulanan') d.setMonth(d.getMonth() + 1);
      else d.setFullYear(d.getFullYear() + 1);
      modal.querySelector('#no-end').value = d.toISOString().slice(0, 10);
    }
  };
  roomSel.onchange = updatePrice;
  modal.querySelector('#no-type').onchange = updatePrice;
  modal.querySelector('#no-start').onchange = updatePrice;
  modal.querySelector('#no-end').onchange = updatePrice;
  modal.querySelector('[data-action="save"]').onclick = () => saveNewOrder();
  openModal(modal);
}

async function saveNewOrder() {
  const sel = document.getElementById('no-room');
  const opt = sel.options[sel.selectedIndex];
  const price = parseInt(opt?.dataset?.price || 0);
  const type = document.getElementById('no-type').value;
  let total = price;
  if (type === 'Tahunan') total = price * 12;
  try {
    await api('/orders', 'POST', {
      customer: document.getElementById('no-cust').value,
      room: document.getElementById('no-room').value,
      type, start: document.getElementById('no-start').value,
      end: document.getElementById('no-end').value, total
    });
    closeModal(); showToast('Order berhasil dibuat'); navigate('order');
  } catch (e) { showToast(e.message, 'error'); }
}

async function openOrderDetail(id) {
  const o = await api('/orders/' + id);
  const modal = cloneTpl('tpl-modal-order-detail');
  modal.querySelector('.modal-title').textContent = `Detail Order ${o.id}`;
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('.od-badge').innerHTML = statusBadge(o.status);
  modal.querySelector('.od-customer').textContent = o.customer;
  modal.querySelector('.od-room').textContent = o.room;
  modal.querySelector('.od-type').textContent = o.type;
  modal.querySelector('.od-start').textContent = o.start;
  modal.querySelector('.od-end').textContent = o.end;
  modal.querySelector('.od-total').textContent = fmtRupiah(o.total);
  const footer = modal.querySelector('[data-slot="detail-footer"]');
  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn btn-secondary';
  closeBtn.textContent = 'Tutup';
  closeBtn.onclick = () => closeModal();
  footer.appendChild(closeBtn);
  if (o.status === 'pending') {
    const paidBtn = document.createElement('button');
    paidBtn.className = 'btn btn-success';
    paidBtn.textContent = 'Tandai Lunas';
    paidBtn.onclick = () => markOrderPaid(o.id);
    footer.appendChild(paidBtn);
  }
  openModal(modal);
}

async function markOrderPaid(id) {
  try { await api('/orders/' + id, 'PUT', { status: 'paid' }); closeModal(); showToast('Order ditandai lunas'); navigate(currentPage); }
  catch (e) { showToast(e.message, 'error'); }
}

function deleteOrder(id) {
  showConfirm('Hapus Order?', `Order ${id} akan dihapus.`, async () => {
    try { await api('/orders/' + id, 'DELETE'); showToast('Order dihapus'); navigate(currentPage); }
    catch (e) { showToast(e.message, 'error'); }
  });
}

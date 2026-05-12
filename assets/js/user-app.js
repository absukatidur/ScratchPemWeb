// ═══════════════════════════════════════════
// KosManager — User Portal App
// ═══════════════════════════════════════════

let currentPage = 'dashboard';
let userData = null;

const pageTitles = {
  dashboard: 'Dashboard', tagihan: 'Tagihan & Pembayaran',
  perbaikan: 'Perbaikan', fasilitas: 'Fasilitas Kos',
  profil: 'Profil Saya', layanan: 'Layanan Pengajuan'
};

// ─── AUTH CHECK ───
async function checkAuth() {
  try {
    const res = await fetch('api/auth/me');
    const data = await res.json();
    if (!res.ok || data.role !== 'user') { window.location.href = 'login.html'; return; }
    userData = data;
    document.getElementById('user-subtitle').textContent = `Halo, ${data.name}`;
    document.getElementById('user-avatar').textContent = data.name.charAt(0).toUpperCase();
  } catch { window.location.href = 'login.html'; }
}

async function doLogout() {
  await fetch('api/auth/logout', { method: 'POST' });
  window.location.href = 'login.html';
}

// ─── NAVIGATION ───
async function navigate(page) {
  currentPage = page;
  document.getElementById('page-title').textContent = pageTitles[page] || page;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => {
    if (b.getAttribute('onclick') && b.getAttribute('onclick').includes("'" + page + "'")) b.classList.add('active');
  });
  const el = document.getElementById('page-content');
  el.innerHTML = '<div style="text-align:center;padding:60px;color:var(--slate-400)">Memuat...</div>';
  try {
    const renders = {
      dashboard: renderUserDashboard, tagihan: renderUserTagihan,
      perbaikan: renderUserRepairs, fasilitas: renderUserFacilities,
      profil: renderUserProfile, layanan: renderUserRequests
    };
    if (renders[page]) await renders[page]();
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><p>Error: ${err.message}</p></div>`;
  }
  lucide.createIcons();
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

// ═══ 1. DASHBOARD ═══
async function renderUserDashboard() {
  const d = await api('/user/dashboard');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-user-dashboard');

  page.querySelector('.ud-greeting').textContent = `Selamat datang, ${d.customer.name} 👋`;
  const now = new Date();
  page.querySelector('.ud-date').textContent = now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  // Room info
  if (d.room) {
    page.querySelector('.ud-room-id').textContent = `Kamar ${d.room.id}`;
    page.querySelector('.ud-room-meta').textContent = `Lantai ${d.room.floor} · ${d.room.type}`;
    page.querySelector('.ud-room-badge').innerHTML = statusBadge(d.room.status);
    page.querySelector('.ud-room-type').textContent = `${d.room.type} (${d.room.rent})`;
    page.querySelector('.ud-room-price').textContent = fmtRupiah(d.room.price);
    page.querySelector('.ud-room-fac').textContent = d.room.facilities || '-';
    const until = d.room.until;
    if (until && until !== '-') {
      const diff = Math.ceil((new Date(until) - now) / 86400000);
      let cls = 'ok', label = `${diff} hari lagi`;
      if (diff <= 7) { cls = 'danger'; label = diff <= 0 ? 'Sudah lewat!' : `${diff} hari lagi!`; }
      else if (diff <= 30) { cls = 'warning'; }
      page.querySelector('.ud-room-until').innerHTML = `${until} <span class="lease-countdown ${cls}">${label}</span>`;
    } else {
      page.querySelector('.ud-room-until').textContent = '-';
    }
  }

  // Alerts for pending orders
  const alerts = page.querySelector('[data-slot="alerts"]');
  d.pendingOrders.forEach(o => {
    const alert = cloneTpl('tpl-user-alert');
    alert.classList.add('alert-warning');
    alert.querySelector('.alert-text').textContent = `Tagihan ${o.id} sebesar ${fmtRupiah(o.total)} belum dibayar`;
    alert.querySelector('.alert-action').textContent = 'Bayar';
    alert.querySelector('.alert-action').onclick = () => { navigate('tagihan'); };
    alerts.appendChild(alert);
  });

  // Stats
  const stats = page.querySelector('[data-slot="stats"]');
  const statData = [
    { icon: 'receipt', color: 'ic-blue', label: 'Total Tagihan', value: d.pendingOrders.length, sub: 'belum dibayar' },
    { icon: 'wrench', color: 'ic-amber', label: 'Perbaikan Aktif', value: d.repairs.filter(r => r.status !== 'done').length, sub: 'sedang proses' },
    { icon: 'file-text', color: 'ic-purple', label: 'Pengajuan', value: d.requests.filter(r => r.status === 'pending').length, sub: 'menunggu' },
  ];
  statData.forEach(s => {
    const card = cloneTpl('tpl-stat-card');
    card.querySelector('.icon-wrap').classList.add(s.color);
    card.querySelector('.icon-wrap i').setAttribute('data-lucide', s.icon);
    card.querySelector('.label').textContent = s.label;
    card.querySelector('.value').textContent = s.value;
    card.querySelector('.sub').textContent = s.sub;
    stats.appendChild(card);
  });

  el.appendChild(page);
}

// ═══ 2. TAGIHAN / BILLING ═══
async function renderUserTagihan() {
  const d = await api('/user/dashboard');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-user-tagihan');
  const tbody = page.querySelector('[data-slot="order-rows"]');

  const allOrders = [...d.pendingOrders, ...d.recentOrders];
  const unique = [...new Map(allOrders.map(o => [o.id, o])).values()];
  unique.sort((a, b) => b.id.localeCompare(a.id));

  unique.forEach(o => {
    const row = cloneTpl('tpl-user-order-row');
    row.querySelector('.uo-id').textContent = o.id;
    row.querySelector('.uo-start').textContent = o.start;
    row.querySelector('.uo-end').textContent = `s/d ${o.end}`;
    row.querySelector('.uo-type').textContent = o.type;
    row.querySelector('.uo-total').textContent = fmtRupiah(o.total);
    row.querySelector('.uo-status').innerHTML = statusBadge(o.status);
    const actionTd = row.querySelector('.uo-action');
    if (o.status === 'pending') {
      const btn = document.createElement('button');
      btn.className = 'btn btn-success btn-sm';
      btn.innerHTML = '<i data-lucide="credit-card" style="width:12px;height:12px"></i> Bayar';
      btn.onclick = () => openPaymentModal(o);
      actionTd.appendChild(btn);
    } else {
      actionTd.innerHTML = '<span style="font-size:12px;color:var(--green-600)">✓ Lunas</span>';
    }
    tbody.appendChild(row);
  });

  if (unique.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--slate-400);padding:40px">Tidak ada tagihan</td></tr>';
  }

  el.appendChild(page);
}

function openPaymentModal(order) {
  const modal = cloneTpl('tpl-modal-payment');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  modal.querySelector('.pay-total').textContent = fmtRupiah(order.total);
  modal.querySelector('.pay-order-id').textContent = `Order: ${order.id} · ${order.room} · ${order.type}`;

  const methods = modal.querySelector('[data-slot="methods"]');
  const payBtn = modal.querySelector('[data-action="pay"]');
  const detailSlot = modal.querySelector('[data-slot="pay-detail"]');
  let selectedMethod = null;

  const payMethods = [
    { group: 'Virtual Account (VA)', items: [
      { id: 'bca', name: 'BCA', color: '#003B7B', desc: 'Virtual Account' },
      { id: 'mandiri', name: 'Mandiri', color: '#003882', desc: 'Virtual Account' },
      { id: 'bni', name: 'BNI', color: '#E35A14', desc: 'Virtual Account' },
      { id: 'bri', name: 'BRI', color: '#00529C', desc: 'Virtual Account' },
    ]},
    { group: 'e-Wallet', items: [
      { id: 'gopay', name: 'GoPay', color: '#00AED6', desc: 'Saldo GoPay' },
      { id: 'ovo', name: 'OVO', color: '#4C3494', desc: 'Saldo OVO' },
      { id: 'shopeepay', name: 'ShopeePay', color: '#EE4D2D', desc: 'Saldo ShopeePay' },
      { id: 'dana', name: 'DANA', color: '#108EE9', desc: 'Saldo DANA' },
    ]},
  ];

  payMethods.forEach(g => {
    const grp = document.createElement('div');
    grp.className = 'pay-method-group';
    grp.innerHTML = `<div class="pay-group-title">${g.group}</div>`;
    g.items.forEach(m => {
      const btn = document.createElement('button');
      btn.className = 'pay-method-btn';
      btn.innerHTML = `<div class="pm-icon" style="background:${m.color}">${m.name.substring(0, 3).toUpperCase()}</div>
        <div><div class="pm-name">${m.name}</div><div class="pm-desc">${m.desc}</div></div>`;
      btn.onclick = () => {
        methods.querySelectorAll('.pay-method-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedMethod = m;
        payBtn.style.display = 'inline-flex';
        // Show VA / wallet detail
        const vaNum = '8800' + Math.floor(1000000000 + Math.random() * 9000000000);
        detailSlot.style.display = 'block';
        if (g.group.includes('VA')) {
          detailSlot.innerHTML = `<div class="pay-va-label">Nomor Virtual Account ${m.name}</div>
            <div class="pay-va-number">${vaNum.match(/.{1,4}/g).join(' ')}</div>
            <div class="pay-va-hint">Transfer sesuai nominal ke nomor VA di atas</div>`;
        } else {
          detailSlot.innerHTML = `<div class="pay-va-label">Pembayaran via ${m.name}</div>
            <div style="font-size:14px;color:var(--slate-600);margin:8px 0">Anda akan diarahkan ke aplikasi ${m.name}</div>
            <div class="pay-va-hint">Pastikan saldo mencukupi</div>`;
        }
        lucide.createIcons();
      };
      grp.appendChild(btn);
    });
    methods.appendChild(grp);
  });

  payBtn.onclick = async () => {
    if (!selectedMethod) return;
    payBtn.disabled = true;
    payBtn.querySelector('span')?.remove();
    try {
      await api('/user/pay/' + order.id, 'POST', { method: selectedMethod.name });
      closeModal();
      showToast(`Pembayaran ${order.id} via ${selectedMethod.name} berhasil!`);
      navigate('tagihan');
    } catch (e) { showToast(e.message, 'error'); payBtn.disabled = false; }
  };

  openModal(modal);
}

// ═══ 3. PERBAIKAN ═══
async function renderUserRepairs() {
  const d = await api('/user/dashboard');
  const facilities = await api('/facilities');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-user-repairs');

  page.querySelector('[data-action="add-repair"]').onclick = () => openUserRepairModal(d.customer, facilities);

  const tbody = page.querySelector('[data-slot="repair-rows"]');
  // Get all repairs for this user's room + general
  const allRepairs = await api('/repairs');
  const roomTarget = 'Kamar ' + (d.customer.room || '');
  const myRepairs = allRepairs.filter(r => r.target === roomTarget || r.type === 'fasum');

  myRepairs.forEach(r => {
    const row = cloneTpl('tpl-user-repair-row');
    row.querySelector('.ur-id').textContent = r.id;
    row.querySelector('.ur-target').textContent = r.target;
    row.querySelector('.ur-issue').textContent = r.issue;
    row.querySelector('.ur-status').innerHTML = statusBadge(r.status);
    row.querySelector('.ur-tech').textContent = r.tech;
    tbody.appendChild(row);
  });

  if (myRepairs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--slate-400);padding:40px">Tidak ada laporan</td></tr>';
  }

  el.appendChild(page);
}

function openUserRepairModal(customer, facilities) {
  const modal = cloneTpl('tpl-modal-user-repair');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });

  const typeSel = modal.querySelector('#urp-type');
  const fasumGroup = modal.querySelector('#urp-fasum-group');
  const fasumSel = modal.querySelector('#urp-fasum');

  facilities.forEach(f => {
    const o = document.createElement('option');
    o.value = f.name; o.textContent = f.name;
    fasumSel.appendChild(o);
  });

  typeSel.onchange = () => {
    fasumGroup.style.display = typeSel.value === 'fasum' ? 'block' : 'none';
  };

  modal.querySelector('[data-action="save"]').onclick = async () => {
    const type = typeSel.value;
    const target = type === 'kamar' ? `Kamar ${customer.room}` : fasumSel.value;
    try {
      await api('/repairs', 'POST', {
        target, type,
        issue: document.getElementById('urp-issue').value,
        tech: '-'
      });
      closeModal();
      showToast('Laporan kerusakan terkirim');
      navigate('perbaikan');
    } catch (e) { showToast(e.message, 'error'); }
  };

  openModal(modal);
}

// ═══ 4. FASILITAS ═══
async function renderUserFacilities() {
  const facilities = await api('/facilities');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-user-facilities');
  const grid = page.querySelector('[data-slot="facility-cards"]');

  facilities.forEach(f => {
    const card = cloneTpl('tpl-user-facility-card');
    card.querySelector('.ufc-status').innerHTML = statusBadge(f.status);
    card.querySelector('.ufc-name').textContent = f.name;
    card.querySelector('.ufc-meta').textContent = `Lantai ${f.floor} · ${f.id}`;
    card.querySelector('.ufc-desc').textContent = f.desc;
    grid.appendChild(card);
  });

  el.appendChild(page);
}

// ═══ 5. PROFIL ═══
async function renderUserProfile() {
  const d = await api('/user/dashboard');
  const c = d.customer;
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-user-profile');

  page.querySelector('#profile-avatar').textContent = c.name.charAt(0).toUpperCase();
  page.querySelector('.prof-name').textContent = c.name;
  page.querySelector('.prof-room').textContent = c.room ? `Kamar ${c.room}` : 'Belum ada kamar';
  page.querySelector('.prof-id').textContent = c.id;
  page.querySelector('.prof-email').textContent = c.email;
  page.querySelector('.prof-wa').textContent = c.wa;
  page.querySelector('.prof-ktp').textContent = c.ktp;
  page.querySelector('.prof-em1').textContent = c.emergency1 || '-';
  page.querySelector('.prof-em2').textContent = c.emergency2 || '-';

  el.appendChild(page);
}

// ═══ 6. LAYANAN / REQUESTS ═══
async function renderUserRequests() {
  const requests = await api('/requests');
  const rooms = await api('/rooms');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-user-requests');

  page.querySelector('[data-action="req-pindah"]').onclick = () => openReqPindahModal(rooms);
  page.querySelector('[data-action="req-checkout"]').onclick = () => openReqCheckoutModal();

  const tbody = page.querySelector('[data-slot="request-rows"]');
  requests.forEach(r => {
    const row = cloneTpl('tpl-user-request-row');
    row.querySelector('.rq-id').textContent = r.id;
    row.querySelector('.rq-type').innerHTML = r.type === 'pindah'
      ? '<span class="badge badge-blue">Pindah</span>'
      : '<span class="badge badge-amber">Checkout</span>';
    const detail = JSON.parse(r.detail || '{}');
    row.querySelector('.rq-detail').textContent = r.type === 'pindah'
      ? `Ke ${detail.toRoom || '?'} — ${detail.reason || ''}`
      : `${detail.date || ''} — ${detail.reason || ''}`;
    row.querySelector('.rq-date').textContent = r.created_at ? r.created_at.substring(0, 10) : '-';
    const statusMap = { pending: 'badge-amber', approved: 'badge-green', rejected: 'badge-red' };
    const statusText = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' };
    row.querySelector('.rq-status').innerHTML = `<span class="badge ${statusMap[r.status]}">${statusText[r.status]}</span>`;
    if (r.admin_note) {
      const noteEl = document.createElement('div');
      noteEl.style.cssText = 'font-size:11px;color:var(--slate-400);margin-top:2px;font-style:italic';
      noteEl.textContent = `Admin: ${r.admin_note}`;
      row.querySelector('.rq-detail').appendChild(noteEl);
    }
    tbody.appendChild(row);
  });

  if (requests.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--slate-400);padding:40px">Belum ada pengajuan</td></tr>';
  }

  el.appendChild(page);
}

function openReqPindahModal(rooms) {
  const emptyRooms = rooms.filter(r => r.status === 'empty');
  const modal = cloneTpl('tpl-modal-req-pindah');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });

  const sel = modal.querySelector('#rp-room');
  emptyRooms.forEach(r => {
    const o = document.createElement('option');
    o.value = r.id;
    o.textContent = `${r.id} — ${r.type} (${fmtRupiah(r.price)})`;
    sel.appendChild(o);
  });

  modal.querySelector('[data-action="submit"]').onclick = async () => {
    const toRoom = sel.value;
    const reason = document.getElementById('rp-reason').value;
    if (!toRoom) { showToast('Pilih kamar tujuan', 'error'); return; }
    try {
      await api('/requests', 'POST', { type: 'pindah', detail: { toRoom, reason } });
      closeModal();
      showToast('Pengajuan pindah kamar terkirim');
      navigate('layanan');
    } catch (e) { showToast(e.message, 'error'); }
  };

  openModal(modal);
}

function openReqCheckoutModal() {
  const modal = cloneTpl('tpl-modal-req-checkout');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });

  modal.querySelector('[data-action="submit"]').onclick = async () => {
    const date = document.getElementById('rc-date').value;
    const reason = document.getElementById('rc-reason').value;
    if (!date) { showToast('Pilih tanggal checkout', 'error'); return; }
    try {
      await api('/requests', 'POST', { type: 'checkout', detail: { date, reason } });
      closeModal();
      showToast('Pengajuan checkout terkirim');
      navigate('layanan');
    } catch (e) { showToast(e.message, 'error'); }
  };

  openModal(modal);
}

// ─── INIT ───
document.addEventListener('DOMContentLoaded', async () => {
  await checkAuth();
  navigate('dashboard');
  // Update tagihan badge
  try {
    const d = await api('/user/dashboard');
    const badge = document.getElementById('tagihan-badge');
    const pending = d.pendingOrders.length;
    if (badge) badge.textContent = pending > 0 ? pending : '';
  } catch {}
});

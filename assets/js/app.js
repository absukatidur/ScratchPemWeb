// ─── NAVIGATION ───
const pageTitles = {
  'dashboard':'Dashboard','master-kamar':'Tipe Kamar','master-customer':'Customer',
  'manajemen-kamar':'Manajemen Kamar','order':'Order / Penyewaan','pindah-kamar':'Pindah Kamar',
  'perbaikan':'Perbaikan','fasilitas':'Fasilitas Umum','log':'Log Aktivitas',
  'permintaan':'Permintaan User'
};
let currentPage = 'dashboard';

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
      dashboard: renderDashboard, 'master-kamar': renderMasterKamar, 'master-customer': renderMasterCustomer,
      'manajemen-kamar': renderManajemenKamar, order: renderOrderPage, 'pindah-kamar': renderPindahKamar,
      perbaikan: renderPerbaikanPage, fasilitas: renderFasilitasPage, log: renderLogPage,
      permintaan: renderPermintaanPage
    };
    const fn = renders[page];
    if (fn) await fn();
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><p>Error: ${err.message}</p></div>`;
  }
  lucide.createIcons();
  updateBadges();
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

async function updateBadges() {
  try {
    const orders = await api('/orders');
    const repairs = await api('/repairs');
    const requests = await api('/requests');
    const ob = document.getElementById('order-badge');
    const rb = document.getElementById('repair-badge');
    const rqb = document.getElementById('req-badge');
    const po = orders.filter(o => o.status === 'pending').length;
    const ar = repairs.filter(r => r.status !== 'done').length;
    const pr = requests.filter(r => r.status === 'pending').length;
    if (ob) ob.textContent = po > 0 ? po : '';
    if (rb) rb.textContent = ar > 0 ? ar : '';
    if (rqb) rqb.textContent = pr > 0 ? pr : '';
  } catch(e) {}
}

function resetAllData() {
  showConfirm('Reset Semua Data?', 'Semua data akan dikembalikan ke default.', async () => {
    try { await api('/reset', 'POST'); showToast('Data direset', 'info'); navigate(currentPage); }
    catch(e) { showToast('Gagal reset: ' + e.message, 'error'); }
  }, 'Reset', 'btn-danger');
}

async function doLogout() {
  try { await fetch('api/auth/logout', { method: 'POST' }); } catch {}
  window.location.href = 'login.html';
}

function openSettingsModal() {
  const modal = cloneTpl('tpl-modal-settings');
  modal.querySelectorAll('[data-action="close"]').forEach(b => { b.onclick = () => closeModal(); });
  openModal(modal);
}

// ─── AUTH CHECK ───
async function checkAdminAuth() {
  try {
    const res = await fetch('api/auth/me');
    const data = await res.json();
    if (!res.ok || data.role !== 'admin') { window.location.href = 'login.html'; return; }
  } catch { window.location.href = 'login.html'; }
}

// ─── INIT ───
document.addEventListener('DOMContentLoaded', async () => {
  await checkAdminAuth();
  navigate('dashboard');
});

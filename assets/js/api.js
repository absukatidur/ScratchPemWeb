// ─── API HELPER ───
const API = 'api';

async function api(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ─── TEMPLATE HELPER ───
function cloneTpl(id) {
  const tpl = document.getElementById(id);
  const clone = tpl.content.cloneNode(true);
  return clone.firstElementChild || clone;
}

// ─── UTILITIES ───
function fmtRupiah(n) { return 'Rp ' + Number(n).toLocaleString('id-ID'); }

function statusBadge(s) {
  const map = {
    occupied: '<span class="badge badge-green">Terisi</span>',
    empty: '<span class="badge badge-blue">Kosong</span>',
    cleaning: '<span class="badge badge-amber">Need Cleaning</span>',
    maintenance: '<span class="badge badge-red">Perbaikan</span>',
    paid: '<span class="badge badge-green">Lunas</span>',
    pending: '<span class="badge badge-amber">Belum Bayar</span>',
    ok: '<span class="badge badge-green">Normal</span>',
    repair: '<span class="badge badge-amber">Butuh Perbaikan</span>',
    repairing: '<span class="badge badge-red">Sedang Perbaikan</span>',
    done: '<span class="badge badge-gray">Selesai</span>',
  };
  return map[s] || s;
}

function todayStr() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// ─── TOAST ───
function showToast(msg, type = 'success') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  const icons = { success: 'check-circle', error: 'x-circle', info: 'info', warning: 'alert-triangle' };
  t.innerHTML = `<i data-lucide="${icons[type] || 'info'}" style="width:16px;height:16px;flex-shrink:0"></i><span>${msg}</span>`;
  c.appendChild(t);
  lucide.createIcons({ nodes: [t] });
  setTimeout(() => { t.classList.add('toast-out'); setTimeout(() => t.remove(), 300); }, 3000);
}

// ─── MODAL ───
function openModal(contentOrHtml) {
  const container = document.getElementById('modal-container');
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.onclick = (e) => { if (e.target === overlay) closeModal(); };

  if (typeof contentOrHtml === 'string') {
    overlay.innerHTML = contentOrHtml;
  } else {
    overlay.appendChild(contentOrHtml);
  }

  container.innerHTML = '';
  container.appendChild(overlay);
  lucide.createIcons();
}

function closeModal() { document.getElementById('modal-container').innerHTML = ''; }

function showConfirm(title, msg, onYes, yesText = 'Hapus', yesClass = 'btn-danger') {
  const el = cloneTpl('tpl-modal-confirm');
  el.querySelector('.confirm-title').textContent = title;
  el.querySelector('.confirm-msg').textContent = msg;
  const yesBtn = el.querySelector('[data-action="confirm"]');
  yesBtn.textContent = yesText;
  yesBtn.className = 'btn ' + yesClass;
  yesBtn.onclick = () => { closeModal(); onYes(); };
  el.querySelector('[data-action="cancel"]').onclick = () => closeModal();
  el.onclick = (e) => { if (e.target === el) closeModal(); };

  const container = document.getElementById('modal-container');
  container.innerHTML = '';
  container.appendChild(el);
  lucide.createIcons();
}

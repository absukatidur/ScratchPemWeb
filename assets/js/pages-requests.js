// ─── ADMIN: PERMINTAAN USER PAGE ───
async function renderPermintaanPage() {
  const requests = await api('/requests');
  const el = document.getElementById('page-content');
  el.innerHTML = '';
  const page = cloneTpl('tpl-admin-requests-page');
  const tbody = page.querySelector('[data-slot="request-rows"]');

  requests.forEach(r => {
    const row = cloneTpl('tpl-admin-request-row');
    row.querySelector('.arq-id').textContent = r.id;
    row.querySelector('.arq-customer').textContent = r.customer_name || r.customer_id;
    row.querySelector('.arq-type').innerHTML = r.type === 'pindah'
      ? '<span class="badge badge-blue">Pindah</span>'
      : '<span class="badge badge-amber">Checkout</span>';
    const detail = JSON.parse(r.detail || '{}');
    row.querySelector('.arq-detail').textContent = r.type === 'pindah'
      ? `Ke kamar ${detail.toRoom || '?'} — ${detail.reason || '-'}`
      : `Tgl: ${detail.date || '-'} — ${detail.reason || '-'}`;
    row.querySelector('.arq-date').textContent = r.created_at ? r.created_at.substring(0, 10) : '-';

    const statusMap = { pending: 'badge-amber', approved: 'badge-green', rejected: 'badge-red' };
    const statusText = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' };
    row.querySelector('.arq-status').innerHTML = `<span class="badge ${statusMap[r.status]}">${statusText[r.status]}</span>`;

    const actionTd = row.querySelector('.arq-actions');
    if (r.status === 'pending') {
      const approveBtn = document.createElement('button');
      approveBtn.className = 'btn btn-success btn-sm';
      approveBtn.innerHTML = '<i data-lucide="check" style="width:12px;height:12px"></i> Setujui';
      approveBtn.onclick = () => handleRequest(r.id, 'approved');
      const rejectBtn = document.createElement('button');
      rejectBtn.className = 'btn btn-danger btn-sm';
      rejectBtn.innerHTML = '<i data-lucide="x" style="width:12px;height:12px"></i> Tolak';
      rejectBtn.onclick = () => handleRequest(r.id, 'rejected');
      actionTd.appendChild(approveBtn);
      actionTd.appendChild(rejectBtn);
    } else {
      actionTd.innerHTML = `<span style="font-size:12px;color:var(--slate-400)">${r.admin_note || '-'}</span>`;
    }
    tbody.appendChild(row);
  });

  if (requests.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--slate-400);padding:40px">Tidak ada permintaan</td></tr>';
  }

  el.appendChild(page);
}

async function handleRequest(id, status) {
  const actionText = status === 'approved' ? 'menyetujui' : 'menolak';
  const note = prompt(`Catatan admin (opsional) untuk ${actionText}:`) || '';
  try {
    await api('/requests/' + id, 'PUT', { status, admin_note: note });
    showToast(`Permintaan ${status === 'approved' ? 'disetujui' : 'ditolak'}`);
    navigate('permintaan');
  } catch (e) { showToast(e.message, 'error'); }
}

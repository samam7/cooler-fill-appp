const $ = id => document.getElementById(id);
const channel = 'cooler-fill-items-v1';
let items = JSON.parse(localStorage.getItem(channel) || '[]');
let scannerControls = null;

function save(){ localStorage.setItem(channel, JSON.stringify(items)); render(); }
function now(){ return new Date().toLocaleString(); }

function statusClass(s){ return s === 'Need Pick' ? 'need' : s === 'Picked' ? 'picked' : 'filled'; }
function itemHtml(i, mode){
  const actions = mode === 'backstock' ? `<div class="actions"><button class="secondary" onclick="setStatus('${i.id}','Picked')">Picked</button><button class="primary" onclick="setStatus('${i.id}','Filled')">Filled</button></div>` :
    mode === 'manager' ? `<div class="actions"><button class="secondary" onclick="setStatus('${i.id}','Need Pick')">Need Pick</button><button class="primary" onclick="setStatus('${i.id}','Filled')">Filled</button></div>` : '';
  return `<div class="item"><div class="itemTop"><div><div class="name">${escapeHtml(i.name || 'Unknown Product')}</div><div class="upc">UPC: ${escapeHtml(i.upc)}</div></div><span class="status ${statusClass(i.status)}">${i.status}</span></div><div class="meta">Qty: <b>${escapeHtml(i.qty)}</b> • ${escapeHtml(i.location || 'No cooler location')}</div><div class="meta">Backstock: ${escapeHtml(i.backroom || 'Not set')}</div><div class="meta">Scanned: ${i.created}</div>${actions}</div>`;
}
function escapeHtml(v){ return String(v ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
function render(){
  const active = items.filter(i => i.status !== 'Filled');
  $('scanList').innerHTML = items.length ? items.slice().reverse().map(i => itemHtml(i,'scan')).join('') : '<div class="empty">No items scanned yet.</div>';
  $('pickList').innerHTML = active.length ? active.map(i => itemHtml(i,'backstock')).join('') : '<div class="empty">No pickup items right now.</div>';
  $('managerList').innerHTML = items.length ? items.slice().reverse().map(i => itemHtml(i,'manager')).join('') : '<div class="empty">No history yet.</div>';
  $('needCount').textContent = items.filter(i => i.status === 'Need Pick').length;
  $('pickedCount').textContent = items.filter(i => i.status === 'Picked').length;
  $('filledCount').textContent = items.filter(i => i.status === 'Filled').length;
}
window.setStatus = (id, status) => { const it = items.find(i => i.id === id); if(it){ it.status = status; it.updated = now(); save(); }};

document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.tab,.panel').forEach(x => x.classList.remove('active'));
  btn.classList.add('active'); $(btn.dataset.tab).classList.add('active');
}));
$('addBtn').addEventListener('click', () => {
  const upc = $('upc').value.trim();
  if(!upc){ alert('Scan or enter UPC first.'); return; }
  items.push({ id: crypto.randomUUID(), upc, name: $('name').value.trim(), qty: $('qty').value.trim() || '1', location: $('location').value.trim(), backroom: $('backroom').value.trim(), status:'Need Pick', created: now(), updated: now() });
  ['upc','name','location','backroom'].forEach(id => $(id).value=''); $('qty').value='12'; save(); $('upc').focus();
});
$('clearBtn').addEventListener('click', () => { if(confirm('Clear completed filled items?')){ items = items.filter(i => i.status !== 'Filled'); save(); }});
$('exportBtn').addEventListener('click', () => {
  const rows = [['UPC','Name','Qty','Cooler Location','Backstock Location','Status','Scanned','Updated'], ...items.map(i => [i.upc,i.name,i.qty,i.location,i.backroom,i.status,i.created,i.updated])];
  const csv = rows.map(r => r.map(v => `"${String(v||'').replace(/"/g,'""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='cooler-fill.csv'; a.click();
});
$('cameraBtn').addEventListener('click', async () => {
  $('scanner').classList.remove('hidden');
  try{
    const reader = new ZXingBrowser.BrowserMultiFormatReader();
    scannerControls = await reader.decodeFromVideoDevice(undefined, $('video'), (result, err, controls) => {
      if(result){ $('upc').value = result.getText(); controls.stop(); $('scanner').classList.add('hidden'); }
    });
  } catch(e){ alert('Camera scanner did not start. You can still use a Bluetooth scanner or type UPC.'); }
});
$('stopCamera').addEventListener('click', () => { if(scannerControls) scannerControls.stop(); $('scanner').classList.add('hidden'); });
if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js'); }
render();

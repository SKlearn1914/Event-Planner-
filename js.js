/* Event Planner JS — single-file app */
/* Data model:
  event = {
    name, budget (number),
    expenses: [{id, category, amount}],
    guests: [{id, name}],
    tasks: [{id, title, done}],
    notes
  }
*/
const STORAGE_KEY = 'event_planner_v1';

let eventData = {
    name: '',
    budget: 0,
    expenses: [],
    guests: [],
    tasks: [],
    notes: ''
};

const $ = id => document.getElementById(id);

// DOM refs
const eventName = $('eventName');
const totalBudget = $('totalBudget');
const setBudget = $('setBudget');
const useSample = $('useSample');
const expenseCat = $('expenseCat');
const expenseAmt = $('expenseAmt');
const addExpense = $('addExpense');
const expensesTableBody = document.querySelector('#expensesTable tbody');
const clearExpenses = $('clearExpenses');

const guestName = $('guestName');
const addGuest = $('addGuest');
const guestListEl = $('guestList');
const clearGuests = $('clearGuests');

const taskName = $('taskName');
const addTask = $('addTask');
const tasksList = $('tasksList');
const clearTasks = $('clearTasks');

const notesEl = $('notes');

const titleEvent = $('titleEvent');
const metaEvent = $('metaEvent');
const displayBudget = $('displayBudget');
const spentText = $('spentText');
const remainingText = $('remainingText');
const progressBar = $('progressBar');
const kpiSpent = $('kpiSpent');
const kpiRemain = $('kpiRemain');
const kpiGuests = $('kpiGuests');
const notesPreview = $('notesPreview');

const exportJsonBtn = $('exportJsonBtn');
const importJsonBtn = $('importJsonBtn');
const importFile = $('importFile');
const printBtn = $('printBtn');
const clearBtn = $('clearBtn');

// helpers
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function fmt(n) { return 'Rs ' + Number(n).toLocaleString(); }
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(eventData)); }
function load() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) eventData = JSON.parse(raw);
    } catch (e) { console.warn('load failed', e); }
}
function resetAll() {
    if (!confirm('Clear all event data?')) return;
    eventData = { name: '', budget: 0, expenses: [], guests: [], tasks: [], notes: '' };
    save(); renderAll();
}

/* Renderers */
function renderAll() {
    // header/title
    titleEvent.textContent = eventData.name || 'Untitled Event';
    metaEvent.textContent = eventData.name ? `Budget: ${fmt(eventData.budget)}` : 'Set a name & budget';
    displayBudget.textContent = fmt(eventData.budget || 0);
    notesPreview.textContent = eventData.notes || '—';

    // expenses
    expensesTableBody.innerHTML = '';
    let spent = 0;
    eventData.expenses.forEach((ex, i) => {
        spent += Number(ex.amount || 0);
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${escapeHtml(ex.category)}</td>
      <td class="amount">${fmt(ex.amount)}</td>
      <td>
        <div class="actions">
          <button class="btn ghost small" onclick="editExpense('${ex.id}')">Edit</button>
          <button class="btn small" onclick="removeExpense('${ex.id}')">Remove</button>
        </div>
      </td>`;
        expensesTableBody.appendChild(tr);
    });

    const remaining = Math.max(0, (Number(eventData.budget || 0) - spent));
    const usagePct = eventData.budget ? Math.min(100, Math.round((spent / eventData.budget) * 100)) : 0;

    spentText.textContent = fmt(spent);
    remainingText.textContent = fmt(remaining);
    progressBar.style.width = usagePct + '%';
    progressBar.style.background = usagePct > 90 ? 'linear-gradient(90deg,var(--danger),#ff3b3b)' : 'linear-gradient(90deg,var(--accent),var(--accent-2))';

    kpiSpent.textContent = fmt(spent);
    kpiRemain.textContent = fmt(remaining);
    kpiGuests.textContent = eventData.guests.length;

    // guests
    guestListEl.innerHTML = '';
    eventData.guests.forEach(g => {
        const div = document.createElement('div');
        div.className = 'list-item';
        div.innerHTML = `<div>${escapeHtml(g.name)}</div>
      <div class="actions">
        <button class="btn ghost small" onclick="editGuest('${g.id}')">Edit</button>
        <button class="btn small" onclick="removeGuest('${g.id}')">Remove</button>
      </div>`;
        guestListEl.appendChild(div);
    });

    // tasks
    tasksList.innerHTML = '';
    eventData.tasks.forEach(t => {
        const div = document.createElement('div');
        div.className = 'task';
        div.innerHTML = `<input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTask('${t.id}')"> 
      <div style="flex:1">${escapeHtml(t.title)}</div>
      <div class="actions">
        <button class="btn ghost small" onclick="editTask('${t.id}')">Edit</button>
        <button class="btn small" onclick="removeTask('${t.id}')">Remove</button>
      </div>`;
        tasksList.appendChild(div);
    });

    // notes
    notesPreview.textContent = eventData.notes || '—';

    save();
}

/* Escape helper */
function escapeHtml(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* Expense actions */
addExpense.addEventListener('click', () => {
    const cat = (expenseCat.value || '').trim();
    const amt = Number(expenseAmt.value || 0);
    if (!cat || !amt) { alert('Enter category and amount'); return; }
    eventData.expenses.unshift({ id: uid(), category: cat, amount: amt });
    expenseCat.value = ''; expenseAmt.value = '';
    renderAll();
});
function removeExpense(id) {
    if (!confirm('Remove this expense?')) return;
    eventData.expenses = eventData.expenses.filter(e => e.id !== id);
    renderAll();
}
function editExpense(id) {
    const e = eventData.expenses.find(x => x.id === id);
    if (!e) return alert('Expense not found');
    const newCat = prompt('Edit category', e.category);
    if (newCat === null) return;
    const newAmt = prompt('Edit amount', e.amount);
    if (newAmt === null) return;
    e.category = newCat.trim() || e.category;
    e.amount = Number(newAmt) || e.amount;
    renderAll();
}
clearExpenses.addEventListener('click', () => {
    if (!confirm('Clear all expenses?')) return;
    eventData.expenses = [];
    renderAll();
});

/* Guests actions */
addGuest.addEventListener('click', () => {
    const name = (guestName.value || '').trim();
    if (!name) { alert('Enter guest name'); return; }
    eventData.guests.unshift({ id: uid(), name });
    guestName.value = '';
    renderAll();
});
function removeGuest(id) {
    if (!confirm('Remove guest?')) return;
    eventData.guests = eventData.guests.filter(g => g.id !== id);
    renderAll();
}
function editGuest(id) {
    const g = eventData.guests.find(x => x.id === id);
    if (!g) return;
    const n = prompt('Edit guest name', g.name);
    if (n === null) return;
    g.name = n.trim() || g.name;
    renderAll();
}
clearGuests.addEventListener('click', () => {
    if (!confirm('Clear all guests?')) return;
    eventData.guests = []; renderAll();
});

/* Tasks actions */
addTask.addEventListener('click', () => {
    const t = (taskName.value || '').trim();
    if (!t) return alert('Enter task title');
    eventData.tasks.unshift({ id: uid(), title: t, done: false });
    taskName.value = '';
    renderAll();
});
function toggleTask(id) {
    const t = eventData.tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    renderAll();
}
function removeTask(id) {
    if (!confirm('Remove task?')) return;
    eventData.tasks = eventData.tasks.filter(x => x.id !== id);
    renderAll();
}
function editTask(id) {
    const t = eventData.tasks.find(x => x.id === id);
    if (!t) return;
    const n = prompt('Edit task', t.title);
    if (n === null) return;
    t.title = n.trim() || t.title;
    renderAll();
}
clearTasks.addEventListener('click', () => {
    if (!confirm('Clear all tasks?')) return;
    eventData.tasks = []; renderAll();
});

/* Notes */
notesEl.addEventListener('input', () => {
    eventData.notes = notesEl.value;
    save();
});

/* Budget & event name */
setBudget.addEventListener('click', () => {
    eventData.name = (eventName.value || '').trim();
    eventData.budget = Number(totalBudget.value || 0);
    renderAll();
});
useSample.addEventListener('click', () => {
    // sample data
    eventData = {
        name: 'Birthday Bash — Aisha',
        budget: 50000,
        expenses: [
            { id: uid(), category: 'Venue', amount: 15000 },
            { id: uid(), category: 'Food & Catering', amount: 12000 },
            { id: uid(), category: 'Decor', amount: 6000 },
            { id: uid(), category: 'Cake', amount: 2500 }
        ],
        guests: [
            { id: uid(), name: 'Ali' }, { id: uid(), name: 'Sara' }, { id: uid(), name: 'Omar' }
        ],
        tasks: [
            { id: uid(), title: 'Confirm venue', done: true },
            { id: uid(), title: 'Order cake', done: false }
        ],
        notes: 'Remember to pick up balloons on Friday.'
    };
    eventName.value = eventData.name;
    totalBudget.value = eventData.budget;
    renderAll();
});

/* Export / import / print / clear */
exportJsonBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(eventData, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (eventData.name ? eventData.name.replace(/\s+/g, '_') : 'event') + '_export.json';
    a.click();
});

importJsonBtn.addEventListener('click', () => importFile.click());
importFile.addEventListener('change', (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (!imported) throw new Error('Invalid file');
            // basic validation
            eventData = Object.assign({ name: '', budget: 0, expenses: [], guests: [], tasks: [], notes: '' }, imported);
            // ensure arrays exist
            eventData.expenses = Array.isArray(eventData.expenses) ? eventData.expenses : [];
            eventData.guests = Array.isArray(eventData.guests) ? eventData.guests : [];
            eventData.tasks = Array.isArray(eventData.tasks) ? eventData.tasks : [];
            eventName.value = eventData.name || '';
            totalBudget.value = eventData.budget || 0;
            renderAll();
            alert('Imported event data');
        } catch (err) { alert('Import failed: ' + err.message) }
    };
    r.readAsText(f);
    importFile.value = '';
});

printBtn.addEventListener('click', () => {
    openPrintWindow();
});

clearBtn.addEventListener('click', () => resetAll());

/* Print / PDF: open new window with printable content */
function openPrintWindow() {
    // build HTML
    const html = buildPrintHtml();
    const w = window.open('', '_blank', 'width=900,height=700,noopener');
    if (!w) { alert('Please allow popups to print.'); return; }
    w.document.open();
    w.document.write(html);
    w.document.close();
    // auto-print after load
    w.onload = () => {
        setTimeout(() => w.print(), 300);
    };
}

function buildPrintHtml() {
    const spent = eventData.expenses.reduce((a, c) => a + Number(c.amount || 0), 0);
    const remaining = Math.max(0, Number(eventData.budget || 0) - spent);
    const percent = eventData.budget ? Math.round((spent / eventData.budget) * 100) : 0;

    const expensesRows = eventData.expenses.map(e => `<tr><td>${escapeHtml(e.category)}</td><td style="text-align:right">Rs ${Number(e.amount).toLocaleString()}</td></tr>`).join('');
    const guestsRows = eventData.guests.map(g => `<li>${escapeHtml(g.name)}</li>`).join('');
    const tasksRows = eventData.tasks.map(t => `<li>${escapeHtml(t.title)} ${t.done ? '✓' : ''}</li>`).join('');

    // minimal inline styles for print reliability
    const html = `<!doctype html>
  <html>
  <head>
    <meta charset="utf-8">
    <title>Event Sheet — ${escapeHtml(eventData.name || 'Event')}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      body{font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial;margin:18px;color:#0f1724}
      .wrap{max-width:760px;margin:0 auto}
      .header{display:flex;justify-content:space-between;align-items:center;gap:12px}
      .brand{display:flex;gap:12px;align-items:center}
      .logo{width:56px;height:56px;border-radius:8px;background:linear-gradient(135deg,#2563eb,#7c3aed);display:flex;align-items:center;justify-content:center;color:white;font-weight:800}
      h1{margin:0;font-size:18px}
      .muted{color:#6b7280}
      .card{background:#fff;padding:12px;border-radius:8px;margin-top:12px;border:1px solid #eef2ff}
      table{width:100%;border-collapse:collapse;margin-top:8px}
      td{padding:8px;border-bottom:1px solid #f1f5f9}
      .amount{font-weight:800;text-align:right}
      .kpi{display:flex;gap:8px;margin-top:8px}
      .kpi .box{background:#fbfdff;padding:8px;border-radius:6px;flex:1;border:1px solid #eef2ff}
      .footer{margin-top:20px;color:#6b7280;font-size:13px}
      @media print{
        body{margin:0}
        .wrap{max-width:100%;padding:8px}
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="header">
        <div class="brand">
          <div class="logo">EP</div>
          <div>
            <h1>${escapeHtml(eventData.name || 'Event')}</h1>
            <div class="muted">Generated: ${new Date().toLocaleString()}</div>
          </div>
        </div>
        <div style="text-align:right">
          <div class="muted">Budget</div>
          <div style="font-weight:800">Rs ${Number(eventData.budget || 0).toLocaleString()}</div>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div class="muted">Spent</div>
            <div style="font-weight:800">Rs ${Number(spent).toLocaleString()}</div>
          </div>
          <div>
            <div class="muted">Remaining</div>
            <div style="font-weight:800">Rs ${Number(remaining).toLocaleString()}</div>
          </div>
          <div>
            <div class="muted">Usage</div>
            <div style="font-weight:800">${percent}%</div>
          </div>
        </div>

        <table>
          <thead><tr><td><strong>Category</strong></td><td style="text-align:right"><strong>Amount</strong></td></tr></thead>
          <tbody>${expensesRows || '<tr><td colspan="2" class="muted">No expenses added</td></tr>'}</tbody>
        </table>
      </div>

      <div class="card">
        <h3 style="margin:0 0 8px">Guests (${eventData.guests.length})</h3>
        <ul>${guestsRows || '<li class="muted">No guests added</li>'}</ul>
      </div>

      <div class="card">
        <h3 style="margin:0 0 8px">Checklist</h3>
        <ul>${tasksRows || '<li class="muted">No tasks</li>'}</ul>
      </div>

      <div class="footer">Notes: ${escapeHtml(eventData.notes || '—')}</div>
    </div>
  </body>
  </html>`;
    return html;
}

/* Load saved and render */
(function init() {
    load();
    // populate form fields
    eventName.value = eventData.name || '';
    totalBudget.value = eventData.budget || '';
    notesEl.value = eventData.notes || '';
    renderAll();
})();

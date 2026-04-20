const DAYS  = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const SLOTS = [
  '06:00','07:00','08:00','09:00','10:00','11:00',
  '12:00','13:00','14:00','15:00','16:00','17:00',
  '18:00','19:00','20:00','21:00'
];
const CATS = {
  work:     { label:'Work' },
  study:    { label:'Study' },
  health:   { label:'Health' },
  personal: { label:'Personal' }
};

const todayIdx = (new Date().getDay() + 6) % 7;

function getMonday(d) {
  const d2 = new Date(d), day = d2.getDay();
  d2.setDate(d2.getDate() - day + (day === 0 ? -6 : 1));
  return d2;
}
const monday = getMonday(new Date());
const sunday = new Date(monday);
sunday.setDate(monday.getDate() + 6);
const fmt = d => d.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
document.getElementById('week-label').textContent = fmt(monday) + ' – ' + fmt(sunday);

const DEFAULT_TASKS = [
  { id:1, day:0, slot:2, text:'Team standup',    cat:'work',     done:false },
  { id:2, day:0, slot:1, text:'Morning run',     cat:'health',   done:false },
  { id:3, day:1, slot:4, text:'Design review',   cat:'work',     done:false },
  { id:4, day:2, slot:5, text:'Read a chapter',  cat:'study',    done:false },
  { id:5, day:3, slot:3, text:'Deep work block', cat:'work',     done:false },
  { id:6, day:4, slot:7, text:'Lunch with team', cat:'personal', done:false },
  { id:7, day:5, slot:8, text:'Gym session',     cat:'health',   done:false },
  { id:8, day:6, slot:6, text:'Meal prep',       cat:'personal', done:false },
];

let tasks = [];
try {
  const s = localStorage.getItem('weekplan_tasks');
  tasks = s ? JSON.parse(s) : DEFAULT_TASKS;
} catch { tasks = DEFAULT_TASKS; }

function saveTasks() {
  try { localStorage.setItem('weekplan_tasks', JSON.stringify(tasks)); } catch {}
}

let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
}

const daySel = document.getElementById('day-sel');
DAYS.forEach((d, i) => {
  const o = document.createElement('option');
  o.value = i; o.textContent = d; daySel.appendChild(o);
});
daySel.value = todayIdx;

const timeSel = document.getElementById('time-sel');
SLOTS.forEach((s, i) => {
  const o = document.createElement('option');
  o.value = i; o.textContent = s; timeSel.appendChild(o);
});

function buildGrid() {
  const theadRow = document.getElementById('thead-row');
  theadRow.innerHTML = '';
  const th0 = document.createElement('th');
  th0.className = 'time-col'; th0.textContent = 'Time';
  theadRow.appendChild(th0);
  DAYS.forEach((d, i) => {
    const th = document.createElement('th');
    th.textContent = d;
    if (i === todayIdx) th.classList.add('today-hd');
    theadRow.appendChild(th);
  });

  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  SLOTS.forEach((slot, si) => {
    const tr = document.createElement('tr');
    const td0 = document.createElement('td');
    td0.className = 'time-lbl'; td0.textContent = slot;
    tr.appendChild(td0);
    DAYS.forEach((_, di) => {
      const td = document.createElement('td');
      if (di === todayIdx) td.classList.add('today-col');
      tasks.filter(t => t.day === di && t.slot === si)
           .forEach(task => td.appendChild(makePill(task)));
      td.addEventListener('click', e => {
        if (e.target.closest('.pill')) return;
        quickAdd(di, si);
      });
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

function makePill(task) {
  const pill = document.createElement('div');
  pill.className = 'pill cat-' + task.cat + (task.done ? ' done' : '');
  const dot = document.createElement('span'); dot.className = 'dot';
  const lbl = document.createElement('span'); lbl.className = 'lbl';
  lbl.textContent = task.text; lbl.title = task.text;
  const del = document.createElement('span'); del.className = 'del';
  del.textContent = '✕'; del.title = 'Delete';
  pill.appendChild(dot); pill.appendChild(lbl); pill.appendChild(del);

  lbl.addEventListener('click', e => {
    e.stopPropagation();
    task.done = !task.done;
    pill.classList.toggle('done', task.done);
    saveTasks();
    showToast(task.done ? '✓ Marked done' : '↩ Marked undone');
  });
  del.addEventListener('click', e => {
    e.stopPropagation();
    tasks = tasks.filter(t => t.id !== task.id);
    saveTasks();
    pill.style.transition = 'opacity 0.18s, transform 0.18s';
    pill.style.opacity = '0'; pill.style.transform = 'scale(0.8)';
    setTimeout(() => pill.remove(), 200);
    showToast('Task removed');
  });
  return pill;
}

function quickAdd(day, slot) {
  const text = prompt(`Add task — ${DAYS[day]} @ ${SLOTS[slot]}:`);
  if (!text || !text.trim()) return;
  const catKeys = Object.keys(CATS);
  const choice  = prompt('Category:\n' + catKeys.map((k,i) => `${i+1}. ${k}`).join('\n'), '1');
  const catKey  = catKeys[(parseInt(choice,10)||1)-1] || 'work';
  addTask(text.trim(), day, slot, catKey);
}

function addTask(text, day, slot, cat) {
  tasks.push({ id:Date.now(), day:parseInt(day), slot:parseInt(slot), text, cat, done:false });
  saveTasks(); buildGrid(); showToast('✓ Task added!');
}

document.getElementById('add-btn').addEventListener('click', () => {
  const text = document.getElementById('task-input').value.trim();
  if (!text) { showToast('⚠ Enter a task name'); return; }
  addTask(text, daySel.value, timeSel.value, document.getElementById('cat-sel').value);
  document.getElementById('task-input').value = '';
});
document.getElementById('task-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('add-btn').click();
});
document.getElementById('clear-btn').addEventListener('click', () => {
  if (!confirm('Clear all tasks?')) return;
  tasks = []; saveTasks(); buildGrid(); showToast('All tasks cleared');
});

buildGrid();
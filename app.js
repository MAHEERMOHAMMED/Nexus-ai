(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const KEY = 'nexus-ai-data-v1';
const empty = () => ({tasks:[],projects:[],notes:[]});
let data = empty();
try {
  const saved = localStorage.getItem(KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    data = {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : []
    };
  }
} catch (error) {
  console.warn('NEXUS: local storage unavailable; using temporary memory.', error);
}
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (error) { alert('تعذر الحفظ الدائم في المتصفح. يمكنك تصدير نسخة احتياطية.'); }
  render();
};
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
function show(view) {
  $$('.view').forEach(el => { el.hidden = el.id !== 'view-' + view; });
  $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
  const titles = {home:'لوحة التحكم',chat:'المحادثة',tasks:'المهام',projects:'المشاريع',notes:'الملاحظات'};
  const title = $('#page-title'); if (title) title.textContent = titles[view] || titles.home;
}
$$('[data-view]').forEach(el => el.addEventListener('click', () => show(el.dataset.view)));
$$('[data-go]').forEach(el => el.addEventListener('click', () => show(el.dataset.go)));
function taskMarkup(items) {
  if (!items.length) return '<div class="empty">لا توجد مهام مسجلة.</div>';
  return items.map(t => '<div class="task-row '+(t.done?'done':'')+'"><input type="checkbox" data-task="'+esc(t.id)+'" '+(t.done?'checked':'')+'><span class="task-name">'+esc(t.title)+'</span><span class="priority">'+esc(t.priority || 'عادية')+'</span><button class="delete" data-delete-task="'+esc(t.id)+'" aria-label="حذف">×</button></div>').join('');
}
function render() {
  const active = data.tasks.filter(t => !t.done), done = data.tasks.filter(t => t.done);
  $('#stat-tasks').textContent = active.length;
  $('#stat-done').textContent = done.length;
  $('#stat-projects').textContent = data.projects.length;
  $('#tasks-list').innerHTML = taskMarkup(data.tasks);
  $('#home-tasks').innerHTML = active.length ? taskMarkup(active.slice(0,4)) : '<div class="empty">لا توجد مهام نشطة حالياً.</div>';
  $$('[data-task]').forEach(el => el.addEventListener('change', () => {
    const item = data.tasks.find(t => String(t.id) === el.dataset.task);
    if (item) item.done = el.checked;
    save();
  }));
  $$('[data-delete-task]').forEach(el => el.addEventListener('click', () => {
    data.tasks = data.tasks.filter(t => String(t.id) !== el.dataset.deleteTask); save();
  }));
  $('#projects-list').innerHTML = data.projects.length ? data.projects.map(p =>
    '<article class="project-card"><div class="eyebrow">PROJECT</div><h3>'+esc(p.title)+'</h3><p>أُنشئ '+esc(new Date(p.created || Date.now()).toLocaleDateString('ar'))+'</p><button class="delete" data-delete-project="'+esc(p.id)+'">حذف المشروع</button></article>'
  ).join('') : '<div class="panel empty">مساحة المشاريع فارغة. أنشئ مشروعك الأول.</div>';
  $$('[data-delete-project]').forEach(el => el.addEventListener('click', () => {
    data.projects = data.projects.filter(p => String(p.id) !== el.dataset.deleteProject); save();
  }));
  $('#notes-list').innerHTML = data.notes.map(n =>
    '<article class="note-card"><h3>'+esc(n.title)+'</h3><p>'+esc(n.body).replace(/\n/g,'<br>')+'</p><button class="delete" data-delete-note="'+esc(n.id)+'">حذف</button></article>'
  ).join('');
  $$('[data-delete-note]').forEach(el => el.addEventListener('click', () => {
    data.notes = data.notes.filter(n => String(n.id) !== el.dataset.deleteNote); save();
  }));
}
$('#task-form').addEventListener('submit', e => {
  e.preventDefault(); const title=$('#task-input').value.trim(); if(!title)return;
  data.tasks.unshift({id:id(),title,priority:$('#task-priority').value,done:false}); e.target.reset(); save();
});
$('#project-form').addEventListener('submit', e => {
  e.preventDefault(); const title=$('#project-input').value.trim(); if(!title)return;
  data.projects.unshift({id:id(),title,created:Date.now()}); e.target.reset(); save();
});
$('#note-form').addEventListener('submit', e => {
  e.preventDefault(); const title=$('#note-title').value.trim(), body=$('#note-body').value.trim(); if(!title||!body)return;
  data.notes.unshift({id:id(),title,body}); e.target.reset(); save();
});
function addMessage(value, who) {
  const el=document.createElement('div'); el.className='message '+who; el.textContent=value;
  $('#chat-messages').append(el); $('#chat-messages').scrollTop=$('#chat-messages').scrollHeight;
}
function localReply(q) {
  if (/مرحبا|السلام|اهلا|أهلا/.test(q)) return 'أهلاً بك! ما الذي ترغب في تنظيمه اليوم؟';
  if (/مهمة|مهام|task/.test(q)) return 'يمكنك إضافة مهامك من قسم «المهام»، وتحديد الأولوية ثم متابعة الإنجاز من لوحة التحكم.';
  if (/مشروع/.test(q)) return 'افتح قسم «المشاريع» لإنشاء مساحة مستقلة لكل مشروع ومتابعته.';
  if (/ملاحظة|فكرة/.test(q)) return 'دوّن فكرتك في قسم «الملاحظات» حتى تبقى محفوظة على هذا الجهاز.';
  if (/شكرا|شكراً/.test(q)) return 'على الرحب والسعة. أنا هنا لمساعدتك في تنظيم مساحة عملك.';
  return 'وصلت فكرتك. هذه النسخة تعمل محلياً بردود إرشادية بسيطة وليست متصلة بنموذج ذكاء اصطناعي. يمكنك تحويلها إلى مهمة أو حفظها كملاحظة.';
}
$('#chat-form').addEventListener('submit', e => {
  e.preventDefault(); const input=$('#chat-input'), q=input.value.trim(); if(!q)return;
  addMessage(q,'user'); input.value=''; addMessage(localReply(q),'bot');
});
$('#export-btn').addEventListener('click', () => {
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download='nexus-ai-backup.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('#import-file').addEventListener('change', async e => {
  const file=e.target.files && e.target.files[0]; if(!file)return;
  try {
    const parsed=JSON.parse(await file.text());
    if(!Array.isArray(parsed.tasks)||!Array.isArray(parsed.projects)||!Array.isArray(parsed.notes)) throw new Error('invalid');
    data={tasks:parsed.tasks,projects:parsed.projects,notes:parsed.notes}; save(); alert('تم استيراد النسخة الاحتياطية.');
  } catch (_) { alert('الملف غير صالح أو لا يطابق نسخة NEXUS AI.'); }
  e.target.value='';
});
let installPrompt=null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt=e; $('#install-btn').hidden=false; });
$('#install-btn').addEventListener('click', async () => {
  if(!installPrompt)return; installPrompt.prompt(); await installPrompt.userChoice; installPrompt=null; $('#install-btn').hidden=true;
});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js?v=3').catch(err => console.warn('NEXUS offline mode unavailable:',err)));
}
render();
})();
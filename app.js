const app=document.getElementById('app');
const db=CONFIG.url.includes('YOUR-')?null:supabase.createClient(CONFIG.url,CONFIG.key);
let AR=localStorage.lang==='ar', user=null, tick, seq=0;
const t=(e,a)=>AR?a:e;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:CONFIG.timezone});
const ago=n=>new Date(Date.parse(today())-n*864e5).toISOString().slice(0,10);
const q=async p=>{const{data,error}=await p;if(error)throw error;return data};
function toast(m){const d=document.createElement('div');d.id='toast';d.textContent=m;document.body.append(d);setTimeout(()=>d.remove(),3500)}
const PAGES={dashboard:['🏠','Dashboard','الرئيسية'],study:['📚','Study','الدراسة'],prayer:['🕌','Prayer','الصلاة'],tasks:['✅','Tasks','المهام'],mood:['🌸','Mood','المزاج'],store:['🎁','Rewards & Store','المتجر'],achievements:['🏅','Achievements','الإنجازات'],statistics:['📊','Statistics','الإحصائيات'],profile:['👤','Profile','الملف'],settings:['⚙️','Settings','الإعدادات']};
const PRAYERS=[['Fajr','الفجر'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']];
const MOODS={'😊':['Happy','سعيد'],'😌':['Calm','هادئ'],'😐':['Normal','عادي'],'😴':['Tired','متعب'],'😔':['Sad','حزين']};
const LEVELS=[[0,'Beginner','مبتدئ'],[100,'Growing','نامٍ'],[300,'Focused','مُركّز'],[600,'Consistent','مثابر'],[1000,'Champion','بطل']];
const BGS=[['lavender','Lavender Dream',0,'#e4d9fa'],['pink','Pink Blossom',150,'#ffd6e7'],['sky','Cloudy Sky',200,'#bfe0fb'],['mint','Mint Garden',250,'#c9efdc'],['peach','Peach Glow',300,'#ffd5bd'],['galaxy','Galaxy Night',350,'#392c66']];
const mins=s=>`${Math.floor(s/60)} ${t('min','د')}`;
const clock=s=>[s/3600,s/60%60,s%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':');
const card=(h,b)=>`<div class="card"><div>${h}</div><div class="big">${b}</div></div>`;
const level=e=>LEVELS.filter(l=>e>=l[0]).length-1;
const steps=e=>`<div class="steps">${LEVELS.map((l,i)=>`<i class="${i<=level(e)?'on':''}" style="height:${(i+1)*20}%" title="${t(l[1],l[2])}"></i>`).join('')}</div><p>${t(LEVELS[level(e)][1],LEVELS[level(e)][2])} (${e} XP${LEVELS[level(e)+1]?' / '+LEVELS[level(e)+1][0]:''})</p>`;
const totals=()=>q(db.rpc('xp_totals'));
const timerRow=()=>q(db.from('timer').select().single());
const badges=(x,tm,tasks,prayers)=>[[x.earned>0,'👣',t('First step','أول خطوة')],[tm.total>=3600,'📖',t('One study hour','ساعة دراسة')],[tm.total>=36000,'🦉',t('Ten study hours','عشر ساعات')],[tasks>=10,'✅',t('10 tasks','١٠ مهام')],[prayers>=25,'🤍',t('25 prayers logged','٢٥ صلاة')],[x.earned>=1000,'🏆',t('Champion','بطل')]];
const count=(table,f)=>{let r=db.from(table).select('*',{count:'exact',head:true});if(f)r=f(r);return r.then(({count,error})=>{if(error)throw error;return count})};

const views={
async dashboard(){
 const[p,x,tm,pr,done,all,s]=await Promise.all([q(db.from('profiles').select().single()),totals(),timerRow(),count('prayers',r=>r.eq('day',today())),count('tasks',r=>r.eq('done',true)),count('tasks'),q(db.from('study').select().gte('day',ago(6)))]);
 const week=s.reduce((a,b)=>a+b.secs,0),prayed=await count('prayers');
 const got=badges(x,tm,done,prayed).filter(b=>b[0]).slice(-3);
 return `<h2>${t('Welcome','أهلًا')}، ${esc(p.name)} 🌷</h2><div class="card">${steps(x.earned)}</div><div class="grid">${card(t('XP to spend','رصيد XP'),x.balance)}${card(t('Total study','إجمالي الدراسة'),mins(tm.total))}${card(t('Prayers today','صلوات اليوم'),pr+'/5')}${card(t('Tasks done','مهام منجزة'),done+'/'+all)}</div>
 <div class="card">${t('Today’s prayers','صلوات اليوم')}<progress max="5" value="${pr}"></progress>${t('Tasks','المهام')}<progress max="${all||1}" value="${done}"></progress>${t('Weekly study (goal 5 hours)','دراسة الأسبوع (الهدف ٥ ساعات)')}: ${mins(week)}<progress max="18000" value="${week}"></progress></div>
 <div class="card">${t('Recent achievements','أحدث الإنجازات')}: ${got.map(b=>b[1]+' '+b[2]).join('، ')||t('Complete a task to earn your first.','أكمل مهمة لتحصل على أولها.')}</div>`},
async study(){
 const[tm,s]=await Promise.all([timerRow(),q(db.from('study').select().order('id',{ascending:false}).limit(15))]);
 const now=()=>tm.acc+(tm.since?Math.max(0,Math.min(14400,Math.floor((Date.now()-Date.parse(tm.since))/1000))):0);
 tick=setInterval(()=>{const e=document.getElementById('clock');if(e)e.textContent=clock(now())},1000);
 return `<div class="card"><div class="big" id="clock">${clock(now())}</div><div class="row"><select id="subj" ${tm.since||tm.acc?'disabled':''}>${['English','German','Other'].map(v=>`<option ${v===tm.subject?'selected':''}>${v}</option>`).join('')}</select>
 <button class="main" data-a="timer" data-v="${tm.since?'pause':'start'}">${tm.since?t('Pause','إيقاف مؤقت'):tm.acc?t('Resume','استئناف'):t('Start','ابدأ')}</button><button data-a="timer" data-v="finish">${t('Finish and save','إنهاء وحفظ')}</button></div>
 <p>${t('Next 20 XP in','٢٠ XP التالية بعد')} ${mins(3600-tm.total%3600)}</p></div>
 <div class="grid">${['English','German'].map(l=>card(l+' '+t('(recent sessions)','(الجلسات الأخيرة)'),mins(s.filter(r=>r.subject===l).reduce((a,b)=>a+b.secs,0)))).join('')}</div><div class="card">${s.map(r=>`<div>${r.day}: ${esc(r.subject)}, ${mins(r.secs)}</div>`).join('')||t('No sessions yet.','لا جلسات بعد.')}</div>`},
async prayer(){
 const r=await q(db.from('prayers').select().gte('day',ago(29)));
 const has=(d,n)=>r.some(x=>x.day===d&&x.name===n);
 const n7=r.filter(x=>x.day>=ago(6)).length;
 return `<div class="card">${PRAYERS.map(p=>`<label class="row"><input type="checkbox" data-a="pray" data-v="${p[0]}" ${has(today(),p[0])?'checked':''}> ${t(...p)}</label>`).join('')}</div><div class="grid">${card(t('Last 7 days','آخر ٧ أيام'),n7+'/35')}${card(t('Last 30 days','آخر ٣٠ يومًا'),r.length+'/150')}</div>
 <div class="card">${Array.from({length:30},(_,i)=>ago(i)).map(d=>`<div>${d} ${PRAYERS.map(p=>has(d,p[0])?'●':'○').join(' ')}</div>`).join('')}</div>`},
async tasks(){
 const r=await q(db.from('tasks').select().order('created_at',{ascending:false}));
 const list=d=>r.filter(x=>x.done===d).map(x=>`<div class="row"><input type="checkbox" data-a="toggle" data-v="${x.id}" ${d?'checked':''}><span class="grow">${esc(x.title)}</span><button data-a="edit" data-v="${x.id}" data-title="${esc(x.title)}" aria-label="Edit">✏️</button><button data-a="del" data-v="${x.id}" aria-label="Delete">🗑️</button></div>`).join('')||'—';
 return `<form class="row" data-f="task"><input class="grow" name="title" required maxlength="200" placeholder="${t('New task','مهمة جديدة')}"><button class="main">${t('Add task','أضف')}</button></form><div class="card"><h3>${t('Pending','قيد التنفيذ')}</h3>${list(false)}</div><div class="card"><h3>${t('Completed','مكتملة')}</h3>${list(true)}</div>`},
async mood(){
 const r=await q(db.from('moods').select().order('day',{ascending:false}).limit(30));
 const now=r.find(x=>x.day===today());
 return `<form class="card" data-f="mood"><div class="row">${Object.entries(MOODS).map(([e,n])=>`<label><input type="radio" name="mood" value="${e}" required ${now?.mood===e?'checked':''}> ${e} ${t(...n)}</label>`).join('')}</div><textarea class="grow" name="note" maxlength="500" placeholder="${t('Private note (optional)','ملاحظة خاصة (اختياري)')}">${esc(now?.note)}</textarea><div><button class="main">${t('Save mood','حفظ')}</button></div></form>
 <div class="card">${t('Last 7 days','آخر ٧ أيام')}: ${Object.keys(MOODS).map(e=>e+' '+r.filter(x=>x.mood===e&&x.day>=ago(6)).length).join('  ')}</div><div class="card">${r.map(x=>`<div>${x.day} ${x.mood} ${esc(x.note)}</div>`).join('')||'—'}</div>`},
async store(){
 const[x,o,p]=await Promise.all([totals(),q(db.from('owned').select()),q(db.from('profiles').select().single())]);
 return `<h3>${x.balance} XP</h3><div class="grid">${BGS.map(([id,n,c,col])=>{const own=!c||o.some(r=>r.bg===id);return `<div class="card"><button class="swatch" style="width:100%;background:${col}" data-a="preview" data-v="${id}">${t('Preview','معاينة')}</button><p>${n}: ${c?c+' XP':t('Free','مجاني')}</p><button class="main" data-a="${own?'use':'buy'}" data-v="${id}" ${p.bg===id||(!own&&x.balance<c)?'disabled':''}>${p.bg===id?t('Selected','مُختارة'):own?t('Use','استخدم'):t('Unlock','افتح')}</button></div>`}).join('')}</div>`},
async achievements(){
 const[x,tm,a,b,c]=await Promise.all([totals(),timerRow(),count('tasks',r=>r.eq('done',true)),count('prayers'),q(db.rpc('community'))]);
 const ch=[[t('5 study sessions (10+ min)','٥ جلسات دراسة'),c.my_sessions,5,c.all_sessions],[t('Finish 5 tasks','أنهِ ٥ مهام'),c.my_tasks,5,c.all_tasks],[t('Study 300 minutes','ادرس ٣٠٠ دقيقة'),c.my_minutes,300,c.all_minutes]];
 return `<div class="grid">${badges(x,tm,a,b).map(g=>card(g[2],g[0]?g[1]:'🔒')).join('')}</div><h2>${t('Weekly challenges','تحديات الأسبوع')}</h2><p class="card">${c.people} ${t('people took part this week','مشاركين هذا الأسبوع')}</p>${ch.map(([n,m,g,all])=>`<div class="card">${n}<progress max="${g}" value="${m}"></progress>${t('You','أنت')}: ${m}/${g}. ${t('Community total','مجموع المجتمع')}: ${all}</div>`).join('')}`},
async statistics(){
 const[s,x,done,m]=await Promise.all([q(db.from('study').select().gte('day',ago(6))),totals(),count('tasks',r=>r.eq('done',true)),count('moods')]);
 const days=[6,5,4,3,2,1,0].map(i=>[ago(i),s.filter(r=>r.day===ago(i)).reduce((a,b)=>a+b.secs,0)]);
 const max=Math.max(3600,...days.map(d=>d[1]));
 return `<div class="card">${t('Study, last 7 days','الدراسة في ٧ أيام')}${days.map(([d,v])=>`<div>${d.slice(5)}: ${mins(v)}<progress max="${max}" value="${v}"></progress></div>`).join('')}</div><div class="grid">${card(t('XP earned','XP المكتسبة'),x.earned)}${card(t('Tasks done','مهام منجزة'),done)}${card(t('Mood entries','أيام المزاج'),m)}</div>`},
async profile(){
 const[p,x]=await Promise.all([q(db.from('profiles').select().single()),totals()]);
 return `<form class="card" data-f="name"><p>${esc(user.email)}</p><div class="row"><input name="name" value="${esc(p.name)}" required maxlength="40"><button class="main">${t('Save name','حفظ الاسم')}</button></div></form><div class="card">${steps(x.earned)}</div>`},
async settings(){return `<div class="card row"><button data-a="lang">${t('العربية','English')}</button><button data-a="password">${t('Change password','تغيير كلمة المرور')}</button><button data-a="logout">${t('Log out','تسجيل الخروج')}</button></div>`}
};

async function render(){
 const id=++seq;clearInterval(tick);
 document.documentElement.dir=AR?'rtl':'ltr';document.documentElement.lang=AR?'ar':'en';
 if(!db){app.innerHTML='<p class="card auth">Setup needed: add your Supabase URL and key to config.js (see README).</p>';return}
 if(!user){document.body.dataset.bg='';app.innerHTML=`<form class="card auth" data-f="auth"><h1>KHOTWA | خُطوة</h1><p>${t('A little step, a better you.','خطوة صغيرة، ونسخة أفضل منك.')}</p><input name="email" type="email" required placeholder="${t('Email','البريد')}"><input name="password" type="password" minlength="6" placeholder="${t('Password','كلمة المرور')}"><button class="main" value="login">${t('Log in','دخول')}</button><button value="signup">${t('Create account','حساب جديد')}</button><button value="reset" formnovalidate>${t('Forgot password','نسيت كلمة المرور')}</button><button type="button" data-a="lang">${t('العربية','English')}</button></form>`;return}
 const page=views[location.hash.slice(1)]?location.hash.slice(1):'dashboard';
 try{
  const p=await q(db.from('profiles').select('bg').single());
  const html=await views[page]();
  if(id!==seq)return;
  document.body.dataset.bg=p.bg;
  app.innerHTML=`<nav>${Object.entries(PAGES).map(([k,v])=>`<a href="#${k}" class="${k===page?'on':''}">${v[0]} ${t(v[1],v[2])}</a>`).join('')}</nav><main><h1>${t(PAGES[page][1],PAGES[page][2])}</h1>${html}</main>`;
 }catch(e){toast(e.message)}
}

const actions={
 lang(){AR=!AR;localStorage.lang=AR?'ar':'en'},
 timer:v=>q(db.rpc('study_timer',{action:v,subj:document.getElementById('subj').value})),
 pray:(v,el)=>el.checked?q(db.from('prayers').insert({user_id:user.id,day:today(),name:v})):q(db.from('prayers').delete().match({day:today(),name:v})),
 toggle:(v,el)=>q(db.from('tasks').update({done:el.checked}).eq('id',v)),
 async edit(v,el){const title=prompt(t('Edit task','عدّل المهمة'),el.dataset.title)?.trim();if(title)await q(db.from('tasks').update({title}).eq('id',v))},
 async del(v){if(confirm(t('Delete this task?','حذف المهمة؟')))await q(db.from('tasks').delete().eq('id',v))},
 preview(v){document.body.dataset.bg=v;return 'stay'},
 buy:v=>q(db.rpc('buy',{item:v})),
 use:v=>q(db.from('profiles').update({bg:v}).eq('id',user.id)),
 async password(){const password=prompt(t('New password (6+ characters)','كلمة مرور جديدة'));if(password){await q(db.auth.updateUser({password}));toast(t('Password changed','تم التغيير'))}},
 logout:()=>q(db.auth.signOut())
};
app.addEventListener('click',async e=>{
 const el=e.target.closest('[data-a]');if(!el)return;
 el.disabled=true;let r;
 try{r=await actions[el.dataset.a](el.dataset.v,el)}catch(x){toast(x.message)}
 el.disabled=false;if(r!=='stay')render();
});
app.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f)),b=e.submitter;
 if(b)b.disabled=true;
 try{
  if(f.dataset.f==='auth'){
   const back=location.origin+location.pathname;
   if(b.value==='reset'){await q(db.auth.resetPasswordForEmail(d.email,{redirectTo:back}));toast(t('Check your email','افحص بريدك'))}
   else if(b.value==='signup'){const r=await q(db.auth.signUp({email:d.email,password:d.password,options:{emailRedirectTo:back}}));if(!r.session)toast(t('Confirm your email, then log in','أكّد بريدك ثم سجّل الدخول'))}
   else await q(db.auth.signInWithPassword(d));
  }else{
   if(f.dataset.f==='task')await q(db.from('tasks').insert({title:d.title.trim()}));
   if(f.dataset.f==='mood')await q(db.from('moods').upsert({user_id:user.id,day:today(),...d}));
   if(f.dataset.f==='name')await q(db.from('profiles').update({name:d.name}).eq('id',user.id));
   toast(t('Saved','تم الحفظ'));render();
  }
 }catch(x){toast(x.message)}
 if(b)b.disabled=false;
});
window.addEventListener('hashchange',render);
if(db)db.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{
 const next=s?.user||null,changed=next?.id!==user?.id;user=next;
 if(changed||ev==='INITIAL_SESSION')render();
 if(ev==='PASSWORD_RECOVERY')actions.password().catch(x=>toast(x.message));
}));else render();

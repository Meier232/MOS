const $=s=>document.querySelector(s);
const IC={
settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
notes:'<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/>',
calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
store:'<path d="M4 8h16l-1 12H5L4 8zM9 8a3 3 0 016 0"/>',
browser:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
photos:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
music:'<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const APPS={store:['Store','Find and add apps'],browser:['Browser','Open websites inside the OS'],photos:['Photos','Your album'],camera:['Camera','Take photos with your phone'],clock:['Clock','Time and stopwatch'],music:['Music','Play MP3s from your device'],settings:['Settings','Theme, PIN and time'],notes:['Notes','Write things down'],calc:['Calculator','Quick maths']};
const mem={};
const ld=(k,d)=>{try{const v=localStorage.getItem('mos:'+k);return v?JSON.parse(v):d}catch(e){return mem[k]??d}};
const sv=(k,v)=>{mem[k]=v;try{localStorage.setItem('mos:'+k,JSON.stringify(v));return true}catch(e){return false}};
let installed=ld('apps',['store','photos','camera','settings','notes']), photos=ld('photos',[]), cfg=Object.assign({theme:'auto',h24:false,pin:''},ld('cfg',{})), notes=ld('notes',[]), recent=[];
if(!installed.includes('settings'))installed.push('settings');
let shuf=false, rep=0, resetArm=false, nid=null, tm={end:0}, bat='', cs={d:'0',a:null,op:null,fresh:true};
let open=null, tracks=[], cur=-1, sw={run:false,t0:0,acc:0};
const au=new Audio();
const notif=[];const toast=m=>{notif.unshift({m,t:Date.now()});notif.length=Math.min(notif.length,20);const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.i);toast.i=setTimeout(()=>t.classList.remove('on'),1800)};
const p2=n=>String(n).padStart(2,'0');
const hm=d=>d.getHours()%12||12;
const clk=d=>cfg.h24?`${p2(d.getHours())}:${p2(d.getMinutes())}`:`${hm(d)}:${p2(d.getMinutes())}`;
const day=d=>d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});

/* lock */
(()=>{const l=$('#lock');let y=null;
const go=()=>{if(cfg.pin){askPin();return}l.classList.add('off')};
l.addEventListener('click',go);
l.addEventListener('pointerdown',e=>y=e.clientY);
l.addEventListener('pointerup',e=>{if(y!==null&&y-e.clientY>60)go();y=null});
l.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go()});l.tabIndex=0;
window.lockNow=()=>{l.classList.remove('off');const b=$('#pinbox');b&&b.remove()};})();

/* home */
function home(){
  const n=new Date(), last=photos[0], t=cur>=0?tracks[cur]:null;
  const apps=installed.map(k=>`<button class="app" data-app="${k}"><span class="ic">${svg(k)}</span>${APPS[k][0]}</button>`).join('');
  $('#home').innerHTML=`
  <div class="top"><span>Minimal OS${bat}</span><span><button data-ov="shade">Alerts${notif.length?' ('+notif.length+')':''}</button> <button data-lock aria-label="Lock">Lock</button></span></div>
  <div class="wid">
    <button class="w" data-app="clock"><span class="big" data-t></span><small data-d></small></button>
    <button class="w" data-app="photos">${last?`<img src="${last}" alt="Latest photo"><span class="cap">Latest photo</span>`:`<small>Photos</small><small>Nothing yet</small>`}<span class="cap">${photos.length} in album</span></button>
    <button class="w wide" data-app="music"><small>${t&&!au.paused?'Playing':'Music'}</small><b>${t?esc(t.name):'Add MP3 songs from your device'}</b></button>
  </div>
  <div class="grid">${apps}</div>`;
  tick();
}
function tick(){tmTick();const n=new Date();document.querySelectorAll('[data-t]').forEach(e=>e.textContent=clk(n));document.querySelectorAll('[data-d]').forEach(e=>e.textContent=day(n));
  const b=$('#bigclock');if(b)b.textContent=`${clk(n)}:${p2(n.getSeconds())}`;
  const s=$('#sw');if(s)s.textContent=fmt(sw.run?sw.acc+Date.now()-sw.t0:sw.acc);
  const pr=$('#pr');if(pr&&au.duration)pr.value=au.currentTime/au.duration*100;}
setInterval(tick,250);
const fmt=ms=>{const c=Math.floor(ms/10)%100,s=Math.floor(ms/1000)%60,m=Math.floor(ms/60000);return `${p2(m)}:${p2(s)}.${p2(c)}`};

/* app shell */
function launch(k){open=k;recent=[k,...recent.filter(x=>x!==k)].slice(0,6);$('#ov').classList.remove('on');const v=$('#view');
  v.innerHTML=`<div class="bh"><h1>${APPS[k][0]}</h1><span><span id="act"></span> <button class="btn ghost" data-ov="recent">Recent</button></span></div><div class="body" id="body"></div><button class="pill" data-home aria-label="Go home"></button>`;
  v.classList.add('on');render();}
function close(){open=null;$('#view').classList.remove('on');home();}
function render(){const b=$('#body');if(!b)return;({store,browser,photos:album,camera,clock:clockApp,music,settings,notes:notesApp,calc:calcApp})[open](b);}

function store(b){
  b.innerHTML=Object.keys(APPS).filter(k=>k!=='store'&&k!=='settings').map(k=>`<div class="row"><span class="ic">${svg(k)}</span><div><b>${APPS[k][0]}</b><small>${APPS[k][1]}</small></div>${installed.includes(k)?`<button class="btn ghost" data-rm="${k}">Remove</button>`:`<button class="btn" data-add="${k}">Get</button>`}</div>`).join('');
}
function browser(b){
  b.style.cssText='display:flex;flex-direction:column;gap:10px;padding-bottom:0';
  b.innerHTML=`<div style="display:flex;gap:8px"><input type="text" id="url" placeholder="Search or enter address" aria-label="Address"><button class="btn" data-go>Go</button></div>
  <div id="frame" style="flex:1;display:flex;flex-direction:column"><div class="empty">Try <button class="btn ghost" data-open="wikipedia.org">wikipedia.org</button> <button class="btn ghost" data-open="openstreetmap.org">openstreetmap.org</button><br><br>Some sites refuse to load inside another page. If a page stays blank, that site blocks it.</div></div>`;
  $('#url').onkeydown=e=>{if(e.key==='Enter')nav($('#url').value)};
}
function nav(q){q=q.trim();if(!q)return;
  const u=/^https?:\/\//.test(q)?q:(q.includes(' ')||!q.includes('.'))?'https://en.wikipedia.org/w/index.php?search='+encodeURIComponent(q):'https://'+q;
  $('#url').value=u;$('#frame').innerHTML=`<iframe src="${u}" title="Web page" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>`;}
function album(b){
  $('#act').innerHTML=`<small>${photos.length} photos</small>`;
  b.innerHTML=photos.length?`<div class="ph">${photos.map((p,i)=>`<img src="${p}" data-ph="${i}" alt="Photo ${photos.length-i}">`).join('')}</div>`:`<div class="empty">No photos yet. Take one with Camera.</div>`;
}
function camera(b){
  b.innerHTML=`<div class="empty">Tap the shutter to open your phone’s camera. The photo is saved to Photos.</div><button class="shut" data-shoot aria-label="Take photo"></button>${photos[0]?`<div style="text-align:center"><img src="${photos[0]}" alt="Last photo" style="width:72px;height:72px;object-fit:cover;border-radius:12px"></div>`:''}`;
}
function clockApp(b){
  b.innerHTML=`<div class="big2" id="bigclock"></div><div style="text-align:center;color:var(--mut)" data-d></div>
  <hr style="border:0;border-top:1px solid var(--line);margin:32px 0">
  <div class="big2" id="sw" style="font-size:48px;margin-top:0"></div>
  <div class="ctl"><button class="btn" data-sw="go">${sw.run?'Stop':'Start'}</button><button class="btn ghost" data-sw="reset">Reset</button></div><hr style="border:0;border-top:1px solid var(--line);margin:32px 0"><div class="big2" id="tm" style="font-size:48px;margin-top:0"></div><div class="ctl"><input type="text" id="tmin" inputmode="numeric" value="5" aria-label="Minutes" style="max-width:80px;text-align:center"><button class="btn" data-tm="go">${tm.end?'Cancel':'Start timer'}</button></div>`;tick();
}
function play(i){if(i<0||i>=tracks.length)return;cur=i;au.src=tracks[i].url;au.play().catch(()=>{});}
au.onended=()=>{rep===2?play(cur):nextTrack()};
au.onplay=au.onpause=()=>{open==='music'?render():open||home()};

/* camera / music inputs */
$('#cam').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    photos.unshift(c.toDataURL('image/jpeg',.7));if(!sv('photos',photos))toast('Saved for this session only');else toast('Saved to Photos');render();};im.src=r.result};r.readAsDataURL(f);e.target.value=''};

/* one click handler for everything */
document.addEventListener('click',e=>{const t=e.target.closest('button,img');if(!t)return;const d=t.dataset;if(extra(d))return;
  if(d.app)return launch(d.app);
  if('home' in d)return close();
  if('lock' in d)return lockNow();
  if(d.add){installed.push(d.add);sv('apps',installed);toast(APPS[d.add][0]+' added');return render();}
  if(d.rm){installed=installed.filter(k=>k!==d.rm);sv('apps',installed);toast(APPS[d.rm][0]+' removed');return render();}
  if('go' in d)return nav($('#url').value);
  if(d.open)return nav(d.open);
  if(d.ph!==undefined){const i=+d.ph;if(confirm_(i))return;return;}
  if('shoot' in d)return $('#cam').click();
  if(d.sw==='go'){sw.run?(sw.acc+=Date.now()-sw.t0):(sw.t0=Date.now());sw.run=!sw.run;return render();}
  if(d.sw==='reset'){sw={run:false,t0:0,acc:0};return render();}
  if('pick' in d)return $('#aud').click();
  if(d.track)return play(+d.track);
  if(d.m==='play'){tracks.length&&(au.paused?au.play():au.pause());return;}
  if(d.m==='next')return play((cur+1)%tracks.length);
  if(d.m==='prev')return play((cur-1+tracks.length)%tracks.length);
});
/* photo viewer with in-page delete (no browser dialogs) */
function confirm_(i){const b=$('#body');b.innerHTML=`<img src="${photos[i]}" alt="Photo" style="width:100%;border-radius:12px"><div class="ctl"><button class="btn ghost" id="back">Back</button><button class="btn" id="del">Delete photo</button></div>`;
  $('#back').onclick=()=>render();$('#del').onclick=()=>{photos.splice(i,1);sv('photos',photos);toast('Photo deleted');render();};return true;}

/* ---- v2 additions ---- */
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function applyTheme(){const r=document.documentElement;cfg.theme==='auto'?r.removeAttribute('data-theme'):r.dataset.theme=cfg.theme}
applyTheme();
if(navigator.getBattery)navigator.getBattery().then(b=>{const u=()=>{bat=' '+Math.round(b.level*100)+'%';if(!open)home()};u();b.onlevelchange=u}).catch(()=>{});
function askPin(){let b=$('#pinbox');if(b)return $('#pin').focus();b=document.createElement('div');b.id='pinbox';b.style.marginTop='28px';
 b.innerHTML='<input id="pin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN" aria-label="PIN" style="background:#262a2f;border:1px solid #383d43;color:#f2f3f4;border-radius:999px;padding:10px 16px;font:inherit;text-align:center;width:160px"><div id="pinerr" style="color:#9aa1a8;height:20px;margin-top:8px"></div>';
 $('#lock').insertBefore(b,$('#lock .h'));['click','pointerdown','pointerup'].forEach(t=>b.addEventListener(t,e=>e.stopPropagation()));
 const i=$('#pin');i.oninput=()=>{if(i.value===cfg.pin){i.value='';$('#lock').classList.add('off')}else if(i.value.length>=cfg.pin.length){$('#pinerr').textContent='Wrong PIN';i.value=''}};i.focus()}
function ov(kind){const o=$('#ov');let h;
 if(kind==='shade')h=`<div class="bh"><h1>Notifications</h1><span><button class="btn ghost" data-ovc="clear">Clear</button> <button class="btn" data-ovc="x">Done</button></span></div><div class="body">${notif.length?notif.map(n=>`<div class="row"><div><b>${esc(n.m)}</b><small>${clk(new Date(n.t))}</small></div></div>`).join(''):'<div class="empty">No notifications.</div>'}</div>`;
 else h=`<div class="bh"><h1>Recent apps</h1><button class="btn" data-ovc="x">Done</button></div><div class="body">${recent.length?recent.map(k=>`<div class="row"><span class="ic">${svg(k)}</span><div><b>${APPS[k][0]}</b></div><button class="btn" data-app="${k}">Open</button><button class="btn ghost" data-rc="${k}">Close</button></div>`).join(''):'<div class="empty">No recent apps.</div>'}</div>`;
 o.innerHTML=h;o.classList.add('on')}
function settings(b){const s=v=>cfg.theme===v?'btn':'btn ghost';
 b.innerHTML=`<div class="row"><div><b>Theme</b></div><span style="display:flex;gap:6px"><button class="${s('auto')}" data-th="auto">Auto</button><button class="${s('light')}" data-th="light">Light</button><button class="${s('dark')}" data-th="dark">Dark</button></span></div>
 <div class="row"><div><b>24-hour time</b></div><button class="${cfg.h24?'btn':'btn ghost'}" data-h24>${cfg.h24?'On':'Off'}</button></div>
 <div class="row"><div><b>Lock PIN</b><small>${cfg.pin?'PIN is set':'No PIN. A casual lock only.'}</small></div>${cfg.pin?'<button class="btn ghost" data-clrpin>Remove</button>':''}</div>
 <div class="row"><input type="password" id="np" inputmode="numeric" maxlength="8" placeholder="New PIN, 4 to 8 digits" aria-label="New PIN"><button class="btn" data-setpin>Set</button></div>
 <div class="row"><div><b>Reset</b><small>Erase photos, notes, songs and settings</small></div><button class="btn ghost" data-reset>${resetArm?'Tap again to erase':'Reset'}</button></div>`}
function notesApp(b){
 if(nid!==null){const n=notes.find(x=>x.id===nid);if(!n){nid=null;return notesApp(b)}
  b.innerHTML=`<textarea id="nt" aria-label="Note" style="width:100%;height:55%;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:14px;font:inherit;resize:none">${esc(n.text)}</textarea><div class="ctl"><button class="btn ghost" data-nback>Back</button><button class="btn ghost" data-ndel>Delete</button></div>`;
  $('#nt').oninput=e=>{n.text=e.target.value;n.t=Date.now();sv('notes',notes)};return}
 b.innerHTML=`<button class="btn" data-nnew>New note</button>`+(notes.length?notes.map(n=>`<div class="row"><div><b>${esc(n.text.split('\n')[0]||'Untitled')}</b><small>${new Date(n.t).toLocaleDateString()}</small></div><button class="btn ghost" data-nopen="${n.id}">Open</button></div>`).join(''):'<div class="empty">No notes yet.</div>')}
const calcOp=(a,b,o)=>o==='+'?a+b:o==='−'?a-b:o==='×'?a*b:b===0?NaN:a/b;
function calcPress(k){
 if(/\d/.test(k)){cs.d=cs.fresh||cs.d==='0'?k:cs.d+k;cs.fresh=false}
 else if(k==='.'){if(cs.fresh){cs.d='0.';cs.fresh=false}else if(!cs.d.includes('.'))cs.d+='.'}
 else if(k==='C')cs={d:'0',a:null,op:null,fresh:true};
 else if(k==='±')cs.d=String(-parseFloat(cs.d)||0);
 else if(k==='%')cs.d=String(parseFloat(cs.d)/100);
 else{if(cs.op&&!cs.fresh)cs.d=String(+calcOp(cs.a,parseFloat(cs.d),cs.op).toPrecision(12));cs.a=parseFloat(cs.d);cs.op=k==='='?null:k;cs.fresh=true}}
function calcApp(b){const K=['C','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','='];
 b.innerHTML=`<div class="big2" style="text-align:right;margin:10px 0 18px;font-size:56px;overflow:hidden">${cs.d==='NaN'?'Error':cs.d}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${K.map(k=>`<button class="ck${'÷×−+='.includes(k)?' o':''}" data-k="${k}"${k==='0'?' style="grid-column:span 2"':''}>${k}</button>`).join('')}</div>`}
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start();o.stop(a.currentTime+.4)}catch(e){}}
function tmTick(){const e=$('#tm');if(tm.end&&Date.now()>=tm.end){tm.end=0;toast('Timer finished');navigator.vibrate&&navigator.vibrate([300,100,300]);beep();if(open==='clock')render()}
 if(e){const r=tm.end?Math.max(0,tm.end-Date.now()):0;e.textContent=`${p2(Math.floor(r/60000))}:${p2(Math.floor(r/1000)%60)}`}}
/* music: MP3 files kept in IndexedDB */
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('mos',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const dbDo=(mode,fn)=>idb().then(db=>new Promise((res,rej)=>{const tx=db.transaction('songs',mode),r=fn(tx.objectStore('songs'));tx.oncomplete=()=>{res(r&&r.result);db.close()};tx.onerror=()=>rej(tx.error)}));
dbDo('readonly',s=>s.getAll()).then(rows=>{tracks=rows.map(r=>({id:r.id,name:r.name,url:URL.createObjectURL(r.blob)}));if(open==='music')render();else if(!open)home()}).catch(()=>{});
$('#aud').onchange=async e=>{let n=0;for(const f of [...e.target.files]){if(!(f.type.startsWith('audio/')||/\.mp3$/i.test(f.name)))continue;const name=f.name.replace(/\.[^.]+$/,'');let id=null;try{id=await dbDo('readwrite',s=>s.add({name,blob:f}))}catch(x){}tracks.push({id,name,url:URL.createObjectURL(f)});n++}
 e.target.value='';toast(n?n+(n>1?' songs added':' song added'):'Choose MP3 or audio files');if(cur<0&&tracks.length)play(0);render()};
function nextTrack(){if(!tracks.length)return;if(cur<0)return play(0);if(shuf&&tracks.length>1){let i;do{i=Math.floor(Math.random()*tracks.length)}while(i===cur);return play(i)}
 if(cur+1>=tracks.length&&rep===0){au.pause();return}play((cur+1)%tracks.length)}
function music(b){const t=tracks[cur];
 b.innerHTML=`<button class="btn" data-pick>Add MP3 files</button>
 ${t?`<div class="big2" style="font-size:22px;font-weight:600;letter-spacing:-.3px">${esc(t.name)}</div><input class="prog" id="pr" type="range" min="0" max="100" step=".1" value="0" aria-label="Seek"><div class="ctl"><button class="btn ghost" data-m="prev">Prev</button><button class="btn" data-m="play">${au.paused?'Play':'Pause'}</button><button class="btn ghost" data-m="next">Next</button></div><div class="ctl" style="margin-top:0"><button class="${shuf?'btn':'btn ghost'}" data-m="shuf">Shuffle</button><button class="${rep?'btn':'btn ghost'}" data-m="rep">${['Repeat off','Repeat all','Repeat one'][rep]}</button></div>`:'<div class="empty">No songs yet. Add MP3 files from your device. They stay after you close the app.</div>'}
 ${tracks.map((x,i)=>`<div class="row"><div><b>${esc(x.name)}</b></div><button class="btn ghost" data-track="${i}">${i===cur?'Selected':'Play'}</button><button class="btn ghost" data-trdel="${i}">Remove</button></div>`).join('')}`;
 const pr=$('#pr');if(pr)pr.oninput=()=>{if(au.duration)au.currentTime=pr.value/100*au.duration}}
function extra(d){
 if(d.ov){ov(d.ov);return true}
 if(d.ovc==='x'){$('#ov').classList.remove('on');return true}
 if(d.ovc==='clear'){notif.length=0;ov('shade');return true}
 if(d.rc){recent=recent.filter(k=>k!==d.rc);ov('recent');return true}
 if(d.th){cfg.theme=d.th;sv('cfg',cfg);applyTheme();render();return true}
 if('h24' in d){cfg.h24=!cfg.h24;sv('cfg',cfg);render();return true}
 if('clrpin' in d){cfg.pin='';sv('cfg',cfg);toast('PIN removed');render();return true}
 if('setpin' in d){const v=$('#np').value.trim();if(/^\d{4,8}$/.test(v)){cfg.pin=v;sv('cfg',cfg);toast('PIN set');render()}else toast('Use 4 to 8 digits');return true}
 if('reset' in d){if(!resetArm){resetArm=true;render();setTimeout(()=>{resetArm=false;open==='settings'&&render()},4000);return true}
  try{localStorage.clear()}catch(x){}
  idb().then(db=>db.close()).catch(()=>{}).then(()=>{const r=indexedDB.deleteDatabase('mos');r.onsuccess=r.onerror=r.onblocked=()=>location.reload()});return true}
 if('nnew' in d){const n={id:Date.now(),text:'',t:Date.now()};notes.unshift(n);nid=n.id;sv('notes',notes);render();setTimeout(()=>{const e=$('#nt');e&&e.focus()},50);return true}
 if(d.nopen){nid=+d.nopen;render();return true}
 if('nback' in d){nid=null;notes=notes.filter(x=>x.text.trim());notes.sort((a,b)=>b.t-a.t);sv('notes',notes);render();return true}
 if('ndel' in d){notes=notes.filter(x=>x.id!==nid);sv('notes',notes);nid=null;render();return true}
 if(d.k){calcPress(d.k);render();return true}
 if(d.tm==='go'){if(tm.end)tm.end=0;else{const m=parseFloat($('#tmin').value);if(m>0)tm.end=Date.now()+m*60000}render();return true}
 if(d.m==='next'){nextTrack();return true}
 if(d.m==='shuf'){shuf=!shuf;render();return true}
 if(d.m==='rep'){rep=(rep+1)%3;render();return true}
 if(d.trdel){const i=+d.trdel,x=tracks[i];if(x.id!=null)dbDo('readwrite',s=>s.delete(x.id)).catch(()=>{});URL.revokeObjectURL(x.url);tracks.splice(i,1);if(i===cur){au.pause();au.removeAttribute('src');cur=-1}else if(i<cur)cur--;render();return true}
 return false}

home();

/* offline support */
if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});}

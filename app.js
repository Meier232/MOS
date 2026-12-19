const $=s=>document.querySelector(s);
const IC={
store:'<path d="M4 8h16l-1 12H5L4 8zM9 8a3 3 0 016 0"/>',
browser:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
photos:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
music:'<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const APPS={store:['Store','Find and add apps'],browser:['Browser','Open websites inside the OS'],photos:['Photos','Your album'],camera:['Camera','Take photos with your phone'],clock:['Clock','Time and stopwatch'],music:['Music','Play audio from your device']};
const mem={};
const ld=(k,d)=>{try{const v=localStorage.getItem('mos:'+k);return v?JSON.parse(v):d}catch(e){return mem[k]??d}};
const sv=(k,v)=>{mem[k]=v;try{localStorage.setItem('mos:'+k,JSON.stringify(v));return true}catch(e){return false}};
let installed=ld('apps',['store','photos','camera']), photos=ld('photos',[]);
let open=null, tracks=[], cur=-1, sw={run:false,t0:0,acc:0};
const au=new Audio();
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.i);toast.i=setTimeout(()=>t.classList.remove('on'),1800)};
const p2=n=>String(n).padStart(2,'0');
const hm=d=>d.getHours()%12||12;
const clk=d=>`${hm(d)}:${p2(d.getMinutes())}`;
const day=d=>d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});

/* lock */
(()=>{const l=$('#lock');let y=null;
const go=()=>l.classList.add('off');
l.addEventListener('click',go);
l.addEventListener('pointerdown',e=>y=e.clientY);
l.addEventListener('pointerup',e=>{if(y!==null&&y-e.clientY>60)go();y=null});
l.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go()});l.tabIndex=0;
window.lockNow=()=>l.classList.remove('off');})();

/* home */
function home(){
  const n=new Date(), last=photos[0], t=cur>=0?tracks[cur]:null;
  const apps=installed.map(k=>`<button class="app" data-app="${k}"><span class="ic">${svg(k)}</span>${APPS[k][0]}</button>`).join('');
  $('#home').innerHTML=`
  <div class="top"><span>Minimal OS</span><button data-lock aria-label="Lock">Lock</button></div>
  <div class="wid">
    <button class="w" data-app="clock"><span class="big" data-t></span><small data-d></small></button>
    <button class="w" data-app="photos">${last?`<img src="${last}" alt="Latest photo"><span class="cap">Latest photo</span>`:`<small>Photos</small><small>Nothing yet</small>`}<span class="cap">${photos.length} in album</span></button>
    <button class="w wide" data-app="music"><small>${t&&!au.paused?'Playing':'Music'}</small><b>${t?t.name:'Add songs from your device'}</b></button>
  </div>
  <div class="grid">${apps}</div>`;
  tick();
}
function tick(){const n=new Date();document.querySelectorAll('[data-t]').forEach(e=>e.textContent=clk(n));document.querySelectorAll('[data-d]').forEach(e=>e.textContent=day(n));
  const b=$('#bigclock');if(b)b.textContent=`${clk(n)}:${p2(n.getSeconds())}`;
  const s=$('#sw');if(s)s.textContent=fmt(sw.run?sw.acc+Date.now()-sw.t0:sw.acc);
  const pr=$('#pr');if(pr&&au.duration)pr.value=au.currentTime/au.duration*100;}
setInterval(tick,250);
const fmt=ms=>{const c=Math.floor(ms/10)%100,s=Math.floor(ms/1000)%60,m=Math.floor(ms/60000);return `${p2(m)}:${p2(s)}.${p2(c)}`};

/* app shell */
function launch(k){open=k;const v=$('#view');
  v.innerHTML=`<div class="bh"><h1>${APPS[k][0]}</h1><span id="act"></span></div><div class="body" id="body"></div><button class="pill" data-home aria-label="Go home"></button>`;
  v.classList.add('on');render();}
function close(){open=null;$('#view').classList.remove('on');home();}
function render(){const b=$('#body');if(!b)return;({store,browser,photos:album,camera,clock:clockApp,music})[open](b);}

function store(b){
  b.innerHTML=Object.keys(APPS).filter(k=>k!=='store').map(k=>`<div class="row"><span class="ic">${svg(k)}</span><div><b>${APPS[k][0]}</b><small>${APPS[k][1]}</small></div>${installed.includes(k)?`<button class="btn ghost" data-rm="${k}">Remove</button>`:`<button class="btn" data-add="${k}">Get</button>`}</div>`).join('');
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
  <div class="ctl"><button class="btn" data-sw="go">${sw.run?'Stop':'Start'}</button><button class="btn ghost" data-sw="reset">Reset</button></div>`;tick();
}
function music(b){
  const t=tracks[cur];
  b.innerHTML=`<button class="btn" data-pick>Add songs</button>
  ${t?`<div class="big2" style="font-size:22px;font-weight:600;letter-spacing:-.3px">${t.name}</div><input class="prog" id="pr" type="range" min="0" max="100" step=".1" value="0" aria-label="Seek"><div class="ctl"><button class="btn ghost" data-m="prev">Prev</button><button class="btn" data-m="play">${au.paused?'Play':'Pause'}</button><button class="btn ghost" data-m="next">Next</button></div>`:`<div class="empty">No songs yet. Add audio files from your device.</div>`}
  ${tracks.map((x,i)=>`<div class="row"><div><b>${x.name}</b></div><button class="btn ghost" data-track="${i}">${i===cur?'Selected':'Play'}</button></div>`).join('')}`;
  const pr=$('#pr');if(pr)pr.oninput=()=>{if(au.duration)au.currentTime=pr.value/100*au.duration};
}
function play(i){if(i<0||i>=tracks.length)return;cur=i;au.src=tracks[i].url;au.play().catch(()=>{});}
au.onended=()=>play((cur+1)%tracks.length);
au.onplay=au.onpause=()=>{open==='music'?render():open||home()};

/* camera / music inputs */
$('#cam').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    photos.unshift(c.toDataURL('image/jpeg',.7));if(!sv('photos',photos))toast('Saved for this session only');else toast('Saved to Photos');render();};im.src=r.result};r.readAsDataURL(f);e.target.value=''};
$('#aud').onchange=e=>{[...e.target.files].forEach(f=>tracks.push({name:f.name.replace(/\.[^.]+$/,''),url:URL.createObjectURL(f)}));if(cur<0&&tracks.length)play(0);e.target.value='';render();};

/* one click handler for everything */
document.addEventListener('click',e=>{const t=e.target.closest('button,img');if(!t)return;const d=t.dataset;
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
home();

/* offline support */
if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});}

// 독서모임 글 후기 목록: "독서모임 후기" 버튼을 누르면 블로그·인스타 목록 대신 보임
// 내용은 js/club-voices.js (처음 누를 때 불러옴)
(function(){
const $=id=>document.getElementById(id);
const btn=$('clubVoiceBtn'), box=$('clubVoices'), wall=$('wall');
if(!btn||!box||!wall) return;
const list=$('cvList'), pager=$('cvPager'), q=$('cvSearch'), hits=$('cvHits'), count=$('wallCount');
const note=document.querySelector('.wall-wrap .wall-note'), viewBox=document.querySelector('.wall-view');
const PER=10;
let data=null, shown=[], page=1, on=false, prevCount='', prevNote='', prevTtl='';
const ttl=document.querySelector('.wall-ttl');

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>String(s).toLowerCase().replace(/\s+/g,'');
const fmt=d=>d?d.replace(/-/g,'.'):'';
const paras=t=>esc(t).split(/\n{2,}|\n/).filter(x=>x.trim()).map(x=>`<p>${x}</p>`).join('');

function load(){
  // 구글 시트 저장소가 있으면 거기서(새로 쓴 후기까지 바로 보임), 없으면 js/club-voices.js
  const R=window.ReviewStore;
  if(R&&R.remote) return R.raw().then(items=>{
    setTotal(items.length);
    return items.map(r=>({d:r.d,b:r.b,t:r.t,n:r.n,x:r.x}));
  });
  if(window.CHAEGRO_CLUB_VOICES) return Promise.resolve(window.CHAEGRO_CLUB_VOICES);
  return new Promise((ok,no)=>{
    const s=document.createElement('script');
    s.src='js/club-voices.js?v='+(btn.dataset.v||'1');
    s.onload=()=>ok(window.CHAEGRO_CLUB_VOICES||[]); s.onerror=no;
    document.body.appendChild(s);
  });
}

// 위쪽 큰 숫자(블로그·인스타 + 독서모임) 다시 계산
function setTotal(n){
  btn.dataset.count=n;
  const t=document.getElementById('voiceTotal');
  if(t&&window.CG_WALL_TOTAL!=null) t.textContent=(window.CG_WALL_TOTAL+n).toLocaleString('ko-KR');
}

function render(){
  const pages=Math.max(1,Math.ceil(shown.length/PER)); page=Math.min(page,pages);
  const part=shown.slice((page-1)*PER,page*PER);
  list.innerHTML=part.length?part.map(r=>{
    const ex=r.x.replace(/\s+/g,' ').slice(0,150);
    return `<li class="cv-item">
      <button type="button" class="cv-head" aria-expanded="false">
        ${r.b?`<span class="cv-book">${esc(r.b)}</span>`:''}
        <span class="cv-title">${esc(r.t||'독서모임 후기')}</span>
        <span class="cv-ex">${esc(ex)}${r.x.length>150?'…':''}</span>
        <span class="cv-meta">${[r.n,fmt(r.d)].filter(Boolean).map(esc).join('<i>·</i>')}<em class="cv-more">펼쳐 읽기</em></span>
      </button>
      <div class="cv-body" hidden>${paras(r.x)}</div>
    </li>`;
  }).join(''):'<li class="cv-empty">찾는 후기가 없어요. 다른 낱말로 찾아보세요.</li>';
  const nums=[]; for(let i=1;i<=pages;i++) if(i===1||i===pages||Math.abs(i-page)<=2) nums.push(i); else if(nums[nums.length-1]!=='…') nums.push('…');
  pager.hidden=pages<2;
  pager.innerHTML=`<button type="button" data-p="${page-1}" ${page===1?'disabled':''} aria-label="이전 페이지">‹</button>`
    +nums.map(n=>n==='…'?'<span>…</span>':`<button type="button" data-p="${n}" ${n===page?'aria-current="page"':''}>${n}</button>`).join('')
    +`<button type="button" data-p="${page+1}" ${page===pages?'disabled':''} aria-label="다음 페이지">›</button>`;
}

function search(){
  const k=norm(q.value);
  shown=k?data.filter(r=>r._s.includes(k)):data;
  hits.textContent=k?`${shown.length.toLocaleString('ko-KR')}개`:'';
  count.textContent=shown.length.toLocaleString('ko-KR');
  page=1; render();
}

function enter(){
  if(on) return; on=true;
  prevCount=count.textContent; prevNote=note?note.innerHTML:''; prevTtl=ttl?ttl.innerHTML:'';
  if(ttl) ttl.textContent='토요일 아침, 독서모임에서 남긴 이야기';
  btn.setAttribute('aria-pressed','true');
  document.querySelectorAll('.wall-filter button').forEach(b=>b.setAttribute('aria-pressed','false'));
  viewBox&&viewBox.classList.add('off');
  wall.hidden=true; const wp=wall.nextElementSibling; if(wp&&wp.classList.contains('wall-pager')) wp.style.display='none';
  box.hidden=false;
  if(note) note.textContent='토요일 아침 독서모임에 참여한 분들이 남긴 글입니다. 누르면 전체 글이 펼쳐집니다.';
  if(data&&!(window.ReviewStore&&window.ReviewStore.remote)){ search(); return; }
  list.innerHTML='<li class="cv-empty">후기를 불러오는 중…</li>';
  load().then(d=>{
    data=d.map(r=>({...r,_s:norm([r.b,r.t,r.n,r.x].join(' '))}));
    if(on) search();
  }).catch(()=>{list.innerHTML='<li class="cv-empty">후기를 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.</li>';});
}
function leave(){
  if(!on) return; on=false;
  btn.setAttribute('aria-pressed','false');
  viewBox&&viewBox.classList.remove('off');
  wall.hidden=false; const wp=wall.nextElementSibling; if(wp&&wp.classList.contains('wall-pager')) wp.style.display='';
  box.hidden=true;
  if(note) note.innerHTML=prevNote;
  if(ttl) ttl.innerHTML=prevTtl;
  count.textContent=prevCount;
}

btn.addEventListener('click',()=>on?null:enter());
// 구글 시트를 쓰면 숫자를 실제 후기 수로 맞춤(조금 늦게 받아서 첫 화면 속도 유지)
if(window.ReviewStore&&window.ReviewStore.remote){
  const go=()=>window.ReviewStore.raw().then(i=>setTotal(i.length)).catch(()=>{});
  'requestIdleCallback' in window?requestIdleCallback(go,{timeout:4000}):setTimeout(go,2500);
}
// 전체·블로그·인스타그램이나 목록·사진을 누르면 블로그·인스타 목록으로 돌아감
document.querySelectorAll('.wall-filter button').forEach(b=>b.addEventListener('click',leave,true));
document.querySelectorAll('.wall-view button').forEach(b=>b.addEventListener('click',()=>{
  if(!on) return;
  leave();
  const cur=document.querySelector('.wall-filter button[data-type="all"]'); cur&&cur.click();
},true));

let t; q.addEventListener('input',()=>{clearTimeout(t); t=setTimeout(search,200);});
list.addEventListener('click',e=>{
  const h=e.target.closest('.cv-head'); if(!h) return;
  const open=h.getAttribute('aria-expanded')!=='true';
  h.setAttribute('aria-expanded',open);
  h.nextElementSibling.hidden=!open;
  h.querySelector('.cv-more').textContent=open?'접기':'펼쳐 읽기';
});
pager.addEventListener('click',e=>{
  const b=e.target.closest('button[data-p]'); if(!b||b.disabled) return;
  page=+b.dataset.p; render();
  const top=box.getBoundingClientRect().top; if(top<0) box.scrollIntoView({behavior:'smooth',block:'start'});
});
})();

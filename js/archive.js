// 지난 7년의 책: 연도별 포스터 + 크게 보기
(function(){
const $=id=>document.getElementById(id);
const DATA=window.CHAEGRO_ARCHIVE||[]; if(!$('arGrid')||!DATA.length) return;
const IMG='img/archive/';
// 2027년 탭은 미리 만들어 둠(포스터가 올라오기 전에는 안내 문구만)
const UPCOMING=[2027];
const years=[...new Set([...DATA.map(d=>d.year),...UPCOMING])].sort((a,b)=>b-a);
let year=Math.max(...DATA.map(d=>d.year)), list=[], cur=0, page=0;

// 연도 탭
$('arYears').innerHTML=years.map(y=>`<button role="tab" aria-selected="${y===year}" data-y="${y}">${y}</button>`).join('');
$('arYears').addEventListener('click',e=>{const b=e.target.closest('button'); if(b){year=+b.dataset.y; render();}});
$('arYears').addEventListener('keydown',e=>{
  const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(!d) return;
  const i=years.indexOf(year), n=years[(i+d+years.length)%years.length];
  year=n; render(); $('arYears').querySelector(`[data-y="${n}"]`).focus();
});
$('arCount').textContent=DATA.filter(d=>d.imgs.length).length+'장';
const pages=d=>Math.max(1,d.imgs.length); // 포스터가 없는 달도 한 장으로 셈
const BOOKS=window.CHAEGRO_ARCHIVE_BOOKS||{};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const md=d=>{const [,m,dd]=d.split('-'); return `${+m}.${+dd}`;};
const ALL=Object.keys(BOOKS).flatMap(id=>BOOKS[id].filter(b=>!b.k).map(b=>({...b,id})));
if($('arBookCount')) $('arBookCount').textContent=ALL.length;

function render(){
  [...$('arYears').children].forEach(b=>{const on=+b.dataset.y===year; b.setAttribute('aria-selected',on); b.tabIndex=on?0:-1;});
  list=DATA.filter(d=>d.year===year);
  if(!list.length){ $('arGrid').innerHTML=`<li class="ar-empty">${year}년 책 목록과 포스터는 매 분기 시작 전에 올라옵니다.</li>`; return; }
  $('arGrid').innerHTML=list.map((d,i)=>`<li><button type="button" data-i="${i}" aria-label="${d.label} ${d.imgs.length?'포스터 크게 보기':'책 목록 보기'}">
    ${d.imgs.length?`<div class="th"><img src="${IMG}${d.imgs[0]}-s.jpg" alt="" loading="lazy">${d.imgs.length>1?`<span class="n">${d.imgs.length}장</span>`:''}</div>`
      :`<div class="th txt"><em>${d.label.replace(/^(\d{4})년 /,'$1 · ')}</em><ol>${(BOOKS[d.id]||[]).map(b=>`<li class="${b.k?'k':''}">${esc(b.t)}</li>`).join('')}</ol><span>포스터 없이 목록만 남아 있어요</span></div>`}
    <b>${d.label.replace(/^\d{4}년 /,'')}</b>${d.check?'<small>연도 확인 필요</small>':''}</button></li>`).join('');
}
render();

// 크게 보기: 같은 연도 안에서 좌우로 넘김, 여러 장이면 장마다 넘김
const view=$('arView'), img=$('arImg');
function show(){
  const d=list[cur];
  view.classList.toggle('no-poster',!d.imgs.length);
  if(d.imgs.length){ img.src=IMG+d.imgs[page]+'.jpg'; img.alt=d.label+' 독서모임 포스터'; } else { img.removeAttribute('src'); img.alt=''; }
  $('arLabel').textContent=d.label;
  $('arPage').textContent=d.imgs.length>1?`${page+1} / ${d.imgs.length}`:'';
  $('arBooks').innerHTML=(BOOKS[d.id]||[]).map(b=>`<li class="${b.k?'muted':''}"><time>${md(b.d)}</time><span>${esc(b.t)}${b.th?`<span class="th">${esc(b.th)}</span>`:''}</span>${b.a?`<small>${esc(b.a)}</small>`:''}</li>`).join('')||'<li class="muted"><span>목록 준비 중</span></li>';
  $('arPrev').disabled=cur===0&&page===0;
  $('arNext').disabled=cur===list.length-1&&page===pages(d)-1;
}
function step(n){
  const d=list[cur];
  if(n>0){ if(page<pages(d)-1) page++; else if(cur<list.length-1){cur++; page=0;} }
  else { if(page>0) page--; else if(cur>0){cur--; page=pages(list[cur])-1;} }
  show();
}
$('arGrid').addEventListener('click',e=>{const b=e.target.closest('button[data-i]'); if(!b) return; cur=+b.dataset.i; page=0; show(); view.showModal();});
$('arPrev').onclick=()=>step(-1); $('arNext').onclick=()=>step(1);
view.addEventListener('keydown',e=>{if(e.key==='ArrowRight') step(1); if(e.key==='ArrowLeft') step(-1);});
view.addEventListener('click',e=>{if(e.target===view) view.close();}); // 바깥 누르면 닫기
view.querySelector('[data-close]').onclick=()=>view.close();
// 지난 책 찾기: 제목·저자로 검색, 누르면 그 포스터를 연다
const norm=t=>t.toLowerCase().replace(/[\s·,.:()\-]/g,'');
function search(){
  const q=$('arSearch').value.trim(), nq=norm(q);
  $('arGrid').hidden=!!q; $('arYears').style.visibility=q?'hidden':''; $('arResults').hidden=!q;
  if(!q){ $('arHits').textContent=''; return; }
  const hits=ALL.filter(b=>norm(b.t+(b.a||'')).includes(nq));
  $('arHits').textContent=hits.length?`${hits.length}권`:'찾는 책이 없어요';
  const hl=t=>{const i=t.toLowerCase().indexOf(q.toLowerCase()); return i<0?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+q.length))+'</mark>'+esc(t.slice(i+q.length));};
  $('arResults').innerHTML=hits.slice(0,80).map(b=>`<li><button type="button" data-id="${b.id}"><time>${b.d.replace(/-/g,'.')}</time><span>${hl(b.t)}</span>${b.a?`<small>${hl(b.a)}</small>`:''}</button></li>`).join('');
}
$('arSearch').addEventListener('input',search);
$('arResults').addEventListener('click',e=>{
  const b=e.target.closest('button[data-id]'); if(!b) return;
  const d=DATA.find(x=>x.id===b.dataset.id); if(!d) return;
  year=d.year; render(); cur=list.indexOf(d); page=0; show(); view.showModal();
});

// 휴대폰: 좌우로 밀어서 넘기기
let sx=null;
view.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;},{passive:true});
view.addEventListener('touchend',e=>{if(sx===null) return; const dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>50) step(dx<0?1:-1); sx=null;});
})();

// 이달의 책 올리기 (관리자)
(function(){
const $=id=>document.getElementById(id), S=BookListStore, esc=ReviewUI.esc;
const pad=n=>String(n).padStart(2,'0');
let poster=null, editing=null, urls=[];
const objURL=b=>{const u=URL.createObjectURL(b); urls.push(u); return u;};
const monthLabel=m=>{const [y,mo]=m.split('-'); return `${y}년 ${+mo}월`;};

/* 책 줄 */
function rowHTML(b={}){
  return `<div class="r">
    <input type="date" class="d" value="${esc(b.date||'')}" aria-label="모임 날짜">
    <select class="th" aria-label="테마">${['',...S.THEMES].map(t=>`<option value="${t}" ${t===(b.theme||'')?'selected':''}>${t||'자유'}</option>`).join('')}</select>
    <input class="t" value="${esc(b.title||'')}" placeholder="책 제목" aria-label="책 제목">
    <input class="a" value="${esc(b.author||'')}" placeholder="저자" aria-label="저자">
    <input class="l" type="url" value="${esc(b.link||'')}" placeholder="https://" aria-label="책 소개 링크">
    <button type="button" class="r-del" aria-label="이 줄 삭제">×</button></div>`;
}
const setRows=list=>{$('rows').innerHTML=list.map(rowHTML).join('');};
const readRows=()=>[...$('rows').children].map(r=>({date:r.querySelector('.d').value,theme:r.querySelector('.th').value,
  title:r.querySelector('.t').value.trim(),author:r.querySelector('.a').value.trim(),link:r.querySelector('.l').value.trim()}));
$('rows').addEventListener('click',e=>{if(e.target.closest('.r-del')) e.target.closest('.r').remove();});
$('addRow').onclick=()=>{$('rows').insertAdjacentHTML('beforeend',rowHTML()); $('rows').lastElementChild.querySelector('.t').focus();};

// 월을 바꾸면 그달 1~4번째 토요일로 다시 채우기(5번째 토요일은 모임 없음, 필요하면 '책 추가'). 이미 적은 제목은 순서대로 유지
$('month').addEventListener('change',e=>{
  const m=e.target.value; if(!m) return;
  const old=readRows().filter(b=>b.title);
  setRows(S.saturdays(m).slice(0,4).map((s,i)=>({...s,...(old[i]?{title:old[i].title,author:old[i].author,link:old[i].link}:{})})));
  if(!$('title').value||/^\d+월의 책$/.test($('title').value)) $('title').value=`${+m.split('-')[1]}월의 책`;
});
$('bulkGo').onclick=()=>{
  const lines=$('bulk').value.split('\n').map(l=>l.trim()).filter(Boolean);
  let rows=readRows(); if(!rows.length&&$('month').value) rows=S.saturdays($('month').value).slice(0,4);
  lines.forEach((l,i)=>{const [t,a='']=l.split('/').map(s=>s.trim()); if(!rows[i]) rows[i]={date:'',theme:'',link:''}; rows[i].title=t; rows[i].author=a;});
  setRows(rows); $('bulk').value='';
};

/* 포스터 */
function showPoster(b){
  poster=b;
  $('prev').hidden=!b; $('rmPoster').hidden=!b; $('dropTxt').hidden=!!b;
  if(b) $('prev').src=objURL(b);
}
async function takeFile(f){
  if(!f) return;
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)){ alert('JPG, PNG, WEBP 이미지만 올릴 수 있어요.'); return; }
  showPoster(await S.shrink(f));
}
$('file').onchange=e=>takeFile(e.target.files[0]);
const drop=$('drop');
['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault(); drop.classList.add('over');}));
['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault(); drop.classList.remove('over');}));
drop.addEventListener('drop',e=>takeFile(e.dataTransfer.files[0]));
$('rmPoster').onclick=()=>{showPoster(null); $('file').value='';};

/* 불러오기·저장 */
function fill(m){
  editing=m?m.month:null;
  $('month').value=m?m.month:''; $('title').value=m?.title||''; $('note').value=m?.note||'';
  setRows(m?.books?.length?m.books:(m?S.saturdays(m.month).slice(0,4):[]));
  showPoster(m?.poster||null); $('delBtn').hidden=!m; $('msg').textContent='';
  [...$('saved').querySelectorAll('button')].forEach(b=>b.setAttribute('aria-current',b.dataset.m===editing));
}
function newMonth(){
  const d=new Date(); d.setMonth(d.getMonth()+1); // 기본은 다음 달
  const m=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  fill(null); $('month').value=m; $('month').dispatchEvent(new Event('change'));
}
async function refresh(){
  urls.forEach(URL.revokeObjectURL); urls=[];
  const all=await S.months();
  $('saved').innerHTML=all.map(m=>`<button type="button" data-m="${m.month}" aria-current="${m.month===editing}">
    <div class="th">${m.poster?`<img src="${objURL(m.poster)}" alt="">`:'포스터 없음'}</div>
    <b>${monthLabel(m.month)}${m.sample?' · 예시':''}</b><span>${esc(m.title||'')} · ${(m.books||[]).length}권</span></button>`).join('')||'<p style="color:var(--muted)">아직 올린 달이 없어요.</p>';
  if(poster&&!$('prev').hidden) $('prev').src=objURL(poster);
  return all;
}
$('saved').addEventListener('click',async e=>{
  const b=e.target.closest('button[data-m]'); if(!b) return;
  fill(await S.get(b.dataset.m)); scrollTo({top:0,behavior:'smooth'});
});
$('newBtn').onclick=newMonth;
$('f').addEventListener('submit',async e=>{
  e.preventDefault();
  const month=$('month').value, books=readRows().filter(b=>b.title);
  if(!month){ $('msg').textContent=''; alert('월을 골라 주세요.'); $('month').focus(); return; }
  if(!books.length){ alert('책을 한 권 이상 적어 주세요.'); $('rows').querySelector('.t')?.focus(); return; }
  if(editing&&editing!==month&&await S.get(month)&&!confirm(`${monthLabel(month)}은 이미 있어요. 덮어쓸까요?`)) return;
  await S.save({month,title:$('title').value.trim(),note:$('note').value.trim(),poster,books});
  if(editing&&editing!==month) await S.remove(editing);
  editing=month; await refresh(); fill(await S.get(month));
  $('msg').textContent=`${monthLabel(month)} 저장했어요. 홈페이지 독서모임 섹션에 바로 보입니다.`;
});
$('delBtn').onclick=async()=>{
  if(!editing||!confirm(`${monthLabel(editing)}을 삭제할까요? 되돌릴 수 없어요.`)) return;
  await S.remove(editing); editing=null; await refresh(); newMonth();
};

refresh().then(newMonth);
})();

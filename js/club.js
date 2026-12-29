// 독서모임 섹션: 이달의 책(관리자가 admin.html에서 올림) + 누구나 쓰는 후기
(function(){
const $=id=>document.getElementById(id);
if(!$('bookclub')||!window.BookListStore||!window.ReviewStore) return;
const B=BookListStore, R=ReviewStore, {esc}=ReviewUI;
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=ymd(new Date()), thisMonth=today.slice(0,7);

/* ── 이달의 책 ── */
let months=[], mi=0, posterURL='';
function nextMeetingDate(books){ return (books||[]).filter(b=>!b.off).map(b=>b.date).filter(d=>d&&d>=today).sort()[0]||''; }
function renderMonth(){
  const m=months[mi];
  $('mPrev').disabled=mi>=months.length-1; $('mNext').disabled=mi<=0;
  if(posterURL){URL.revokeObjectURL(posterURL); posterURL='';}
  const poster=$('mPoster'), list=$('mBooks');
  if(!m){
    $('mLabel').textContent='이달의 책'; $('mTitle').textContent=''; $('mNote').textContent='';
    poster.innerHTML='<span>포스터 준비 중</span>';
    list.innerHTML='<li class="m-empty">이달의 책을 준비하고 있어요.</li>'; return;
  }
  const [y,mo]=m.month.split('-');
  $('mLabel').textContent=`${y}년 ${+mo}월의 책`;
  $('mTitle').textContent=(m.title||'')+(m.sample?' · 예시':'');
  $('mNote').textContent=m.note||'';
  if(m.posterSrc){
    poster.innerHTML=`<img src="${esc(m.posterSrc)}" alt="${esc(y+'년 '+(+mo)+'월 독서모임 포스터')}">`;
  } else if(m.poster){
    posterURL=URL.createObjectURL(m.poster);
    poster.innerHTML=`<img src="${posterURL}" alt="${esc(y+'년 '+(+mo)+'월 독서모임 포스터')}">`;
  } else poster.innerHTML='<span>포스터 준비 중</span>';
  const next=nextMeetingDate(m.books);
  list.innerHTML=(m.books||[]).length?m.books.map(b=>{
    const d=b.date?b.date.slice(5).replace('-','.'):'';
    return `<li class="${b.date&&b.date===next?'next':''}"><time datetime="${esc(b.date||'')}">${d}<small>${esc(b.theme||'')}</small></time>
      <div><b>${b.link?`<a href="${esc(b.link)}" target="_blank" rel="noopener">${esc(b.title)}</a>`:esc(b.title)}</b><span>${esc(b.author||'')}</span></div></li>`;
  }).join(''):'<li class="m-empty">책 목록을 준비하고 있어요.</li>';
}
// 관리자가 올린 달이 없으면(예시만 있으면) 지난 책 포스터 목록(js/archive-data.js)의 최신 포스터를 보여 줌
function fromArchive(){
  const A=window.CHAEGRO_ARCHIVE||[], BK=window.CHAEGRO_ARCHIVE_BOOKS||{};
  return A.map(d=>{
    const books=(BK[d.id]||[]).map(b=>({date:b.d,title:b.k==='off'?b.t+' (쉬는 주)':b.t,off:b.k==='off',author:b.a||'',theme:b.th||''}));
    const month=books.length?books[0].date.slice(0,7):`${d.year}-01`;
    return {month,title:'',posterSrc:d.imgs.length?`img/archive/${d.imgs[0]}.jpg`:'',books};
  });
}
// 이달의 책은 모든 방문자에게 똑같이 보이도록 지난 책 목록(js/archive-data.js·archive-books.js)에서만 가져옴.
// (관리자 페이지에서 올린 달은 그 브라우저에만 저장돼 다른 사람에게 보이지 않으므로 쓰지 않음)
// archive-data.js 가 이 파일 뒤에 실리므로, 모든 스크립트가 실린 뒤 그림
const showMonths=()=>{months=fromArchive(); mi=0; renderMonth();};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',showMonths):setTimeout(showMonths);
$('mPrev').onclick=()=>{if(mi<months.length-1){mi++; renderMonth();}};
$('mNext').onclick=()=>{if(mi>0){mi--; renderMonth();}};

/* ── 독서모임 후기 ── */
const list=$('crList'), more=$('crMore'); let shown=6, all=[];
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
function renderReviews(){
  $('crCount').textContent=all.length;
  list.innerHTML=all.slice(0,shown).map(r=>`<li><button type="button" data-id="${esc(r.id)}">
    <span class="cr-top"><span>${esc(r.theme)}</span>${r.rating?`<span class="st" aria-label="별점 ${r.rating}점">${stars(r.rating)}</span>`:''}</span>
    <h4>${esc(r.title)}${r.sample?'<span class="sample">예시</span>':''}</h4>
    ${r.book?`<span class="bk">『${esc(r.book)}』</span>`:''}
    <span class="ex">${esc(r.body.replace(/\s+/g,' ').slice(0,140))}</span>
    <span class="mt">${[r.author,r.date.replaceAll('-','.')].filter(Boolean).map(esc).join(' · ')}</span></button></li>`).join('')
    ||'<li class="m-empty">아직 후기가 없어요. 첫 후기를 남겨 주세요.</li>';
  more.hidden=all.length<=shown;
}
const load=()=>R.list({sort:'new'}).then(l=>{all=l; renderReviews();})
  .catch(()=>{list.innerHTML='<li class="m-empty">후기를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</li>';});
// 구글 시트에서 받을 때는 첫 화면이 다 뜬 뒤 불러옴(첫 화면 속도 유지)
if(R.remote){
  list.innerHTML='<li class="m-empty">후기를 불러오는 중…</li>';
  'requestIdleCallback' in window?requestIdleCallback(load,{timeout:3000}):setTimeout(load,2000);
} else load();
more.onclick=()=>{shown+=6; renderReviews();};

// 닫기 버튼
document.querySelectorAll('.dlg [data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));

// 쓰기
const dlg=$('crDlg'), form=$('crForm');
$('crTheme').innerHTML=R.THEMES.map(t=>`<option>${t}</option>`).join('')+'<option>자유</option>';
$('crWrite').onclick=()=>{
  form.reset(); $('crErr').textContent='';
  const d=new Date(); d.setDate(d.getDate()-((d.getDay()+1)%7)); // 가장 최근 토요일
  form.date.value=ymd(d);
  const wk=Math.ceil(d.getDate()/7); if(wk<=4) form.theme.value=R.THEMES[wk-1];
  dlg.showModal(); form.author.focus();
};
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=Object.fromEntries(new FormData(form));
  const miss=['author','password','date','book','title','body'].find(k=>!String(f[k]||'').trim());
  if(miss){ $('crErr').textContent='빈 칸을 모두 채워 주세요.'; form[miss].focus(); return; }
  if(f.password.length<4){ $('crErr').textContent='비밀번호는 4자 이상으로 정해 주세요.'; form.password.focus(); return; }
  $('crSubmit').disabled=true;
  try{ await R.create(f); dlg.close(); shown=Math.max(shown,6); await load(); list.querySelector('button')?.focus(); }
  catch(err){ $('crErr').textContent=(err&&err.message&&!/fetch|error|JSON/i.test(err.message))?err.message:'저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.'; }
  finally{ $('crSubmit').disabled=false; }
});

// 읽기·삭제
const view=$('crView'); let viewing=null;
list.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-id]'); if(!b) return;
  const r=await R.get(b.dataset.id,{countView:true}); if(!r) return;
  const info=[r.author,'모임일 '+r.date.replaceAll('-','.')].concat(r.views!=null&&!R.remote?['조회 '+r.views]:[]).filter(Boolean).map(esc).join(' · ');
  viewing=r;
  $('crViewBody').innerHTML=`<p class="cr-top" style="color:var(--brass)"><span>${esc(r.theme)}</span><span>${r.rating?stars(r.rating):''}</span></p>
    <h3 id="crViewTitle">${esc(r.title)}</h3>
    <p class="v-meta">${info}</p>
    ${r.book?`<p class="v-book">『${esc(r.book)}』</p>`:''}
    <div class="v-body">${esc(r.body)}</div>`;
  $('crDel').hidden=!r.pw;
  view.showModal();
});
$('crDel').onclick=async()=>{
  if(!viewing) return;
  const pw=prompt('후기를 쓸 때 정한 비밀번호를 입력해 주세요.'); if(pw===null) return;
  if(await R.remove(viewing.id,pw)){ view.close(); load(); } else alert('비밀번호가 맞지 않습니다.');
};
})();

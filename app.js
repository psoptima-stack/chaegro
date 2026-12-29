// 채그로 v2 · 장소 브랜딩 시안
(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG='img/';

/* ── 사진 자동 채우기: img 폴더에 정해진 이름의 파일이 있으면 그 자리에 넣음 ── */
function fillPhoto(el,name){
  el.classList.remove('has-photo'); el.style.backgroundImage='';
  const im=new Image();
  im.onload=()=>{ if(el.dataset.photo!==name) return; el.style.backgroundImage=`url("${IMG}${name}")`; el.classList.add('has-photo'); };
  im.src=IMG+name;
}
$$('[data-photo]').forEach(el=>fillPhoto(el,el.dataset.photo));

/* ── 첫 화면 영상: hero.mp4가 있으면 재생(움직임 줄이기 설정이면 재생 안 함) ── */
const media=$('.hero-media'), video=$('.hero-video'), vidBtn=$('#vidBtn');
if(video&&!reduce){
  video.addEventListener('canplay',()=>{
    media.classList.add('has-video'); vidBtn.hidden=false;
    video.play().catch(()=>{});
  },{once:true});
  video.load();
  vidBtn.onclick=()=>{
    if(video.paused){video.play(); vidBtn.textContent='❚❚'; vidBtn.setAttribute('aria-label','영상 정지');}
    else{video.pause(); vidBtn.textContent='▶'; vidBtn.setAttribute('aria-label','영상 재생');}
  };
  // 화면 밖에서는 멈춤
  new IntersectionObserver(es=>{
    if(!media.classList.contains('has-video')||vidBtn.textContent==='▶') return;
    es[0].isIntersecting?video.play().catch(()=>{}):video.pause();
  }).observe(media);
}

/* ── 머리: 첫 화면을 지나면 종이색 / 모바일 메뉴 ── */
const top=$('.top'), hero=$('.hero'), dock=$('#dock');
new IntersectionObserver(es=>{
  const past=!es[0].isIntersecting;
  top.classList.toggle('solid',past); dock&&dock.classList.toggle('on',past);
},{rootMargin:'-76px 0px 0px 0px'}).observe(hero);
const menu=$('.menu');
menu.onclick=()=>{
  const open=document.body.classList.toggle('menu-open');
  menu.setAttribute('aria-expanded',open); menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
};
$$('.nav a').forEach(a=>a.addEventListener('click',()=>{document.body.classList.remove('menu-open'); menu.setAttribute('aria-expanded',false);}));
// 하단 버튼: 위쪽 메뉴에 가리지 않도록 메뉴 높이만큼 띄워서 이동
$$('#dock a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const t=document.getElementById(a.getAttribute('href').slice(1)); if(!t) return;
  e.preventDefault();
  const go=b=>scrollTo({top:t.getBoundingClientRect().top+scrollY-top.offsetHeight-12,behavior:b});
  go(reduce?'auto':'smooth');
  setTimeout(()=>go('auto'),700); setTimeout(()=>go('auto'),1400);   // 이동 중에 사진이 늘어나 위치가 바뀌면 한 번 더 맞춤
  history.replaceState(null,'',a.getAttribute('href'));
}));

// 지금 보고 있는 섹션을 메뉴에 표시
const navLinks=$$('.nav a');
const secObs=new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting) navLinks.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id));
}),{rootMargin:'-45% 0px -50% 0px'});
['story','places','experience','voices','visit'].forEach(id=>{const el=document.getElementById(id); if(el) secObs.observe(el);});

/* ── 이야기: 스크롤에 따라 문장이 한 단어씩 밝아짐 ── */
const man=$('#manifesto');
if(man&&!reduce){
  man.innerHTML=man.textContent.trim().split(/\s+/).map(w=>`<span class="w">${w}</span>`).join(' ');
  const words=$$('#manifesto .w');
  const light=()=>{
    const r=man.getBoundingClientRect(), vh=innerHeight;
    const p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));
    const n=Math.round(p*words.length);
    words.forEach((w,i)=>w.classList.toggle('lit',i<n));
  };
  addEventListener('scroll',light,{passive:true}); light();
}

/* ── 공간 탐색: 층을 고르면 사진과 설명이 바뀜 ── */
const FLOORS=[
  {no:'9F',name:'서점 · 루프탑',photos:['floors/9f-1.jpg','floors/9f-2.jpg','floors/9f-3.jpg','floors/9f-4.jpg'],photo:'floors/9f-1.jpg',desc:'책으로 둘러싸인 서점과 한강 바람이 드는 루프탑. 토요일 아침에는 독서모임이 열립니다.',do:'책 고르기 · 루프탑에서 강 바라보기 · 토요아침 독서모임',cap:'최대 50명 · 평일 서점 150,000원~'},
  {no:'8F',name:'북카페 · 라운지 · 영감의 방',photos:['floors/8f-1.jpg','floors/8f-2.jpg','floors/8f-3.jpg','floors/8f-4.jpg'],photo:'floors/8f-1.jpg',desc:'창가에서 커피를 마시며 책을 읽는 층. 세미나부터 소규모 회의까지 쓰임이 넓습니다.',do:'커피와 책 · 창가 자리 · 소규모 회의',cap:'8–50명 · 평일 영감의 방 18,000원~'},
  {no:'7F',name:'플라자',photos:['floors/7f-1.jpg','floors/7f-2.jpg','floors/7f-3.jpg','floors/7f-4.jpg'],photo:'floors/7f-1.jpg',desc:'가장 넓은 층. 강연과 북토크, 네트워킹 행사를 위한 공간입니다.',do:'강연 · 북토크 · 네트워킹',cap:'70–80명 · 평일 180,000원~'},
  {no:'6F',name:'가든 · 가든방',photos:['floors/6f-1.jpg','floors/6f-2.jpg','floors/6f-3.jpg','floors/6f-4.jpg'],photo:'floors/6f-1.jpg',desc:'초록이 있는 가든과 아늑한 소모임 방. 도심 속에서 잠시 숨을 고르는 자리입니다.',do:'가든 산책 · 소모임',cap:'6–70명 · 평일 가든방 12,000원~'},
  {no:'3F',name:'영어도서관',photos:['floors/3f-1.jpg','floors/3f-2.jpg','floors/3f-3.jpg','floors/3f-4.jpg'],photo:'floors/3f-1.jpg',desc:'원서가 꽂힌 조용한 도서관형 공간. 집중이 필요한 모임에 어울립니다.',do:'원서 읽기 · 스터디 · 조용한 모임',cap:'30–50명 · 평일 110,000원~'}
];
const tabs=$$('.building [role=tab]'), photo=$('#floorPhoto'), thumbs=$('#floorThumbs');
// 층마다 사진 여러 장: 아래 작은 사진을 누르면 큰 사진이 바뀜 (사진 추가는 FLOORS의 photos 목록에)
function setPhoto(name){ photo.dataset.photo=name; photo.querySelector('.ph-label').textContent=name; fillPhoto(photo,name); }
function renderThumbs(f){
  if(!thumbs) return;
  const list=f.photos||[f.photo];
  thumbs.hidden=list.length<2;
  thumbs.innerHTML=list.map((p,i)=>`<button type="button" data-p="${p}" aria-label="${f.no} 사진 ${i+1}" aria-pressed="${i===0}"><img src="${IMG}${p.replace(/\.jpg$/,'-s.jpg')}" alt="" loading="lazy"></button>`).join('');
}
thumbs&&thumbs.addEventListener('click',e=>{
  const b=e.target.closest('button[data-p]'); if(!b||b.getAttribute('aria-pressed')==='true') return;
  thumbs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  photo.classList.add('fade');
  setTimeout(()=>{setPhoto(b.dataset.p); photo.classList.remove('fade');},reduce?0:180);
});
function showFloor(i){
  const f=FLOORS[i];
  tabs.forEach(t=>{const on=+t.dataset.floor===i; t.setAttribute('aria-selected',on); t.tabIndex=on?0:-1;});
  photo.classList.add('fade');
  setTimeout(()=>{
    setPhoto(f.photo); renderThumbs(f);
    $('#floorNo').textContent=f.no; $('#floorName').textContent=f.name; $('#floorDesc').textContent=f.desc;
    $('#floorDo').textContent=f.do; $('#floorCap').textContent=f.cap;
    photo.classList.remove('fade');
  },reduce?0:220);
}
tabs.forEach((t,k)=>{
  t.addEventListener('click',()=>showFloor(+t.dataset.floor));
  t.addEventListener('keydown',e=>{ // 위아래·좌우 화살표로 층 이동
    const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key]; if(!d) return;
    e.preventDefault(); const n=tabs[(k+d+tabs.length)%tabs.length]; n.focus(); n.click();
  });
});
FLOORS.forEach(f=>{const im=new Image(); im.src=IMG+f.photo;}); // 미리 불러오기
renderThumbs(FLOORS[0]);

/* ── 다음 독서모임: 매월 1~4번째 토요일 08:00 (5번째 토요일은 건너뜀) ── */
(function(){
  const el=$('#nextMeet'); if(!el) return;
  const now=new Date(), today=new Date(now.getFullYear(),now.getMonth(),now.getDate()), d=new Date(today);
  let add=(6-d.getDay()+7)%7;
  if(add===0&&now.getHours()*60+now.getMinutes()>=9*60+30) add=7;
  d.setDate(d.getDate()+add);
  let wk=Math.ceil(d.getDate()/7);
  while(wk>4){d.setDate(d.getDate()+7); wk=Math.ceil(d.getDate()/7);}
  const T=['마음공부·철학','문학','재테크','인문과학·역사'];
  const days=Math.round((d-today)/864e5);
  const when=days===0?'오늘':days===1?'내일':`${days}일 뒤`;
  el.textContent=`${d.getMonth()+1}월 ${d.getDate()}일(토) · ${T[wk-1]} · ${when}`;
})();

/* ── 블로그·인스타 후기 아이콘 벽 ── */
(function(){
  const wall=$('#wall'); if(!wall) return;
  // 네이버 블로그(초록 바탕 b)·인스타그램(그라데이션 카메라) 아이콘
  const ICON={
    blog:'<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17.2" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="15" fill="#fff">b</text></svg>',
    insta:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff" stroke-width="1.9"><rect x="4.5" y="4.5" width="15" height="15" rx="4.4"/><circle cx="12" cy="12" r="3.5"/><circle cx="16.4" cy="7.6" r=".9" fill="#fff" stroke="none"/></svg>'
  };
  window.CG_ICON=ICON;
  $$('[data-ico]').forEach(el=>{el.innerHTML=ICON[el.dataset.ico]||'';});
  const NAME={blog:'블로그',insta:'인스타그램'};
  const typeOf=u=>/instagram\.com/i.test(u)?'insta':'blog';

  // voices.js 읽기: 한 줄에 "주소 | 제목 | 작성자 | 날짜"
  let items=String(window.CHAEGRO_VOICES||'').split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'))
    .map(l=>{const [url,title='',author='',date='',cat='',img='']=l.split('|').map(s=>s.trim()); return {url,title,author,date,cat,img,type:typeOf(url)};})
    .filter(v=>/^https?:\/\//.test(v.url));
  // 블로그와 인스타를 비율대로 고르게 섞기(각자 적힌 순서는 유지)
  (function(){
    const b=items.filter(v=>v.type==='blog'), g=items.filter(v=>v.type==='insta');
    if(!b.length||!g.length) return;
    const mixed=[]; let i=0,j=0;
    while(i<b.length||j<g.length){
      if(j>=g.length||(i<b.length&&i/b.length<=j/g.length)) mixed.push(b[i++]); else mixed.push(g[j++]);
    }
    items=mixed;
  })();
  const sample=!items.length;
  if(sample){ // 화면 확인용 예시: 공식 블로그·인스타로 연결
    items=Array.from({length:120},(_,i)=>{
      const insta=(i*7+3)%5<2;
      return {sample:true,type:insta?'insta':'blog',title:`예시 후기 ${i+1}`,author:insta?'@check_grow':'채그로 블로그',
        url:insta?'https://www.instagram.com/check_grow/':'https://blog.naver.com/checkngrow'};
    });
    $('#wallSample').hidden=false;
  }

  const SEEN_KEY='chaegro.v2.seen';
  let seen={}; try{seen=JSON.parse(localStorage.getItem(SEEN_KEY))||{};}catch(e){}
  const label=v=>`${NAME[v.type]} 후기${v.title?': '+v.title:''}${v.author?' · '+v.author:''} (새 창)`;

  // 블로그 글은 대표 이미지를 아이콘으로(네이버 이미지는 주소를 보내지 않아야 보임), 실패하면 기본 아이콘
  const THUMB='https://blogthumb.pstatic.net/';
  const hasPic=v=>v.img&&(v.type==='blog'?/^[\w%./\-]+$/.test(v.img):/^img\/voices\/[\w.\-]+$/.test(v.img));
  const thumb=v=>hasPic(v)
    ?`<img src="${v.type==='blog'?THUMB+v.img+'?type=s2':v.img}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('a').classList.remove('pic');this.remove()"><span class="badge">${ICON[v.type]}</span>`
    :ICON[v.type];
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const SRC={blog:'네이버 블로그',insta:'인스타그램'};
  const fmtDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.replace(/-/g,'.'):d;
  // 목록 보기용 글자: 제목, 작성자 · 날짜, 출처
  const meta=v=>`<span class="meta"><b>${esc(v.title||(v.type==='insta'?'인스타그램 게시물':'블로그 후기'))}</b>
    <small><i class="src">${SRC[v.type]}</i>${v.cat==='독서모임'?'<i class="tag">독서모임</i>':''}${[v.author,fmtDate(v.date)].filter(Boolean).map(t=>`<i>${esc(t)}</i>`).join('')}</small></span><span class="go" aria-hidden="true">↗</span>`;
  wall.innerHTML=items.map((v,i)=>`<li class="${v.type}" data-i="${i}" style="transition-delay:${Math.min(i*8,900)}ms">
    <a href="${v.url.replace(/"/g,'&quot;')}" target="_blank" rel="noopener" data-i="${i}" class="${!v.sample&&seen[v.url]?'seen':''}${hasPic(v)?' pic':''}"
       aria-label="${label(v).replace(/"/g,'&quot;')}"><span class="tile">${thumb(v)}</span>${meta(v)}</a></li>`).join('');
  // 독서모임 후기도 블로그·인스타에 함께 들어감(따로 거르지 않음)
  const match=(v,t)=>t==='all'||v.type===t;
  const count=t=>items.filter(v=>match(v,t)).length;
  $('#wallCount').textContent=count('all');
  // 위쪽 큰 숫자 = 블로그·인스타 후기 + 독서모임 글 후기
  window.CG_WALL_TOTAL=sample?null:count('all');
  if($('#voiceTotal')&&!sample) $('#voiceTotal').textContent=(count('all')+(+($('#clubVoiceBtn')||{dataset:{}}).dataset.count||0)).toLocaleString('ko-KR');

  // 한 페이지에 6줄씩: 화면 너비에 따라 한 줄 칸 수가 바뀌므로 그때그때 계산
  // 목록 보기: 한 페이지에 8줄(컴퓨터는 2칸이라 16개)
  let view='list';
  const rows=()=>view==='list'?8:6;
  let curType='all', page=1;
  const pager=document.createElement('nav'); pager.className='wall-pager'; pager.setAttribute('aria-label','후기 페이지');
  wall.after(pager);
  const cols=()=>Math.max(1,getComputedStyle(wall).gridTemplateColumns.split(' ').filter(Boolean).length);
  function applyView(){
    const per=cols()*rows();
    const ok=[...wall.children].filter(li=>match(items[li.dataset.i],curType));
    const pages=Math.max(1,Math.ceil(ok.length/per)); page=Math.min(page,pages);
    const from=(page-1)*per, to=from+per;
    [...wall.children].forEach(li=>li.classList.add('hide'));
    ok.slice(from,to).forEach(li=>li.classList.remove('hide'));
    // 페이지 번호: 1 … 4 5 6 … 12 처럼 줄여서
    const nums=[]; for(let i=1;i<=pages;i++) if(i===1||i===pages||Math.abs(i-page)<=2) nums.push(i); else if(nums[nums.length-1]!=='…') nums.push('…');
    pager.hidden=pages<2;
    pager.innerHTML=`<button type="button" data-p="${page-1}" ${page===1?'disabled':''} aria-label="이전 페이지">‹</button>`
      +nums.map(n=>n==='…'?'<span>…</span>':`<button type="button" data-p="${n}" ${n===page?'aria-current="page"':''}>${n}</button>`).join('')
      +`<button type="button" data-p="${page+1}" ${page===pages?'disabled':''} aria-label="다음 페이지">›</button>`;
  }
  pager.addEventListener('click',e=>{
    const b=e.target.closest('button[data-p]'); if(!b||b.disabled) return;
    page=+b.dataset.p; applyView();
    const top=wall.getBoundingClientRect().top; if(top<0||top>innerHeight*.6) wall.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
  });
  let rz; addEventListener('resize',()=>{clearTimeout(rz); rz=setTimeout(applyView,150);});
  applyView();

  // 등장 효과
  if(reduce) wall.classList.add('in');
  else new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){wall.classList.add('in'); o.disconnect();}},{threshold:.1}).observe(wall);

  // 보기 방식: 목록 / 사진
  $$('.wall-view button').forEach(b=>b.addEventListener('click',()=>{
    view=b.dataset.view;
    $$('.wall-view button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    wall.classList.toggle('list',view==='list'); hideTip();
    page=1; applyView();
  }));

  // 필터
  $$('.wall-filter button').forEach(b=>b.addEventListener('click',()=>{
    const t=b.dataset.type;
    $$('.wall-filter button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    curType=t; page=1; applyView();
    $('#wallCount').textContent=count(t);
  }));

  // 말풍선: 마우스를 올리거나 키보드로 고르면 제목·작성자 표시
  const tip=$('#wallTip'), box=$('.wall-wrap');
  function showTip(a){
    if(view==='list') return;
    const v=items[a.dataset.i], r=a.getBoundingClientRect(), b=box.getBoundingClientRect();
    tip.innerHTML=`<em>${NAME[v.type].toUpperCase()}${v.cat?' · '+v.cat:''}${v.sample?' · 예시':''}</em><br>${esc(v.title||'방문 후기')}<small>${esc([v.author,v.date].filter(Boolean).join(' · ')||'눌러서 새 창으로 보기')}</small>`;
    tip.classList.add('on');
    const w=tip.offsetWidth;
    let x=r.left-b.left+r.width/2-w/2; x=Math.max(0,Math.min(x,b.width-w));
    tip.style.left=x+'px'; tip.style.top=(r.top-b.top-tip.offsetHeight-10)+'px';
  }
  function hideTip(){tip.classList.remove('on');}
  wall.addEventListener('mouseover',e=>{const a=e.target.closest('a'); if(a) showTip(a);});
  wall.addEventListener('mouseleave',hideTip);
  wall.addEventListener('focusin',e=>{const a=e.target.closest('a'); if(a) showTip(a);});
  wall.addEventListener('focusout',hideTip);

  // 클릭: 컴퓨터에서는 오른쪽에 작은 팝업 창(같은 창을 계속 재사용), 휴대폰에서는 새 탭
  wall.addEventListener('click',e=>{
    const a=e.target.closest('a'); if(!a) return;
    const v=items[a.dataset.i];
    if(!v.sample){seen[v.url]=1; try{localStorage.setItem(SEEN_KEY,JSON.stringify(seen));}catch(_){} a.classList.add('seen');}
    if(matchMedia('(max-width:900px), (pointer:coarse)').matches||e.metaKey||e.ctrlKey||e.shiftKey) return; // 기본 동작 = 새 탭
    const W=Math.min(540,screen.availWidth-40), H=Math.min(900,screen.availHeight-80);
    const L=(window.screenX||0)+Math.max(0,(window.outerWidth||W)-W-32), T=(window.screenY||0)+64;
    const pop=window.open('','chaegroVoice',`popup=yes,width=${W},height=${H},left=${L},top=${T}`);
    if(!pop) return; // 팝업이 막혀 있으면 기본 동작(새 탭)으로
    e.preventDefault();
    try{pop.opener=null;}catch(_){}
    pop.location.href=v.url; pop.focus();
  });
})();

/* ── 스크롤 등장 ── */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in'); io.unobserve(e.target);}}),{threshold:.12});
$$('.rv').forEach(el=>io.observe(el));
})();

/* 독서모임 후기 데이터 모듈
 * 지금은 브라우저 localStorage에 저장하는 시연용입니다.
 * 실제 운영 시에는 ReviewStore의 메서드만 서버 API(fetch) 호출로 바꾸면
 * 화면 코드는 그대로 쓸 수 있습니다.
 */
(function(){
const KEY='chaegro.v2.reviews';
const THEMES=['마음공부·철학','문학','재테크','인문과학·역사'];

// 화면 확인용 예시 데이터 (실제 후기 아님)
const SEED=[
  {theme:'문학',book:'예시 도서 A',title:'토요일 아침 8시가 기다려지는 이유',author:'예시회원1',rating:5,date:'2026-06-13',
   body:'[예시 후기] 처음엔 이른 시간이 부담이었는데, 막상 와 보니 같은 책을 읽은 사람들과 나누는 한 시간 반이 한 주의 가장 좋은 시간이 되었습니다.\n\n발제문 덕분에 혼자 읽을 때 놓친 장면을 다시 보게 됐어요.'},
  {theme:'마음공부·철학',book:'예시 도서 B',title:'나를 돌아보게 된 첫 모임',author:'예시회원2',rating:5,date:'2026-06-06',
   body:'[예시 후기] 마음공부·철학 주간은 이야기가 깊어져서 좋았습니다. 각자 밑줄 친 문장을 소개하는 시간이 특히 기억에 남아요.'},
  {theme:'재테크',book:'예시 도서 C',title:'돈 이야기를 편하게 할 수 있는 자리',author:'예시회원3',rating:4,date:'2026-05-23',
   body:'[예시 후기] 재테크 책은 혼자 읽으면 실천이 잘 안 되는데, 모임에서 서로의 계획을 듣고 나니 동기가 생깁니다.'},
  {theme:'인문과학·역사',book:'예시 도서 D',title:'질문이 많아지는 책',author:'예시회원4',rating:4,date:'2026-05-30',
   body:'[예시 후기] 쉽지 않은 책이었지만 자유 토론 60분 동안 생각이 정리됐습니다. 루프탑에서 마시는 커피도 좋았어요.'},
  {theme:'문학',book:'예시 도서 E',title:'시즌 3 첫 달 후기',author:'예시회원5',rating:5,date:'2026-05-09',
   body:'[예시 후기] 한 달 네 번, 테마가 바뀌니 지루할 틈이 없습니다. 다음 시즌도 이어서 신청하려고요.'},
];

function hash(str){ // 시연용 간단 해시 (실서비스는 서버에서 bcrypt 등 사용)
  let h=5381; for(const c of str) h=((h<<5)+h+c.codePointAt(0))>>>0; return h.toString(36);
}
function load(){
  try{ const raw=localStorage.getItem(KEY); if(raw) return JSON.parse(raw); }catch(e){}
  const seeded=SEED.map((r,i)=>({...r,id:'s'+(i+1),views:Math.floor(20+Math.random()*80),pw:null,sample:true}));
  save(seeded); return seeded;
}
function save(list){ try{ localStorage.setItem(KEY,JSON.stringify(list)); }catch(e){} }

const ReviewStore={
  THEMES,
  async list({theme='',q='',sort='new'}={}){
    let l=load();
    if(theme) l=l.filter(r=>r.theme===theme);
    if(q){ const k=q.toLowerCase(); l=l.filter(r=>[r.title,r.book,r.body,r.author].join(' ').toLowerCase().includes(k)); }
    l.sort(sort==='rating'?(a,b)=>b.rating-a.rating||b.date.localeCompare(a.date)
         :sort==='views'?(a,b)=>b.views-a.views
         :(a,b)=>b.date.localeCompare(a.date)||String(b.id).localeCompare(String(a.id)));
    return l;
  },
  async get(id,{countView=false}={}){
    const l=load(); const r=l.find(x=>x.id===id); if(!r) return null;
    if(countView){ r.views=(r.views||0)+1; save(l); }
    return r;
  },
  async create(data){
    const l=load();
    const r={id:Date.now().toString(36),theme:data.theme,book:data.book.trim(),title:data.title.trim(),
      author:data.author.trim(),rating:+data.rating,date:data.date,body:data.body.trim(),views:0,pw:hash(data.password)};
    l.push(r); save(l); return r;
  },
  async remove(id,password){
    const l=load(); const i=l.findIndex(x=>x.id===id); if(i<0) return false;
    if(l[i].pw && l[i].pw!==hash(password)) return false;
    if(!l[i].pw) return false; // 예시 글은 삭제 불가
    l.splice(i,1); save(l); return true;
  },
  async stats(){
    const l=load(); const avg=l.length?l.reduce((s,r)=>s+r.rating,0)/l.length:0;
    return {count:l.length,avg};
  }
};

// 공통 렌더 도우미
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stars=n=>'<span class="stars" aria-label="별점 '+n+'점">'+'★'.repeat(n)+'<i>'+'★'.repeat(5-n)+'</i></span>';
const fmtDate=d=>d.replaceAll('-','.');
function cardHTML(r,href){
  return `<article class="rcard">
    <a href="${href}" class="rcard-link">
      <div class="rcard-top"><span class="tag">${esc(r.theme)}</span>${stars(r.rating)}</div>
      <h3>${esc(r.title)}</h3>
      <p class="rbook">『${esc(r.book)}』</p>
      <p class="rexcerpt">${esc(r.body.replace(/\s+/g,' ').slice(0,90))}${r.body.length>90?'…':''}</p>
      <div class="rmeta"><span>${esc(r.author)}</span><time datetime="${r.date}">${fmtDate(r.date)}</time></div>
    </a></article>`;
}

/* ── 구글 시트 저장소(js/config.js 에 주소가 있으면 이쪽을 씀) ── */
const API=window.CHAEGRO_API||'';
let cached=null;
const fromApi=r=>({id:r.id,theme:r.th||'',book:r.b||'',title:r.t||'',author:r.n||'',rating:+r.r||0,date:r.d||'',body:r.x||'',pw:r.own?1:null});
async function call(body){
  // text/plain 으로 보내야 브라우저가 사전 확인 없이 바로 보냄
  const res=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)});
  const j=await res.json(); if(!j.ok) throw new Error(j.error||'error'); return j;
}
const RemoteStore={
  THEMES, remote:true,
  raw(){ // 사이트 전체가 같이 쓰는 원본 목록(한 번만 받음)
    if(!cached) cached=fetch(API+(API.includes('?')?'&':'?')+'action=list').then(r=>r.json()).then(j=>{if(!j.ok) throw 0; return j.items;}).catch(e=>{cached=null; throw e;});
    return cached;
  },
  async list({theme='',q=''}={}){
    let l=(await this.raw()).map(fromApi);
    if(theme) l=l.filter(r=>r.theme===theme);
    if(q){ const k=q.toLowerCase(); l=l.filter(r=>[r.title,r.book,r.body,r.author].join(' ').toLowerCase().includes(k)); }
    return l;
  },
  async get(id){ return (await this.list()).find(r=>r.id===id)||null; },
  async create(data){
    const j=await call({action:'create',name:data.author,password:data.password,date:data.date,theme:data.theme,book:data.book,
      title:data.title,body:data.body,rating:data.rating,website:data.website||''});
    if(j.item){ const items=await this.raw().catch(()=>[]); items.unshift(j.item); cached=Promise.resolve(items); }
    return j.item?fromApi(j.item):null;
  },
  async remove(id,password){
    try{ await call({action:'delete',id,password}); }catch(e){ return false; }
    const items=await this.raw().catch(()=>[]); cached=Promise.resolve(items.filter(r=>r.id!==id));
    return true;
  },
  async stats(){ const l=await this.list(); const rs=l.filter(r=>r.rating); return {count:l.length,avg:rs.length?rs.reduce((s,r)=>s+r.rating,0)/rs.length:0}; }
};

window.ReviewStore=API?RemoteStore:ReviewStore;
window.ReviewUI={esc,stars,fmtDate,cardHTML};
})();

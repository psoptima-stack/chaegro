/* 월별 독서리스트 데이터 모듈
 * 지금은 브라우저 IndexedDB에 저장하는 시연용입니다(포스터 이미지도 함께 저장).
 * 실제 운영 시에는 BookListStore의 메서드만 서버 API 호출로 바꾸면 됩니다.
 * 한 달 데이터: { month:'2026-12', title, note, poster:Blob|null, books:[{date,theme,title,author,link}], updated }
 */
(function(){
const DB='chaegro-v2', STORE='booklists', THEMES=['마음공부·철학','문학','재테크','인문과학·역사'];

function open(){
  return new Promise((res,rej)=>{
    const r=indexedDB.open(DB,1);
    r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'month'});
    r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
  });
}
async function tx(mode,fn){
  const db=await open();
  return new Promise((res,rej)=>{
    const t=db.transaction(STORE,mode), s=t.objectStore(STORE); let out;
    Promise.resolve(fn(s)).then(v=>out=v);
    t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error);
  });
}
const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});

// 그 달의 토요일 목록 + 주차별 기본 테마
function saturdays(month){
  const [y,m]=month.split('-').map(Number), out=[];
  for(let d=new Date(y,m-1,1);d.getMonth()===m-1;d.setDate(d.getDate()+1))
    if(d.getDay()===6) out.push(`${y}-${String(m).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
  return out.map((date,i)=>({date,theme:THEMES[i]||'',title:'',author:'',link:''}));
}

// 업로드한 포스터를 적당한 크기의 JPEG로 줄임 (긴 변 1800px)
async function shrink(file,max=1800){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bmp=await createImageBitmap(file);
  const k=Math.min(1,max/Math.max(bmp.width,bmp.height));
  if(k===1&&file.size<1.5e6) return file;
  const c=document.createElement('canvas'); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k);
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.88));
}

// 화면 확인용 예시 (실제 리스트 아님)
function samplePoster(){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3a2f"/><stop offset="1" stop-color="#c9b892"/></linearGradient></defs><rect width="900" height="1200" fill="url(#g)"/><text x="70" y="170" font-family="serif" font-size="56" fill="#fff" opacity=".9">채그로 클래스</text><text x="70" y="330" font-family="serif" font-size="120" fill="#fff">12월의 책</text><text x="70" y="1120" font-family="sans-serif" font-size="30" fill="#fff" opacity=".7">예시 포스터 · 실제 포스터를 올려 주세요</text></svg>`;
  return new Blob([svg],{type:'image/svg+xml'});
}
async function seedIfEmpty(){
  const n=await tx('readonly',s=>req(s.count()));
  if(n) return;
  const books=saturdays('2026-12').map((b,i)=>({...b,title:`예시 도서 ${'ABCDE'[i]}`,author:'예시 저자'}));
  await BookListStore.save({month:'2026-12',title:'12월의 책',note:'[예시] 한 해를 돌아보는 책들로 골랐습니다.',poster:samplePoster(),books,sample:true});
}

const BookListStore={
  THEMES, saturdays, shrink,
  async months(){ await seedIfEmpty(); const all=await tx('readonly',s=>req(s.getAll())); return all.sort((a,b)=>b.month.localeCompare(a.month)); },
  async get(month){ return tx('readonly',s=>req(s.get(month))); },
  async save(data){ const v={...data,books:data.books.filter(b=>b.title.trim()),updated:new Date().toISOString()}; await tx('readwrite',s=>req(s.put(v))); return v; },
  async remove(month){ return tx('readwrite',s=>req(s.delete(month))); }
};
window.BookListStore=BookListStore;
})();

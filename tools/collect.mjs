// 방문 후기 수집기: 네이버 블로그 새 글 + 붙여 넣은 인스타 링크를 voices.js에 추가
// 실행: 후기_수집하기.bat 더블클릭 (또는 node tools/collect.mjs)
// 매주 1회 실행을 권장합니다. 이미 있는 글, 제외목록.txt에 적은 글은 다시 넣지 않습니다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VOICES = path.join(ROOT, 'voices.js');
const IG_FILE = path.join(ROOT, 'tools', '인스타_링크.txt');
const EXCLUDE_FILE = path.join(ROOT, 'tools', '제외목록.txt');
const KEYWORDS = ['채그로', '#채그로'];
const SKIP_BLOGS = ['checkngrow'];            // 채그로 공식 블로그
const MAX_PAGES = 15;                          // 검색어마다 최대 15쪽(105개)까지
const CLUB = /독서모임|북클럽|채그로\s?클래스|발제|토요아침|토요일 아침/;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const clean = t => String(t || '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, ' ')
  .replace(/[|`\\]/g, '/').replace(/\$\{/g, '$ {').replace(/\s+/g, ' ').trim();
const read = f => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const urlsIn = t => new Set((t.match(/https?:\/\/[^\s|]+/g) || []).map(normUrl));
function normUrl(u) {
  let m = u.match(/blog\.naver\.com\/([A-Za-z0-9_\-]+)\/(\d+)/);
  if (m) return `https://blog.naver.com/${m[1]}/${m[2]}`;
  m = u.match(/instagram\.com\/(?:[^/]+\/)?(p|reel)\/([A-Za-z0-9_\-]+)/);
  if (m) return `https://www.instagram.com/${m[1]}/${m[2]}/`;
  return u.trim();
}

// 네이버 검색: 공식 검색 API 키가 있으면 API로, 없으면 블로그 검색 화면의 데이터로
const API_ID = process.env.NAVER_CLIENT_ID, API_SECRET = process.env.NAVER_CLIENT_SECRET;
async function searchNaver(keyword, page) {
  if (API_ID && API_SECRET) {
    const q = new URLSearchParams({ query: keyword, display: 20, start: (page - 1) * 20 + 1, sort: 'date' });
    const res = await fetch('https://openapi.naver.com/v1/search/blog.json?' + q, {
      headers: { 'X-Naver-Client-Id': API_ID, 'X-Naver-Client-Secret': API_SECRET },
    });
    if (!res.ok) throw new Error('네이버 API 응답 ' + res.status + ' ' + (await res.text()).slice(0, 120));
    return ((await res.json()).items || []).map(it => {
      const m = String(it.link).match(/blog\.naver\.com\/([A-Za-z0-9_\-]+)\/(\d+)/) || [];
      const d = String(it.postdate || '');
      return { id: m[1], logNo: m[2], title: it.title, desc: it.description, author: it.bloggername,
        date: d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : '' };
    }).filter(x => x.id && x.logNo);   // 네이버 블로그 글만
  }
  const q = new URLSearchParams({ countPerPage: 7, currentPage: page, endDate: '', keyword, orderBy: 'recentdate', startDate: '', type: 'post' });
  const res = await fetch('https://section.blog.naver.com/ajax/SearchList.naver?' + q, {
    headers: { 'User-Agent': UA, Referer: 'https://section.blog.naver.com/Search/Post.naver' },
  });
  if (!res.ok) throw new Error('네이버 응답 ' + res.status);
  const txt = (await res.text()).replace(/^\)\]\}',?\s*/, '');
  return (JSON.parse(txt).result?.searchList || []).map(it => ({
    id: it.domainIdOrBlogId, logNo: it.logNo, title: it.title, desc: it.contents, author: it.nickName,
    date: it.addDate ? new Date(it.addDate).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) : '' }));
}

// 본문에 채그로가 제대로 나오는지 확인(맛집 목록 글처럼 한 줄 언급은 거름)
async function mentions(blogId, logNo, title) {
  try {
    const res = await fetch(`https://m.blog.naver.com/${blogId}/${logNo}`, { headers: { 'User-Agent': UA } });
    const html = await res.text();
    const n = (html.match(/채그로|check\s?&?\s?grow|checkngrow/gi) || []).length;
    const og = (html.match(/<meta property="og:image" content="https:\/\/blogthumb\.pstatic\.net\/([^"?]+)/) || [])[1] || '';
    return { ok: /채그로/.test(title) ? n >= 1 : n >= 3, img: og }; // img: 대표 이미지(아이콘용)
  } catch { return { ok: true, img: '' }; } // 확인 실패 시 넣고, 필요하면 사람이 지움
}

async function main() {
  let voices = read(VOICES);
  if (!voices.includes('window.CHAEGRO_VOICES')) throw new Error('voices.js를 찾을 수 없습니다: ' + VOICES);
  const known = new Set([...urlsIn(voices), ...urlsIn(read(EXCLUDE_FILE))]);

  // 1) 네이버 블로그
  const blog = []; let ok = 0, fail = 0;
  console.log(API_ID && API_SECRET ? '네이버 검색 API 사용' : '네이버 블로그 검색 화면 사용(API 키 없음)');
  for (const kw of KEYWORDS) {
    for (let p = 1; p <= MAX_PAGES; p++) {
      let list;
      try { list = await searchNaver(kw, p); ok++; } catch (e) { fail++; console.log(`  ! ${kw} ${p}쪽 실패: ${e.message}`); break; }
      if (!list.length) break;
      let fresh = 0;
      for (const it of list) {
        const id = it.id, url = `https://blog.naver.com/${id}/${it.logNo}`;
        if (known.has(url) || SKIP_BLOGS.includes(String(id).toLowerCase())) continue;
        known.add(url); fresh++;
        const title = clean(it.title), desc = clean(it.desc);
        const chk = await mentions(id, it.logNo, title + desc);
        if (!chk.ok) { console.log('  - 거름(언급 적음): ' + title); continue; }
        const cat = CLUB.test(title + ' ' + desc) ? '독서모임' : '방문';
        blog.push({ date: it.date, line: `${url} | ${title.slice(0, 80)} | ${clean(it.author).slice(0, 30)} | ${it.date} | ${cat} | ${chk.img}` });
        await sleep(300);
      }
      if (!fresh) break;          // 이 쪽이 전부 이미 있는 글이면 더 볼 필요 없음
      await sleep(600);
    }
  }
  if (!ok && fail) throw new Error('네이버 검색에 접속하지 못했습니다(차단 또는 구조 변경).');
  blog.sort((a, b) => b.date.localeCompare(a.date));

  // 2) 인스타그램: 인스타_링크.txt에 붙여 넣은 주소
  const ig = [];
  for (const raw of read(IG_FILE).split(/\r?\n/)) {
    const t = raw.trim(); if (!t || t.startsWith('#')) continue;
    const [u, ...rest] = t.split('|');
    if (!/instagram\.com\/(?:[^/]+\/)?(p|reel)\//.test(u)) continue;
    const url = normUrl(u);
    if (known.has(url)) continue;
    known.add(url);
    const title = clean(rest[0] || ''), cat = CLUB.test(t) ? '독서모임' : '방문';
    ig.push(`${url} | ${title} |  | ${today} | ${cat}`);
  }

  if (!blog.length && !ig.length) { console.log('\n새로 올라온 후기가 없습니다.'); return; }

  // 3) voices.js 맨 위(목록 시작 바로 다음)에 새 묶음 추가: 새 글이 아이콘 벽 앞쪽에 옴
  const block = [`# ${today} 수집: 블로그 ${blog.length}개, 인스타 ${ig.length}개`, ...blog.map(b => b.line), ...ig, ''].join('\n');
  const start = voices.indexOf('`', voices.indexOf('window.CHAEGRO_VOICES')) + 1;
  voices = voices.slice(0, start) + '\n' + block + voices.slice(start).replace(/^\n/, '');
  fs.copyFileSync(VOICES, VOICES + '.bak');        // 바로 전 상태 백업
  fs.writeFileSync(VOICES, voices, 'utf8');

  // 합친 인스타 링크는 비워 두기(안내 문구는 유지)
  if (ig.length) fs.writeFileSync(IG_FILE, IG_HELP, 'utf8');

  console.log(`\n추가 완료: 블로그 ${blog.length}개, 인스타 ${ig.length}개`);
  blog.slice(0, 20).forEach(b => console.log('  + ' + b.line.split(' | ').slice(1, 3).join(' / ')));
}

const IG_HELP = `# 인스타그램 앱에서 #채그로 를 검색해 방문 후기 게시물 주소를 한 줄에 하나씩 붙여 넣으세요.
# (게시물 ··· → 링크 복사). 원하면 주소 뒤에 | 로 짧은 제목을 적을 수 있습니다.
# 후기_수집하기.bat 를 실행하면 홈페이지에 추가되고 이 파일은 다시 비워집니다.
`;
if (!fs.existsSync(IG_FILE)) fs.writeFileSync(IG_FILE, IG_HELP, 'utf8');
if (!fs.existsSync(EXCLUDE_FILE)) fs.writeFileSync(EXCLUDE_FILE, '# 홈페이지에 넣지 않을 글 주소를 한 줄에 하나씩 적으세요. 수집할 때 건너뜁니다.\n', 'utf8');

main().catch(e => { console.error('\n오류: ' + e.message); process.exitCode = 1; });

/**
 * 채그로 독서모임 후기 저장소 (구글 시트 + 앱스 스크립트)
 *
 * 처음 한 번:
 *   1) 구글 시트를 새로 만들고  확장 프로그램 → Apps Script  를 엽니다.
 *   2) 이 파일 내용을 전부 붙여 넣고 저장합니다.
 *   3) 위쪽 함수 목록에서  setup  을 고르고 ▶실행 → 권한 허용.
 *      (시트 머리줄을 만들고, 기존 후기 1,071개를 v2 사이트에서 가져와 채웁니다)
 *   4) 배포 → 새 배포 → 유형: 웹 앱 / 실행: 나 / 액세스: 모든 사용자 → 배포
 *      나오는 "웹 앱 URL"(…/exec)을 Claude에게 알려 주세요.
 *
 * 관리:
 *   - 후기를 숨기려면 '공개' 칸을 N 으로 바꾸고, 완전히 지우려면 그 줄을 삭제하세요.
 *   - 글자를 고치면 사이트에도 그대로 반영됩니다(최대 1분 뒤).
 *   - '비밀번호' 칸은 암호화된 값이라 읽을 수 없습니다. 지우거나 바꾸지 마세요.
 */

const SHEET = '후기';
const HEAD = ['id', '모임일', '테마', '책', '제목', '이름', '본문', '별점', '공개', '작성시각', '비밀번호', '출처'];
const SOURCE_URL = 'https://psoptima-stack.github.io/chaegro/js/club-voices.js';
const MAX = { name: 30, book: 80, title: 100, body: 5000, theme: 20 };

/* ── 처음 한 번 실행 ── */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold').setBackground('#ebe5d9');
    sh.setColumnWidth(7, 420);
  }
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SALT')) props.setProperty('SALT', Utilities.getUuid());

  // 기존 후기 가져오기 (이미 있으면 건너뜀)
  if (sh.getLastRow() > 1) { Logger.log('이미 후기가 있어서 가져오기를 건너뜁니다.'); return; }
  const js = UrlFetchApp.fetch(SOURCE_URL).getContentText('UTF-8');
  const data = JSON.parse(js.slice(js.indexOf('['), js.lastIndexOf(']') + 1));
  const now = new Date();
  const rows = data.slice().reverse().map((r, i) => [
    'imweb-' + String(i + 1).padStart(4, '0'), r.d, '', r.b, r.t, r.n, r.x, '', 'Y', now, '', '아임웹 게시판'
  ]);
  sh.getRange(2, 1, rows.length, HEAD.length).setValues(rows);
  sh.getRange(2, 2, rows.length, 1).setNumberFormat('@'); // 날짜를 글자 그대로
  clearCache_();
  Logger.log('기존 후기 ' + rows.length + '개를 넣었습니다.');
}

/* ── 읽기: GET …/exec?action=list ── */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'list';
  if (action !== 'list') return out_({ ok: false, error: 'unknown' });
  return out_({ ok: true, items: list_() });
}

/* ── 쓰기·지우기: POST (본문은 JSON 글자) ── */
function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, error: 'bad' }); }
  if (req.website) return out_({ ok: true, item: null }); // 스팸 봇용 숨은 칸이 채워지면 조용히 무시
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (req.action === 'create') return out_(create_(req));
    if (req.action === 'delete') return out_(remove_(req));
    return out_({ ok: false, error: 'unknown' });
  } finally { lock.releaseLock(); }
}

function create_(r) {
  const s = k => String(r[k] || '').trim().slice(0, MAX[k] || 200);
  const item = { name: s('name'), book: s('book'), title: s('title'), body: s('body'), theme: s('theme') };
  const date = /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const rating = Math.max(0, Math.min(5, parseInt(r.rating, 10) || 0));
  const pw = String(r.password || '');
  if (!item.name || !item.title || !item.body || pw.length < 4) return { ok: false, error: '빈 칸을 채워 주세요.' };
  if ((item.body.match(/https?:\/\//g) || []).length > 2) return { ok: false, error: '링크는 2개까지만 넣을 수 있어요.' };
  // 한꺼번에 너무 많이 올라오면 잠시 막음(10분에 30개)
  const cache = CacheService.getScriptCache();
  const n = +(cache.get('rate') || 0);
  if (n >= 30) return { ok: false, error: '잠시 뒤 다시 시도해 주세요.' };
  cache.put('rate', String(n + 1), 600);

  const id = 'v' + Utilities.getUuid().slice(0, 8); // 글자로 시작해야 시트가 숫자로 바꾸지 않음
  sheet_().appendRow([id, date, item.theme, item.book, item.title, item.name, item.body, rating || '', 'Y', new Date(), hash_(pw), 'v2 사이트']);
  sheet_().getRange(sheet_().getLastRow(), 2).setNumberFormat('@').setValue(date);
  clearCache_();
  return { ok: true, item: { id, d: date, th: item.theme, b: item.book, t: item.title, n: item.name, x: item.body, r: rating, own: true } };
}

function remove_(r) {
  const sh = sheet_(), vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) !== String(r.id)) continue;
    if (!vals[i][10] || vals[i][10] !== hash_(String(r.password || ''))) return { ok: false, error: '비밀번호가 맞지 않습니다.' };
    sh.deleteRow(i + 1);
    clearCache_();
    return { ok: true };
  }
  return { ok: false, error: '후기를 찾지 못했어요.' };
}

function list_() {
  const cache = CacheService.getScriptCache();
  const parts = +(cache.get('list_n') || 0);
  if (parts) {
    const got = cache.getAll(Array.from({ length: parts }, (_, i) => 'list_' + i));
    if (Object.keys(got).length === parts) return JSON.parse(Array.from({ length: parts }, (_, i) => got['list_' + i]).join(''));
  }
  const vals = sheet_().getDataRange().getValues().slice(1);
  // 모임일이 같으면 시트에서 아래쪽(나중에 쓴) 후기가 먼저
  const items = vals.map((v, i) => [v, i]).filter(([v]) => v[0] && String(v[8]).toUpperCase() !== 'N')
    .sort((a, b) => fmt_(b[0][1]).localeCompare(fmt_(a[0][1])) || b[1] - a[1])
    .map(([v]) => ({
      id: String(v[0]), d: fmt_(v[1]), th: String(v[2] || ''), b: String(v[3] || ''), t: String(v[4] || ''),
      n: String(v[5] || ''), x: String(v[6] || ''), r: +v[7] || 0, own: !!v[10]
    }));
  // 캐시는 한 칸에 100KB까지라 나눠서 넣음(1분)
  const str = JSON.stringify(items), size = 90000, chunk = {};
  const count = Math.ceil(str.length / size);
  for (let i = 0; i < count; i++) chunk['list_' + i] = str.slice(i * size, (i + 1) * size);
  chunk.list_n = String(count);
  try { cache.putAll(chunk, 60); } catch (_) {}
  return items;
}

/* ── 도우미 ── */
function sheet_() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET); }
function clearCache_() { CacheService.getScriptCache().remove('list_n'); }
function fmt_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd') : String(v || ''); }
function hash_(pw) {
  const salt = PropertiesService.getScriptProperties().getProperty('SALT') || '';
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + pw, Utilities.Charset.UTF_8));
}
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

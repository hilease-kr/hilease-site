/* Hi-Lease 홈 — 추천 매물 (현대캐피탈 전용 중고차리스, /lease-data.json 무작위 6대) */
(() => {
 const list = document.querySelector('#list');
 if (!list) return;
 const check = document.querySelector('#check');
 const fine = document.querySelector('#stock .fine');
 const CONSULT = 'https://hilease-consultation.blackpetal131072.chatgpt.site/mobile/consult';
 const incoming = new URLSearchParams(location.search);
 const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
 const nf = n => Number(n).toLocaleString('ko-KR');
 const space = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

 function fullName(v) {
  return space([space(v.maker), space(v.model), space(v.grade)].filter(Boolean).join(' '));
 }
 function vehicleText(v) {
  const id = ' (' + v.id + ')';
  let base = fullName(v);
  const max = 60 - id.length;
  if (base.length > max) base = base.slice(0, max - 1).trimEnd() + '…';
  return base + id;
 }
 function consultUrl(v) {
  const u = new URL(CONSULT);
  u.searchParams.set('utm_source', incoming.get('utm_source') || 'hilease');
  u.searchParams.set('utm_medium', incoming.get('utm_medium') || 'website');
  u.searchParams.set('utm_campaign', incoming.get('utm_campaign') || 'hyundai_capital');
  u.searchParams.set('utm_content', incoming.get('utm_content') || ('car_' + v.id));
  u.searchParams.set('vehicle', vehicleText(v));
  return u.href;
 }
 function badgeClass(b) {
  if (/할인/.test(b)) return ' sale';
  if (/EV|배터리/i.test(b)) return ' ev';
  return '';
 }
 function card(v) {
  const art = el('article');
  if (/^https:\/\//.test(v.image || '')) {
   const img = el('img');
   img.alt = fullName(v);
   img.loading = 'lazy';
   img.decoding = 'async';
   img.referrerPolicy = 'no-referrer';
   img.src = v.image;
   art.append(img);
  }
  const badges = (v.badges || []).filter(Boolean);
  if (badges.length) {
   const box = el('span', 'hi-st-badges');
   for (const b of badges) box.append(el('em', 'hi-st-badge' + badgeClass(b), b));
   art.append(box);
  }
  const body = el('div', 'hi-st-body');
  body.append(el('h3', null, space([space(v.maker), space(v.model)].filter(Boolean).join(' '))));
  if (space(v.grade)) body.append(el('p', 'hi-st-trim', space(v.grade)));
  const spec = [
   v.year ? v.year + '년 ' + (v.month || 1) + '월' : '',
   v.mileage != null ? nf(v.mileage) + 'km' : '',
   v.accident
  ].filter(Boolean).join(' · ');
  if (spec) body.append(el('p', 'spec', spec));
  const cost = el('p', 'cost');
  cost.append(el('strong', null, '리스 월 ' + nf(v.price) + '만원 (' + (v.months || 60) + '개월)'));
  if (v.old_price) cost.append(el('del', null, nf(v.old_price) + '만원'));
  body.append(cost);
  body.append(el('p', 'hi-st-vat', 'VAT 별도 · 선수금 30%'));
  body.append(el('p', 'hi-st-cta', '이 차량 상담받기 →'));
  art.append(body);
  const link = el('a', 'hi-st-link');
  link.href = consultUrl(v);
  link.setAttribute('aria-label', fullName(v) + ' 이 차량 상담받기');
  art.append(link);
  return art;
 }
 /* 4종 상태 UI: 로딩 / 실제 재고 없음 / 연동 오류 / 입고 대기 */
 function stateBox(kind, title, desc, actions) {
  const box = el('div', 'hi-state is-' + kind);
  box.setAttribute('role', 'status');
  const badge = el('span', 'hi-state-badge');
  if (kind === 'loading') { badge.append(el('i', 'hi-spin'), '로딩'); }
  else if (kind === 'empty') badge.textContent = '실제 재고 없음';
  else if (kind === 'error') badge.textContent = '연동 오류';
  else badge.textContent = '입고 대기';
  box.append(badge, el('strong', 'hi-state-title', title));
  if (desc) box.append(el('p', null, desc));
  if (actions && actions.length) {
   const row = el('div', 'hi-state-actions');
   for (const a of actions) {
    if (a.href) { const link = el('a', 'hi-state-ghost', a.label); link.href = a.href; row.append(link); }
    else { const b = el('button', 'hi-state-' + (a.kind || 'ghost'), a.label); b.type = 'button'; b.onclick = a.onClick; row.append(b); }
   }
   box.append(row);
  }
  list.replaceChildren(box);
  return box;
 }
 function askWish() {
  if (typeof window.hiOpenConsult === 'function') window.hiOpenConsult('', 'state_stock');
 }
 function pickPreview(items) {
  const key = 'hi:preview:lease';
  let previous = new Set();
  try { previous = new Set(JSON.parse(sessionStorage.getItem(key) || '[]')); } catch {}
  const pool = [...new Map(items.map(v => [v.id, v])).values()];
  for (let i = pool.length - 1; i > 0; i--) {
   const j = Math.floor(Math.random() * (i + 1));
   [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Keep the shuffled order within each group, with fresh photos first.
  const priority = v => (previous.has(v.id) ? 2 : 0) + (v.image ? 0 : 1);
  const top = pool.sort((a, b) => priority(a) - priority(b)).slice(0, 6);
  try { sessionStorage.setItem(key, JSON.stringify(top.map(v => v.id))); } catch {}
  return top;
 }
 async function boot() {
  list.setAttribute('aria-busy', 'true');
  stateBox('loading', '현대캐피탈 전용 추천 매물을 불러오는 중입니다.', '잠시만 기다려 주세요.');
  try {
   const res = await fetch('/lease-data.json', { cache: 'no-store' });
   if (!res.ok) throw Error(String(res.status));
   const data = await res.json();
   const all = (Array.isArray(data.cars) ? data.cars : []).filter(c => c && c.id);
   if (fine && data.notice) fine.textContent = String(data.notice).replace(/\s*\/\s*/g, ' · ') + ' 월 납입금은 VAT 별도 기준입니다.';
   if (data.fetched_at) {
    const when = new Date(data.fetched_at);
    if (!isNaN(when.getTime()) && check) {
     check.textContent = '매물 확인 ' + when.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' (한국 시간)';
    }
   }
   const top = pickPreview(all);
   if (!top.length) {
    stateBox('empty', '지금은 표시할 실제 재고가 없어요', '현대캐피탈 전용 매물이 준비되면 다시 확인해 주세요. 원하시는 차량을 남겨 주시면 가능한 조건을 찾아드려요.', [
     { label: '원하는 차량 상담받기', kind: 'primary', onClick: askWish },
     { label: '현대캐피탈 전용 전체 보기 →', href: '/lease' }
    ]);
    return;
   }
   const frag = document.createDocumentFragment();
   top.forEach(v => frag.append(card(v)));
   list.replaceChildren(frag);
  } catch (e) {
   stateBox('error', '매물 연동에 문제가 생겼어요', '잠시 후 다시 시도해 주세요. 원하시는 차량을 남겨 주시면 상담으로 안내해 드려요.', [
    { label: '다시 불러오기', onClick: boot },
    { label: '원하는 차량 상담받기', kind: 'primary', onClick: askWish }
   ]);
  } finally {
   list.removeAttribute('aria-busy');
  }
 }
 boot();
})();

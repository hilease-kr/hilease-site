/* Hi-Lease 홈 — 무심사렌트 미리보기 (무작위 4대) */
(() => {
 const root = document.querySelector('#hi-nc-grid');
 if (!root) return;
 const allLink = document.querySelector('#hi-nc-all');
 const CONSULT = 'https://hilease-consultation.blackpetal131072.chatgpt.site/mobile/consult';
 const incoming = new URLSearchParams(location.search);
 const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
 const nf = n => Number(n).toLocaleString('ko-KR');
 const space = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

 function stripBrand(v, s) {
  const t = space(s);
  if (!t) return '';
  const b = space(v.brand);
  return b && t.toLowerCase().startsWith(b.toLowerCase()) && t.length > b.length ? t.slice(b.length).trim() : t;
 }
 function parts(v) {
  const out = [];
  for (const p of [v.brand, stripBrand(v, v.model), stripBrand(v, v.sub_model), v.grade, v.trim]) {
   const s = space(p);
   if (!s) continue;
   if (out.some(x => x.toLowerCase() === s.toLowerCase())) continue;
   out.push(s);
  }
  return out;
 }
 function vehicleText(v) {
  const suffix = ' (' + v.plate + ')';
  let base = parts(v).join(' ');
  const max = 60 - suffix.length;
  if (base.length > max) base = base.slice(0, max - 1).trimEnd() + '…';
  return base + suffix;
 }
 function consultUrl(v) {
  const u = new URL(CONSULT);
  u.searchParams.set('utm_source', incoming.get('utm_source') || 'hilease');
  u.searchParams.set('utm_medium', incoming.get('utm_medium') || 'website');
  u.searchParams.set('utm_campaign', incoming.get('utm_campaign') || 'no_credit_rent');
  u.searchParams.set('utm_content', incoming.get('utm_content') || ('car_' + v.id));
  u.searchParams.set('vehicle', vehicleText(v));
  return u.href;
 }
 const badgeClass = b => ({ '무보증': 'b-none', '분납가능': 'b-installment' }[b] || 'b-age');

 function card(v) {
  const art = el('article', 'nc-card');
  const photo = el('div', 'nc-photo');
  if (v.image_url) {
   const img = el('img');
   img.alt = parts(v).join(' ');
   img.loading = 'lazy';
   img.decoding = 'async';
   img.referrerPolicy = 'no-referrer';
   img.src = /\.webp$/i.test(v.image_url) ? v.image_url.replace(/\.webp$/i, '_320.webp') : v.image_url;
   img.onerror = () => { img.onerror = null; img.src = v.image_url; };
   photo.append(img);
  } else photo.append(el('div', 'nc-noimg', '차량 사진 준비 중'));
  if (v.badges && v.badges.length) {
   const bs = el('div', 'nc-badges');
   for (const b of v.badges) bs.append(el('span', 'nc-badge ' + badgeClass(b), b));
   photo.append(bs);
  }
  art.append(photo);

  const body = el('div', 'nc-body');
  const chips = el('div', 'nc-chips');
  if (v.category) chips.append(el('span', 'nc-chip nc-cat', v.category));
  if (v.category_sub) chips.append(el('span', 'nc-chip nc-cat', v.category_sub));
  if (v.state === '계약가능') chips.append(el('span', 'nc-chip nc-state state-available', '계약 가능'));
  body.append(chips);

  body.append(el('p', 'nc-meta', [v.year ? v.year + '년식' : '', v.plate].filter(Boolean).join(' · ')));

  const cm = stripBrand(v, v.model), sub = stripBrand(v, v.sub_model);
  const main = [space(v.brand), cm].filter(Boolean).join(' ');
  const title = sub && !main.toLowerCase().includes(sub.toLowerCase()) ? main + ' · ' + sub : main;
  body.append(el('h3', 'nc-title', title));

  const tr = [space(v.grade), space(v.trim)].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ');
  if (tr) body.append(el('p', 'nc-trim', tr));

  const priceBox = el('div', 'nc-prices');
  const rows = (v.price_rows || []).slice().sort((a, b) => b.contract_months - a.contract_months);
  for (const r of rows.slice(0, 2)) {
   const row = el('div', 'nc-price-row');
   row.append(
    el('span', 'nc-months', r.contract_months + '개월 '),
    el('span', 'nc-dep', '보증금 ' + nf(r.deposit) + '원 '),
    el('strong', 'nc-rent', '월 ' + nf(r.monthly_rent) + '원')
   );
   priceBox.append(row);
  }
  if (!rows.length) priceBox.append(el('p', 'nc-trim', '월 렌트료는 상담 시 안내해 드립니다.'));
  priceBox.append(el('span', 'nc-cta', '이 차량 상담받기 →'));
  body.append(priceBox);

  const link = el('a', 'nc-link');
  link.href = consultUrl(v);
  link.setAttribute('aria-label', parts(v).join(' ') + ' 이 차량 상담받기');
  art.append(body, link);
  return art;
 }

 function askWish() {
  if (typeof window.hiOpenConsult === 'function') window.hiOpenConsult('', 'state_nocredit');
 }
 function stateBox(kind, title, desc, actions) {
  const box = el('div', 'hi-state is-' + kind);
  box.setAttribute('role', 'status');
  const badge = el('span', 'hi-state-badge');
  if (kind === 'loading') { badge.append(el('i', 'hi-spin'), '로딩'); }
  else if (kind === 'empty') badge.textContent = '검색 결과';
  else if (kind === 'error') badge.textContent = '연동 오류';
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
  return box;
 }
 function showState(kind, title, desc, actions) {
  root.replaceChildren(stateBox(kind, title, desc, actions));
 }
 function pickPreview(items) {
  const key = 'hi:preview:rent';
  let previous = new Set();
  try { previous = new Set(JSON.parse(sessionStorage.getItem(key) || '[]')); } catch {}
  const pool = [...new Map(items.map(v => [v.plate, v])).values()];
  for (let i = pool.length - 1; i > 0; i--) {
   const j = Math.floor(Math.random() * (i + 1));
   [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Keep the shuffled order within each group, with fresh photos first.
  const priority = v => (previous.has(v.plate) ? 2 : 0) + (v.image_url ? 0 : 1);
  const top = pool.sort((a, b) => priority(a) - priority(b)).slice(0, 4);
  try { sessionStorage.setItem(key, JSON.stringify(top.map(v => v.plate))); } catch {}
  return top;
 }
 async function boot() {
  root.setAttribute('aria-busy', 'true');
  showState('loading', '무심사렌트 매물을 불러오고 있어요.', '잠시만 기다려 주세요.');
  try {
   const res = await fetch('/no-credit-data.json', { cache: 'no-store' });
   if (!res.ok) throw Error(String(res.status));
   const data = await res.json();
   const list = (Array.isArray(data.vehicles) ? data.vehicles : []).filter(v => v && v.plate && (v.state === '계약가능' || v.state === '상품대기'));
   if (allLink) allLink.textContent = '전체 ' + nf(list.length) + '대 보기 ＋';
   const top = pickPreview(list);
   if (!top.length) {
    root.closest('section').hidden = true;
    return;
   }
   const frag = document.createDocumentFragment();
   top.forEach(v => frag.append(card(v)));
   root.replaceChildren(frag);
  } catch (e) {
   showState('error', '무심사렌트 매물 연동에 문제가 생겼어요', '잠시 후 다시 시도해 주세요. 원하시는 차량을 남겨 주시면 상담으로 안내해 드려요.', [
    { label: '다시 불러오기', onClick: boot },
    { label: '원하는 차량 상담받기', kind: 'primary', onClick: askWish }
   ]);
  } finally {
   root.removeAttribute('aria-busy');
  }
 }
 boot();
})();

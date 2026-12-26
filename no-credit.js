/* Hi-Lease 무심사렌트 (/no-credit) */
(()=>{
 const campaign=new URLSearchParams(location.search);
 document.querySelectorAll('a.lease-link,a.stocklink,.car-tabs a,body:has(.no-credit-page) header a[href^="index"]').forEach(a=>{
  const url=new URL(a.href);
  for(const key of ['utm_source','utm_campaign','utm_medium','utm_content'])if(campaign.get(key))url.searchParams.set(key,campaign.get(key));
  a.href=url.href;
 });
})();
;(()=>{
 const root=document.querySelector('#nc');
 if(!root)return;
 const form=root.querySelector('#ncfilters'),sort=root.querySelector('#ncsort'),cars=root.querySelector('#nccars'),pages=root.querySelector('#ncpages'),count=root.querySelector('#nccount');
 const q=new URLSearchParams(location.search);
 const PAGE=24;
 let all=null;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const nf=n=>Number(n).toLocaleString('ko-KR');
 const space=s=>String(s||'').replace(/\s+/g,' ').trim();
 function stripBrand(v,s){const t=space(s);if(!t)return '';const b=space(v.brand);return b&&t.toLowerCase().startsWith(b.toLowerCase())&&t.length>b.length?t.slice(b.length).trim():t;}
 function parts(v){
  const out=[];
  for(const p of [v.brand,stripBrand(v,v.model),stripBrand(v,v.sub_model),v.grade,v.trim]){
   const s=space(p);
   if(!s)continue;
   if(out.some(x=>x.toLowerCase()===s.toLowerCase()))continue;
   out.push(s);
  }
  return out;
 }
 function vehicleText(v){
  const suffix=' ('+v.plate+')';
  let base=parts(v).join(' ');
  const max=60-suffix.length;
  if(base.length>max)base=base.slice(0,max-1).trimEnd()+'…';
  return base+suffix;
 }
 function consultUrl(v){
  const dest=new URL(document.querySelector('header [data-link]').href);
  dest.searchParams.set('vehicle',vehicleText(v));
  if(!q.get('utm_content'))dest.searchParams.set('utm_content','car_'+v.id);
  return dest.href;
 }
 const stateClass=s=>({'계약가능':'state-available','상품대기':'state-waiting','계약중':'state-contract'}[s]||'state-waiting');
 const stateLabel=s=>({'상품대기':'입고 대기'}[s]||s||'');
 const badgeClass=b=>({'무보증':'b-none','분납가능':'b-installment'}[b]||'b-age');
 const hasRows=v=>Array.isArray(v.price_rows)&&v.price_rows.length>0;
 const minRent=v=>hasRows(v)?Math.min(...v.price_rows.map(r=>r.monthly_rent)):null;
 const minDep=v=>hasRows(v)?Math.min(...v.price_rows.map(r=>r.deposit)):null;
 const LATEST=(a,b)=>String(b.last_modified_at||'').localeCompare(String(a.last_modified_at||''))||b.id-a.id;

 /* 공통 4종 상태 UI: 로딩 / 실제 재고 없음 / 연동 오류 / 입고 대기 */
 function stateBox(kind,title,desc,actions){
  const box=el('div','hi-state is-'+kind);box.setAttribute('role','status');
  const badge=el('span','hi-state-badge');
  if(kind==='loading'){badge.append(el('i','hi-spin'),'로딩');}
  else if(kind==='empty')badge.textContent='실제 재고 없음';
  else if(kind==='error')badge.textContent='연동 오류';
  else badge.textContent='입고 대기';
  box.append(badge,el('strong','hi-state-title',title));
  if(desc)box.append(el('p',null,desc));
  if(actions&&actions.length){
   const row=el('div','hi-state-actions');
   for(const a of actions){
    if(a.href){const link=el('a','hi-state-ghost',a.label);link.href=a.href;row.append(link);}
    else{const b=el('button','hi-state-'+(a.kind||'ghost'),a.label);b.type='button';b.onclick=a.onClick;row.append(b);}
   }
   box.append(row);
  }
  return box;
 }
 function showState(kind,title,desc,actions){cars.replaceChildren(stateBox(kind,title,desc,actions));pages.replaceChildren();}

 function card(v){
  const art=el('article','nc-card');
  const photo=el('div','nc-photo');
  if(v.image_url){
   const img=el('img');
   img.alt=parts(v).join(' ');
   img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   img.src=/\.webp$/i.test(v.image_url)?v.image_url.replace(/\.webp$/i,'_320.webp'):v.image_url;
   img.onerror=()=>{img.onerror=null;img.src=v.image_url;};
   photo.append(img);
  }else photo.append(el('div','nc-noimg','차량 사진 준비 중'));
  if(v.badges&&v.badges.length){
   const bs=el('div','nc-badges');
   for(const b of v.badges)bs.append(el('span','nc-badge '+badgeClass(b),b));
   photo.append(bs);
  }
  art.append(photo);

  const body=el('div','nc-body');
  const chips=el('div','nc-chips');
  if(v.category)chips.append(el('span','nc-chip nc-cat',v.category));
  if(v.category_sub)chips.append(el('span','nc-chip nc-cat',v.category_sub));
  if(v.state)chips.append(el('span','nc-chip nc-state '+stateClass(v.state),stateLabel(v.state)));
  body.append(chips);

  body.append(el('p','nc-meta',[v.year?v.year+'년식':'',v.origin,v.plate].filter(Boolean).join(' · ')));

  const cm=stripBrand(v,v.model),sub=stripBrand(v,v.sub_model);
  const main=[space(v.brand),cm].filter(Boolean).join(' ');
  const title=sub&&!main.toLowerCase().includes(sub.toLowerCase())?main+' · '+sub:main;
  body.append(el('h3','nc-title',title));

  const tr=[space(v.grade),space(v.trim)].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' · ');
  if(tr)body.append(el('p','nc-trim',tr));

  const color=v.exterior_color&&v.interior_color?('외장 '+v.exterior_color+' / 내장 '+v.interior_color)
   :v.exterior_color?('외장 '+v.exterior_color):v.interior_color?('내장 '+v.interior_color):'';
  const spec=[v.fuel,color,'주행거리 '+(v.mileage==null?'-':nf(v.mileage)+'km')].filter(Boolean).join(' · ');
  body.append(el('p','nc-spec',spec));

  const priceBox=el('div','nc-prices');
  const renderRow=r=>{
   const row=el('div','nc-price-row');
   row.append(el('span','nc-months',r.contract_months+'개월'),el('span','nc-dep','보증금 '+nf(r.deposit)+'원'),el('strong','nc-rent','월 '+nf(r.monthly_rent)+'원'));
   return row;
  };
  const rows=(v.price_rows||[]).slice().sort((a,b)=>b.contract_months-a.contract_months);
  rows.slice(0,2).forEach(r=>priceBox.append(renderRow(r)));
  if(!rows.length)priceBox.append(el('p','nc-trim','월 렌트료·보증금은 상담 시 안내해 드립니다.'));
  if(rows.length>2){
   const more=el('div','nc-more-rows');more.hidden=true;
   rows.slice(2).forEach(r=>more.append(renderRow(r)));
   priceBox.append(more);
   const btn=el('button','nc-more','+'+(rows.length-2)+'개 더보기');
   btn.type='button';btn.setAttribute('aria-expanded','false');
   btn.onclick=e=>{e.preventDefault();e.stopPropagation();const open=more.hidden;more.hidden=!open;btn.setAttribute('aria-expanded',String(open));btn.textContent=open?'접기':'+'+(rows.length-2)+'개 더보기';};
   priceBox.append(btn);
  }
  priceBox.append(el('span','nc-cta','이 차량 상담받기 →'));
  body.append(priceBox);

  const link=el('a','nc-link');
  link.href=consultUrl(v);
  link.setAttribute('aria-label',parts(v).join(' ')+' 이 차량 상담받기');
  art.append(body,link);
  return art;
 }

 const fnum=x=>{const n=parseInt(x,10);return isNaN(n)?null:n};
 function filterSummary(){
  const f=form.elements,out=[];
  if(space(f.q.value))out.push(space(f.q.value));
  if(f.category.value)out.push(f.category.value);
  if(f.badge.value)out.push(f.badge.value);
  if(f.state.value)out.push(stateLabel(f.state.value));
  if(f.brand.value)out.push(f.brand.value);
  const rmin=fnum(f.rent_min.value),rmax=fnum(f.rent_max.value),dmax=fnum(f.deposit_max.value);
  if(rmin!=null&&rmax!=null)out.push('월 '+rmin+'~'+rmax+'만원');
  else if(rmax!=null)out.push('월 '+rmax+'만원 이하');
  else if(rmin!=null)out.push('월 '+rmin+'만원 이상');
  if(dmax!=null)out.push('보증금 '+dmax+'만원 이하');
  return out.join(' · ');
 }
 function filtered(){
  const f=form.elements;
  const kw=space(f.q.value).toLowerCase().replace(/\s+/g,'');
  const cat=f.category.value,badge=f.badge.value,st=f.state.value,brand=f.brand.value;
  const rmin=fnum(f.rent_min.value),rmax=fnum(f.rent_max.value),dmax=fnum(f.deposit_max.value);
  const hasRangeFilter=rmin!=null||rmax!=null||dmax!=null;
  let list=all.filter(v=>{
   if(cat&&v.category!==cat)return false;
   if(st&&v.state!==st)return false;
   if(badge&&!(v.badges||[]).includes(badge))return false;
   if(brand&&v.brand!==brand)return false;
   if(kw){
    const hay=[v.brand,v.model,v.sub_model,v.grade,v.trim,v.plate,v.plate.replace(/\s+/g,''),v.fuel,v.origin,v.category,v.category_sub,v.state,(v.badges||[]).join(' ')].join(' ').toLowerCase().replace(/\s+/g,'');
    if(!hay.includes(kw))return false;
   }
   if(hasRangeFilter){
    const rent=minRent(v),dep=minDep(v);
    if(rent==null||dep==null)return false; /* 금액 정보 미확인 매물은 0원으로 보지 않고 제외 */
    if(rmin!=null&&rent<rmin*10000)return false;
    if(rmax!=null&&rent>rmax*10000)return false;
    if(dmax!=null&&dep>dmax*10000)return false;
   }
   return true;
  });
  const sv=sort.value;
  if(sv==='rent_asc')list.sort((a,b)=>minRent(a)-minRent(b)||minDep(a)-minDep(b)||LATEST(a,b));
  else if(sv==='deposit_asc')list.sort((a,b)=>minDep(a)-minDep(b)||minRent(a)-minRent(b)||LATEST(a,b));
  else if(sv==='year_desc')list.sort((a,b)=>(b.year-a.year)||LATEST(a,b));
  else if(sv==='mileage_asc')list.sort((a,b)=>(a.mileage==null?Infinity:a.mileage)-(b.mileage==null?Infinity:b.mileage)||LATEST(a,b));
  else list.sort(LATEST);
  return list;
 }
 function pageNumbers(cur,total){
  const set=new Set([1,total]);
  for(let i=cur-2;i<=cur+2;i++)if(i>=1&&i<=total)set.add(i);
  const arr=[...set].sort((a,b)=>a-b),out=[];
  let prev=0;
  for(const n of arr){if(prev&&n-prev>1)out.push('…');out.push(n);prev=n;}
  return out;
 }
 function goTop(){
  const y=window.scrollY+root.getBoundingClientRect().top-90;
  window.scrollTo({top:Math.max(0,y),behavior:'smooth'});
 }
 function load(p=1){
  cars.replaceChildren();pages.replaceChildren();
  if(!all)return;
  const list=filtered();
  count.textContent=list.length?'총 '+list.length+'대':'조건에 맞는 매물이 없습니다.';
  if(!list.length){
   const summary=filterSummary();
   showState('empty','원하는 차량 찾아드리기',(summary?'검색 조건: '+summary+'\n':'')+'지금은 조건에 맞는 실제 재고가 없어요. 원하시는 차량을 남겨 주시면 가능한 조건을 찾아 연락드려요.',[
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult(summary||'','find_car_nocredit');}},
    {label:'필터 초기화',onClick:()=>{form.reset();load(1);}}
   ]);
   return;
  }
  const total=Math.ceil(list.length/PAGE);
  const at=Math.min(Math.max(1,p),total);
  const frag=document.createDocumentFragment();
  if(list.every(v=>v.state==='상품대기')){
   frag.append(stateBox('waiting','지금 조건의 매물은 모두 입고 대기 상태예요','입고 일정과 계약 가능 여부는 상담 시 확인해 주세요. 원하는 차량을 남겨 주시면 먼저 안내해 드려요.',[
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult(filterSummary()||'','find_car_nocredit');}}
   ]));
  }
  list.slice((at-1)*PAGE,at*PAGE).forEach(v=>frag.append(card(v)));
  cars.append(frag);
  if(total>1){
   const mk=(label,page,opts={})=>{
    const b=el('button',null,label);b.type='button';
    if(opts.current){b.setAttribute('aria-current','page');b.disabled=true;}
    if(opts.disabled)b.disabled=true;
    b.setAttribute('aria-label',opts.aria||(page+'페이지'));
    b.onclick=()=>{if(at===page)return;load(page);goTop();};
    return b;
   };
   pages.append(mk('‹',at-1,{disabled:at===1,aria:'이전 페이지'}));
   for(const n of pageNumbers(at,total)){
    if(n==='…'){pages.append(el('span','nc-ellipsis','…'));continue;}
    pages.append(mk(String(n),n,{current:n===at}));
   }
   pages.append(mk('›',at+1,{disabled:at===total,aria:'다음 페이지'}));
  }
 }
 async function boot(){
  count.textContent='매물을 불러오는 중입니다.';
  showState('loading','무심사렌트 매물을 불러오는 중입니다.','잠시만 기다려 주세요.');
  try{
   const res=await fetch('/no-credit-data.json',{cache:'no-store'});
   if(!res.ok)throw Error(String(res.status));
   const data=await res.json();
   all=Array.isArray(data.vehicles)?data.vehicles:[];
   const brand=form.elements.brand;
   if(brand.options.length===1){
    const counts={};for(const v of all)counts[v.brand]=(counts[v.brand]||0)+1;
    for(const [name,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1]))brand.add(new Option(name+' ('+n+')',name));
   }
   load(1);
  }catch{
   count.textContent='매물을 불러오지 못했습니다.';
   showState('error','매물 연동에 문제가 생겼어요','잠시 후 다시 시도해 주세요. 원하시는 차량을 남겨 주시면 상담으로 안내해 드려요.',[
    {label:'다시 불러오기',onClick:boot},
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult('','find_car_nocredit');}}
   ]);
  }
 }
 form.onsubmit=e=>{e.preventDefault();load(1);goTop();};
 form.onchange=e=>{if(e.target.tagName==='SELECT')load(1);};
 form.onreset=()=>setTimeout(()=>load(1),0);
 sort.onchange=()=>load(1);
 boot();
})();

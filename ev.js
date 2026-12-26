/* Hi-Lease EV 전용관 (/ev) — /lease-data.json + /no-credit-data.json 의 실제 전기차만 표시 */
(()=>{
 const root=document.querySelector('#evpage');
 if(!root)return;
 const form=root.querySelector('#evpfilters'),sort=root.querySelector('#evpsort'),cars=root.querySelector('#evpcars'),pages=root.querySelector('#evppages'),count=root.querySelector('#evpcount');
 const PAGE=24;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const nf=n=>Number(n).toLocaleString('ko-KR');
 const space=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
 const fnum=x=>{const n=parseInt(x,10);return isNaN(n)?null:n};
 const stateLabel=s=>({'상품대기':'입고 대기'}[s]||s||'');
 const stateClass=s=>({'계약가능':'b-avail','상품대기':'b-wait','계약중':'b-contract'}[s]||'b-wait');
 const vatInc=p=>{const n=Math.round(Number(p)*1.1*10)/10;return Number.isInteger(n)?n.toLocaleString('ko-KR'):n.toFixed(1);};
 let all=[],page=1;

 function stripBrand(v,s){const t=space(s);if(!t)return '';const b=space(v.brand);return b&&t.toLowerCase().startsWith(b.toLowerCase())&&t.length>b.length?t.slice(b.length).trim():t;}
 function normLease(c){
  const short=space((c.maker||'')+' '+(c.model||''));
  const grade=space(c.grade||'');
  const full=space(short+' '+grade);
  const init=c.car_price?Math.round(c.car_price*0.3/10000):null;
  const s=String(c.listed||'0');
  const ts=(s.length===6)?Date.UTC(2000+Number(s.slice(0,2)),Number(s.slice(2,4))-1,Number(s.slice(4,6))):0;
  return {
   src:'lease', id:c.id, brand:c.maker||'',
   title:short, trim:grade,
   meta:[c.year?c.year+'년 '+(c.month||1)+'월':'',c.mileage!=null?nf(c.mileage)+'km':'','전기'].filter(Boolean).join(' · '),
   monthNum:c.price!=null?Number(c.price):null,
   initNum:init,
   priceText:'리스 월 '+nf(c.price)+'만원 ('+(c.months||60)+'개월)',
   small1:'VAT 별도 · 선수금 30%'+(init!=null?' 약 '+nf(init)+'만원':' 상담 시 확인'),
   small2:'VAT 포함 약 '+vatInc(c.price)+'만원 (참고 금액)',
   state:'', srcLabel:'현대캐피탈 전용', srcClass:'b-lease',
   image:/^https:\/\//.test(c.image||'')?c.image:'',
   hay:(short+' '+grade+' '+(c.fuel||'')+' '+c.id).toLowerCase().replace(/\s+/g,''),
   vehicle:(full+' ('+c.id+')').slice(0,60),
   year:c.year||0, ts:ts
  };
 }
 function normNc(v){
  const b=space(v.brand||''), m=stripBrand(v,v.model);
  const title=space(b+' '+m);
  const sub=stripBrand(v,v.sub_model);
  const trim=[sub,space(v.grade||''),space(v.trim||'')].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' · ');
  const rows=Array.isArray(v.price_rows)?v.price_rows:[];
  const best=rows.length?rows.reduce((a,c)=>c.monthly_rent<a.monthly_rent?c:a):null;
  const minDep=rows.length?Math.min(...rows.map(r=>r.deposit)):null;
  const monthNum=best?best.monthly_rent/10000:null;
  const initNum=minDep!=null?Math.round(minDep/10000):null;
  const ts=v.last_modified_at?new Date(v.last_modified_at).getTime():0;
  const plate=v.plate||'';
  const full=space(title+' '+trim);
  return {
   src:'nocredit', id:v.id, brand:b,
   title:title, trim:trim,
   meta:[v.year?v.year+'년식':'',v.mileage!=null?nf(v.mileage)+'km':'','전기',plate].filter(Boolean).join(' · '),
   monthNum:monthNum,
   initNum:initNum,
   priceText:best?('월 '+nf(best.monthly_rent)+'원 ('+best.contract_months+'개월)'):'월 렌트료는 상담 시 안내',
   small1:(minDep!=null?'보증금 '+nf(minDep)+'원':'보증금은 상담 시 안내')+' · VAT 포함 여부 상담 시 확인',
   small2:'',
   state:v.state||'', srcLabel:'무심사렌트', srcClass:'b-nc',
   image:/^https:\/\//.test(v.image_url||'')?v.image_url:'',
   hay:(title+' '+trim+' '+(v.fuel||'')+' '+plate+' '+v.id).toLowerCase().replace(/\s+/g,''),
   vehicle:(full+' ('+v.id+')').slice(0,60),
   year:v.year||0, ts:isNaN(ts)?0:ts
  };
 }

 /* 4종 상태 UI: 로딩 / 실제 재고 없음(원하는 차량 찾아드리기) / 연동 오류 / 입고 대기 */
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

 function summaryText(){
  const f=form.elements,out=[];
  if(space(f.q.value))out.push(space(f.q.value));
  if(f.source.value)out.push(f.source.value==='lease'?'현대캐피탈 전용':'무심사렌트');
  if(f.brand.value)out.push(f.brand.value);
  const rmin=fnum(f.rent_min.value),rmax=fnum(f.rent_max.value),imax=fnum(f.init_max.value);
  if(rmin!=null&&rmax!=null)out.push('월 '+rmin+'~'+rmax+'만원');
  else if(rmax!=null)out.push('월 '+rmax+'만원 이하');
  else if(rmin!=null)out.push('월 '+rmin+'만원 이상');
  if(imax!=null)out.push('초기비용 '+imax+'만원 이하');
  return out.join(' · ');
 }
 function card(it){
  const btn=el('button','evc');btn.type='button';
  btn.setAttribute('data-quiz-car',it.vehicle);btn.setAttribute('data-quiz-trigger','ev_'+it.src+'_'+it.id);
  btn.setAttribute('aria-label',it.vehicle+' 이 차량 상담받기');
  const photo=el('div','evc-photo');
  if(it.image){const img=el('img');img.alt=it.title+' '+(it.trim||'');img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   img.src=(it.src==='nocredit'&&/\.webp$/i.test(it.image))?it.image.replace(/\.webp$/i,'_320.webp'):it.image;
   img.onerror=()=>{img.onerror=null;img.src=it.image;};photo.append(img);
  }else photo.append(el('div','evc-noimg','차량 사진 준비 중'));
  const badges=el('div','evc-badges');
  badges.append(el('span','evc-badge '+it.srcClass,it.srcLabel));
  if(it.state)badges.append(el('span','evc-badge b-state '+stateClass(it.state),stateLabel(it.state)));
  photo.append(badges);
  const body=el('div','evc-body');
  body.append(el('h3','evc-title',it.title));
  if(it.trim)body.append(el('p','evc-trim',it.trim));
  body.append(el('p','evc-meta',it.meta));
  const price=el('div','evc-price');
  price.append(el('strong',null,it.priceText));
  price.append(el('small',null,it.small1));
  if(it.small2)price.append(el('small',null,it.small2));
  price.append(el('span','evc-cta','이 차량 상담받기 →'));
  body.append(price);
  btn.append(photo,body);
  return btn;
 }
 function filtered(){
  const f=form.elements,kw=space(f.q.value).toLowerCase().replace(/\s+/g,'');
  const src=f.source.value,brand=f.brand.value;
  const rmin=fnum(f.rent_min.value),rmax=fnum(f.rent_max.value),imax=fnum(f.init_max.value);
  const list=all.filter(it=>{
   if(src&&it.src!==src)return false;
   if(brand&&it.brand!==brand)return false;
   if(kw&&!it.hay.includes(kw))return false;
   if(rmin!=null&&!(it.monthNum!=null&&it.monthNum>=rmin))return false;
   if(rmax!=null&&!(it.monthNum!=null&&it.monthNum<=rmax))return false;
   if(imax!=null&&!(it.initNum!=null&&it.initNum<=imax))return false;
   return true;
  });
  const sv=sort.value;
  if(sv==='price_asc')list.sort((a,b)=>(a.monthNum==null?Infinity:a.monthNum)-(b.monthNum==null?Infinity:b.monthNum));
  else if(sv==='price_desc')list.sort((a,b)=>(b.monthNum==null?-1:b.monthNum)-(a.monthNum==null?-1:a.monthNum));
  else if(sv==='year')list.sort((a,b)=>(b.year-a.year)||(b.ts-a.ts));
  else list.sort((a,b)=>(b.ts-a.ts)||(String(b.id)>String(a.id)?1:-1));
  return list;
 }
 function pageNumbers(cur,total){
  const set=new Set([1,total]);
  for(let i=cur-2;i<=cur+2;i++)if(i>=1&&i<=total)set.add(i);
  const arr=[...set].sort((a,b)=>a-b),out=[];let prev=0;
  for(const n of arr){if(prev&&n-prev>1)out.push('…');out.push(n);prev=n;}
  return out;
 }
 function load(p){
  cars.replaceChildren();pages.replaceChildren();
  if(!all.length)return;
  const list=filtered();
  count.textContent=list.length?'총 '+list.length+'대':'조건에 맞는 매물이 없습니다.';
  if(!list.length){
   const summary=summaryText();
   showState('empty','원하는 차량 찾아드리기',(summary?'검색 조건: '+summary+'\n':'')+'지금은 조건에 맞는 실제 전기차 재고가 없어요. 원하시는 차량명을 그대로 남겨 주시면 가능한 조건을 찾아 연락드려요.',[
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult((space(form.elements.q.value)||summary||'').slice(0,60),'find_car_ev');}},
    {label:'필터 초기화',onClick:()=>{form.reset();load(1);}}
   ]);
   return;
  }
  const total=Math.max(1,Math.ceil(list.length/PAGE));
  const at=Math.min(Math.max(1,p),total);page=at;
  const frag=document.createDocumentFragment();
  if(list.every(it=>it.state==='상품대기')){
   frag.append(stateBox('waiting','지금 조건의 매물은 모두 입고 대기 상태예요','입고 일정과 계약 가능 여부는 상담 시 확인해 주세요. 원하는 차량을 남겨 주시면 먼저 안내해 드려요.',[
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult((space(form.elements.q.value)||summaryText()||'').slice(0,60),'find_car_ev');}}
   ]));
  }
  list.slice((at-1)*PAGE,at*PAGE).forEach(it=>frag.append(card(it)));
  cars.append(frag);
  if(total>1){
   const mk=(label,p,opts={})=>{
    const b=el('button',null,label);b.type='button';
    if(opts.current){b.setAttribute('aria-current','page');b.disabled=true;}
    if(opts.disabled)b.disabled=true;
    b.setAttribute('aria-label',opts.aria||(p+'페이지'));
    b.onclick=()=>{if(at===p)return;load(p);window.scrollTo({top:Math.max(0,window.scrollY+root.getBoundingClientRect().top-90),behavior:'smooth'});};
    return b;
   };
   pages.append(mk('‹',at-1,{disabled:at===1,aria:'이전 페이지'}));
   for(const n of pageNumbers(at,total)){
    if(n==='…'){pages.append(el('span',null,'…'));continue;}
    pages.append(mk(String(n),n,{current:n===at}));
   }
   pages.append(mk('›',at+1,{disabled:at===total,aria:'다음 페이지'}));
  }
 }
 async function boot(){
  count.textContent='전기차 매물을 불러오는 중입니다.';
  showState('loading','전기차 매물을 불러오는 중입니다.','현대캐피탈 전용 리스와 무심사렌트에서 전기차만 모으고 있어요.');
  try{
   const [leaseRes,ncRes]=await Promise.allSettled([
    fetch('/lease-data.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(Error(String(r.status)))),
    fetch('/no-credit-data.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(Error(String(r.status))))
   ]);
   const lease=leaseRes.status==='fulfilled'?leaseRes.value:null;
   const nc=ncRes.status==='fulfilled'?ncRes.value:null;
   if(!lease&&!nc)throw Error('both failed');
   all=[];
   if(lease)for(const c of (lease.cars||[]))if(c&&c.id&&String(c.fuel||'')==='전기')all.push(normLease(c));
   if(nc)for(const v of (nc.vehicles||[]))if(v&&v.id&&String(v.fuel||'')==='전기')all.push(normNc(v));
   const brandSel=form.elements.brand;
   if(brandSel.options.length===1){
    const counts={};for(const it of all)counts[it.brand]=(counts[it.brand]||0)+1;
    for(const [name,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1]))brandSel.add(new Option(name+' ('+n+')',name));
   }
   load(1);
  }catch{
   count.textContent='매물을 불러오지 못했습니다.';
   showState('error','매물 연동에 문제가 생겼어요','잠시 후 다시 시도해 주세요. 원하시는 차량을 남겨 주시면 상담으로 안내해 드려요.',[
    {label:'다시 불러오기',onClick:boot},
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult('','find_car_ev');}}
   ]);
  }
 }
 form.onsubmit=e=>{e.preventDefault();load(1);};
 form.onchange=e=>{if(e.target.tagName==='SELECT')load(1);};
 form.onreset=()=>setTimeout(()=>load(1),0);
 sort.onchange=()=>load(1);
 boot();
})();

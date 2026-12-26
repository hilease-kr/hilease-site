(()=>{
 const campaign=new URLSearchParams(location.search);
 document.querySelectorAll('a.lease-link,a.stocklink,.car-tabs a,.lease-page ~ footer a[href^="index"],body:has(.lease-page) header a[href^="index"],body:has(.ev-page) header a[href^="index"]').forEach(a=>{
  const url=new URL(a.href);
  for(const key of ['utm_source','utm_campaign','utm_medium','utm_content'])if(campaign.get(key))url.searchParams.set(key,campaign.get(key));
  a.href=url.href;
 });
})();
;(()=>{
 const root=document.querySelector('#ev');
 if(!root)return;
 const get=id=>root.querySelector(id),form=get('form'),sort=get('#evsort'),cars=get('#evcars'),pages=get('#evpages'),count=get('#evcount'),dialog=get('dialog'),detail=get('#evdetail');
 const add=(parent,tag,label='')=>{const el=document.createElement(tag);el.textContent=label;parent.append(el);return el};
 dialog.querySelector('button').onclick=()=>dialog.close();
function el(tag,str,cl){const e=document.createElement(tag);if(str)e.textContent=str;if(cl)e.className=cl;return e}
/* 공통 4종 상태 UI: 로딩 / 실제 재고 없음 / 연동 오류 / 입고 대기 */
function stateBox(kind,title,desc,actions){
 const box=el('div',null,'hi-state is-'+kind);box.setAttribute('role','status');
 const badge=el('span',null,'hi-state-badge');
 if(kind==='loading'){badge.append(el('i',null,'hi-spin'),'로딩');}
 else if(kind==='empty')badge.textContent='실제 재고 없음';
 else if(kind==='error')badge.textContent='연동 오류';
 else badge.textContent='입고 대기';
 const titleEl=el('strong',null,'hi-state-title');titleEl.textContent=title; box.append(badge,titleEl); if(desc){const descEl=el('p');descEl.textContent=desc;box.append(descEl);}
 if(actions&&actions.length){
  const row=el('div',null,'hi-state-actions');
  for(const a of actions){
   if(a.href){const link=el('a',a.label,'hi-state-ghost');link.href=a.href;row.append(link);}
   else{const b=el('button',a.label,'hi-state-'+(a.kind||'ghost'));b.type='button';b.onclick=a.onClick;row.append(b);}
  }
  box.append(row);
 }
 return box;
}
function showState(kind,title,desc,actions){cars.replaceChildren(stateBox(kind,title,desc,actions));pages.replaceChildren();}
function gallery(photos,name){
 const frame=el('div',null,'vehicle-gallery'),stage=el('div',null,'vehicle-stage'),image=el('img'),strip=el('div',null,'vehicle-strip'),count=el('div',null,'vehicle-count');
 stage.append(image,count);frame.append(stage,strip);
 let at=0,start;
 function render(i){
  at=(i+photos.length)%photos.length;
  image.src=photos[at];image.alt=name+' 사진 '+(at+1);count.hidden=photos.length<2;count.textContent=(at+1)+' / '+photos.length;
  Array.from(strip.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(at===j)));
  const b=strip.children[at];if(b)strip.scrollLeft=b.offsetLeft-(strip.clientWidth-b.clientWidth)/2;
 }
 if(photos.length>1){
  for(const dir of [-1,1]){
   const btn=el('button',dir<0?'‹':'›');btn.setAttribute('aria-label',dir<0?'이전 사진':'다음 사진');btn.onclick=()=>render(at+dir);stage.append(btn);
  }
  photos.forEach((src,i)=>{
   const btn=el('button'),thumb=el('img');thumb.alt='';thumb.loading='lazy';thumb.src=src;
   btn.setAttribute('aria-label',(i+1)+'번 사진 보기');btn.append(thumb);btn.onclick=()=>render(i);strip.append(btn);
  });
  stage.ontouchstart=e=>{start=e.touches[0].clientX};
  stage.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>48)render(at+(dx<0?1:-1))};
  dialog.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();render(at+(e.key==='ArrowLeft'?-1:1))}};
 }
 render(0);return frame
}
function consultation(c){
 const link=el('a','이 차량 상담받기','apply');
 const dest=new URL(document.querySelector('header [data-link]').href);
 dest.searchParams.set('vehicle',c.name.slice(0,45)+' ('+c.id+')');
 if(!q.get('utm_content'))dest.searchParams.set('utm_content','car_'+c.id);
 link.href=dest.href;return link
}
 dialog.onclose=()=>{dialog.onkeydown=null;detail.replaceChildren()};
 const unit=(x,u)=>x==null||x===''?'':Number(x).toLocaleString('ko-KR')+u;
 const initOf=c=>c&&c.car_price?Math.round(c.car_price*0.3/10000):null;
 const vatInc=p=>{const n=Math.round(Number(p)*1.1*10)/10;return Number.isInteger(n)?n.toLocaleString('ko-KR'):n.toFixed(1);};
 function show(v){
  const name=v.maker+' '+v.model;
  const grid=el('div','','vehicle-grid'),side=el('div','','vehicle-side'),more=el('div','','vehicle-more'),bottom=el('div','','vehicle-bottom');
  grid.append(gallery([v.image],name),side);
  side.append(el('h2',name),el('p',v.grade||''),el('p',[v.year+'년 '+(v.month||1)+'월',unit(v.mileage,'km'),v.fuel,v.trans,v.car_no].filter(Boolean).join(' · ')));
  const price=el('div','월 리스료 (VAT 별도)','vehicle-amount');
  if(v.old_price)add(price,'del',v.old_price+'만원');
  add(price,'strong',unit(v.price,'만원'));side.append(price);
  add(side,'p','VAT 포함 약 '+vatInc(v.price)+'만원 (참고 금액)');
  for(const [label,value] of Object.entries({차량가격:unit(v.car_price,'원'),'초기비용(선수금 30%)':[unit(Math.round(v.car_price*0.3),'원'),'30%'].join(' · '),이용기간:unit(v.months,'개월'),약정주행거리:'15,000km',만기후처리:'매입 / 반납',보험가입:'직접 가입 (월 납입금 미포함)'}))if(value)add(side,'p',label+'　'+value);
  const terms=add(side,'p','이용 조건: 60개월 · 선택형 · 연 1.5만km · 선수율 30% · 보험 직접가입 · VAT 별도\n월 납입금은 예시이며 신용정보가 반영되거나 조건이 변경되면 달라질 수 있습니다.');terms.className='vehicle-terms';
  function specs(title,values){
   const pairs=Object.entries(values).filter(([,v])=>v!=null&&v!=='');
   if(!pairs.length)return;
   add(more,'h3',title);const dl=add(more,'dl');
   for(const [key,value] of pairs){const pair=add(dl,'div');add(pair,'dt',key);add(pair,'dd',value)}
  }
  specs('차량 정보',{'연식':v.year+'년 '+(v.month||1)+'월','주행거리':unit(v.mileage,'km'),'차량번호':v.car_no,'색상':v.color,'승차인원':v.seats?unit(v.seats,'인승'):'',연료:v.fuel,'배기량':v.displace?unit(v.displace,'cc'):'','신차출고가':unit(v.new_price,'원'),'차량가격':unit(v.car_price,'원'),'사고 여부':v.accident||'정보 없음','차종':v.body});
  if(v.badges?.length){add(more,'h3','차량 특징');const ul=add(more,'ul');for(const b of v.badges)add(ul,'li',b);}
  const call=add(bottom,'a','상담 전화 1599-0258');call.href='tel:15990258';
  bottom.append(consultation({name,id:v.id}));
  detail.replaceChildren(grid,more,bottom);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  if(window.hiTrackVehicleView)window.hiTrackVehicleView(name+' '+(v.grade||''),'lease_detail');
 }
 function card(v){
  const btn=add(cars,'button'),img=add(btn,'img');
  img.alt=v.maker+' '+v.model+' '+(v.grade||'');img.loading='lazy';img.referrerPolicy='no-referrer';
  if(/^https:\/\//.test(v.image))img.src=v.image;
  const badge=(v.badges||[]).join(' · ');
  if(badge)add(btn,'em',badge);
  const info=add(btn,'div');
  add(info,'b',v.maker+' '+v.model);
  info.append(v.grade||'');
  add(info,'small',[v.year+'년 '+(v.month||1)+'월',Number(v.mileage).toLocaleString('ko-KR')+'km',v.accident].filter(Boolean).join(' · '));
  if(v.old_price)add(info,'del',v.old_price+'만원');
  add(info,'strong','리스 월 '+v.price+'만원 ('+v.months+'개월)');
  const init=initOf(v);
  add(info,'small','VAT 별도 · 선수금 30%'+(init!=null?' 약 '+init.toLocaleString('ko-KR')+'만원':' 상담 시 확인'));
  btn.onclick=()=>show(v);
 }
 const PAGE=18;
 let all=null;
 const fmtNum=x=>{const n=parseInt(x,10);return isNaN(n)?null:n};
 function filterSummary(){
  const f=form.elements,out=[];
  if(f.manufacturer.value)out.push(f.manufacturer.value);
  const pmin=fmtNum(f.price_min.value),pmax=fmtNum(f.price_max.value);
  if(pmin!=null&&pmax!=null)out.push('월 '+pmin+'~'+pmax+'만원');
  else if(pmax!=null)out.push('월 '+pmax+'만원 이하');
  else if(pmin!=null)out.push('월 '+pmin+'만원 이상');
  if(fmtNum(f.init_max.value)!=null)out.push('선수금 '+fmtNum(f.init_max.value)+'만원 이하');
  if(fmtNum(f.mileage_max.value)!=null)out.push('주행 '+Number(fmtNum(f.mileage_max.value)/10000)+'만km 이하');
  if(fmtNum(f.year_min.value)!=null)out.push(fmtNum(f.year_min.value)+'년 이상');
  if(fmtNum(f.year_max.value)!=null)out.push(fmtNum(f.year_max.value)+'년 이하');
  return out.join(' · ');
 }
 function filtered(){
  const f=form.elements,man=f.manufacturer.value,pmin=fmtNum(f.price_min.value),pmax=fmtNum(f.price_max.value),imax=fmtNum(f.init_max.value),mmax=fmtNum(f.mileage_max.value),ymin=fmtNum(f.year_min.value),ymax=fmtNum(f.year_max.value);
  let list=all.filter(c=>{
   if(man&&c.maker!==man)return false;
   if(pmin!=null&&!(c.price>=pmin))return false;
   if(pmax!=null&&!(c.price<=pmax))return false;
   if(mmax!=null&&!(c.mileage<=mmax))return false;
   if(ymin!=null&&!(c.year>=ymin))return false;
   if(ymax!=null&&!(c.year<=ymax))return false;
   if(imax!=null){const init=initOf(c);if(init==null||init>imax)return false;}
   return true;
  });
  if(sort.value==='price_asc')list.sort((a,b)=>a.price-b.price);
  else if(sort.value==='price_desc')list.sort((a,b)=>b.price-a.price);
  else if(sort.value==='mileage')list.sort((a,b)=>a.mileage-b.mileage);
  else if(sort.value==='year')list.sort((a,b)=>(b.year*100+b.month)-(a.year*100+a.month));
  else list.sort((a,b)=>b.listed-a.listed||(a.id<b.id?1:a.id>b.id?-1:0));
  return list;
 }
 function load(page=1){
  cars.replaceChildren();pages.replaceChildren();
  if(!all)return;
  const list=filtered();
  count.textContent=list.length?'총 '+list.length+'대':'조건에 맞는 매물이 없습니다.';
  if(!list.length){
   const summary=filterSummary();
   showState('empty','원하는 차량 찾아드리기',(summary?'검색 조건: '+summary+'\n':'')+'지금은 조건에 맞는 실제 재고가 없어요. 원하시는 차량을 남겨 주시면 가능한 조건을 찾아 연락드려요.',[
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult(summary||'','find_car_lease');}},
    {label:'필터 초기화',onClick:()=>{form.reset();load();}}
   ]);
   return;
  }
  const total=Math.max(1,Math.ceil(list.length/PAGE));
  const at=Math.min(Math.max(1,page),total);
  list.slice((at-1)*PAGE,at*PAGE).forEach(card);
  for(let i=1;i<=total&&total>1;i++){
   const btn=add(pages,'button',i);btn.disabled=i===at;
   btn.onclick=()=>{window.scrollTo(0,0);load(i)};
  }
 }
 let loading;
 async function boot(){
  count.textContent='매물을 불러오는 중입니다.';
  showState('loading','현대캐피탈 전용 매물을 불러오는 중입니다.','잠시만 기다려 주세요.');
  try{
   const response=await fetch('/lease-data.json',{cache:'no-store'});
   if(!response.ok)throw Error();
   const data=await response.json();
   all=data.cars||[];
   const manufacturer=form.elements.manufacturer;
   if(manufacturer.options.length===1){
    const counts={};for(const c of all)counts[c.maker]=(counts[c.maker]||0)+1;
    for(const [name,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1]))manufacturer.add(new Option(name+' ('+n+')',name));
   }
   load();
  }catch{
   count.textContent='매물을 불러오지 못했습니다.';
   showState('error','매물 연동에 문제가 생겼어요','잠시 후 다시 시도해 주세요. 원하시는 차량을 남겨 주시면 상담으로 안내해 드려요.',[
    {label:'다시 불러오기',onClick:boot},
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>{if(window.hiOpenConsult)window.hiOpenConsult('','find_car_lease');}}
   ]);
  }
 }
 form.onsubmit=e=>{e.preventDefault();load()};
 form.onchange=e=>{if(e.target.tagName==='SELECT')load()};
 form.onreset=()=>setTimeout(()=>load(),0);
 sort.onchange=()=>load();
 boot();
})();

(()=>{
const form=document.querySelector('#find'),list=document.querySelector('#list'),check=document.querySelector('#check'),paging=document.querySelector('#paging');
const campaign=new URLSearchParams();
for(const k of ['utm_source','utm_campaign','utm_medium','utm_content'])if(q.get(k))campaign.set(k,q.get(k));
const page=form?Math.max(1,Math.min(500,parseInt(q.get('page'))||1)):1;
const term=form?(q.get('q')||'').slice(0,35):'';
const amin=form?(q.get('amount_min')||''):'';
const amax=form?(q.get('amount_max')||''):'';
const init=form?(q.get('init')||''):'';
const FILTER_KEYS=['amount_min','amount_max','init'];
function path(p=1,word=term,flt={}){
 const args=new URLSearchParams(campaign);
 if(p>1)args.set('page',p);
 if(word)args.set('q',word);
 for(const k of FILTER_KEYS){const v=flt[k]!==undefined?flt[k]:(q.get(k)||'');if(v)args.set(k,v);}
 return 'cars.html'+(args.size?'?'+args:'');
}
document.querySelectorAll('.stocklink').forEach(a=>a.href=path(1,''));
if(!form)document.querySelector('#browse').href=path();
else{
 const input=form.querySelector('input[name=q]')||form.querySelector('input');
 input.value=term;
 for(const k of FILTER_KEYS){if(form.elements[k])form.elements[k].value=q.get(k)||'';}
 form.onsubmit=e=>{e.preventDefault();const flt={};for(const k of FILTER_KEYS)flt[k]=form.elements[k]?form.elements[k].value:'';location.href=path(1,input.value.trim(),flt)};
 form.onreset=e=>{e.preventDefault();location.href=path(1,'',{amount_min:'',amount_max:'',init:''})};
 document.querySelectorAll('a[href^="index.html"]').forEach(a=>{const u=new URL(a.href);u.search=campaign.toString();a.href=u.href});
}
function el(tag,str,cl){const e=document.createElement(tag);if(str)e.textContent=str;if(cl)e.className=cl;return e}
/* 공통 4종 상태 UI: 로딩 / 실제 재고 없음(원하는 차량 찾아드리기) / 연동 오류 / 입고 대기 */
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
function filterSummary(){
 const f=form?form.elements:null;const out=[];
 if(term)out.push(term);
 if(amin&&amax)out.push('월 '+amin+'~'+amax+'만원');
 else if(amax)out.push('월 '+amax+'만원 이하');
 else if(amin)out.push('월 '+amin+'만원 이상');
 if(init==='zero')out.push('선납금 0원 선택 가능');
 else if(init==='unknown')out.push('초기비용 상담 시 확인');
 return out.join(' · ');
}
function card(c){
 const item=el('article'),img=el('img'),body=el('div');
 img.alt=c.name;img.loading='lazy';img.referrerPolicy='no-referrer';
 img.onerror=()=>img.replaceWith(el('div','사진 준비 중','notice'));
 if(c.image)img.src=c.image;
 item.append(img,body);if(!c.image)img.onerror();
 const price=el('p','월 예상 리스료','cost');
 price.append(el('strong',c.amount?c.amount.toLocaleString('ko-KR')+'원':'별도 문의'));
 const trigger=el('button',c.name,'vehicle-trigger');trigger.setAttribute('aria-haspopup','dialog');
 trigger.onclick=()=>{opener=trigger;history.pushState({vehicleOverlay:c.id},'',location.href);show(c)};
 const heading=el('h3');heading.append(trigger);
 body.append(heading,el('p',c.year+' · '+c.km,'spec'),price,el('p',[c.advance?'선납금 '+c.advance:'',c.months,'VAT 포함 여부 상담 시 확인'].filter(Boolean).join(' · ')));
 return item
}
const modal=el('dialog',null,'vehicle-modal');
modal.setAttribute('aria-labelledby','vehicle-title');
document.body.append(modal);
let active,request,opener;
const closeDetail=()=>{if(history.state?.vehicleOverlay)history.back();else modal.close()};
modal.oncancel=e=>{e.preventDefault();closeDetail()};
modal.onclick=e=>{if(e.target===modal)closeDetail()};
modal.onclose=()=>{request?.abort();document.documentElement.classList.remove('viewing-car');opener?.focus({preventScroll:true})};
window.addEventListener('popstate',()=>{if(modal.open)modal.close();else if(history.state?.vehicleOverlay&&active?.id===history.state.vehicleOverlay)show(active)});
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
  modal.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();render(at+(e.key==='ArrowLeft'?-1:1))}};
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
async function show(c){
 active=c;request?.abort();const controller=request=new AbortController();
 const box=el('div',null,'vehicle-box'),top=el('div',null,'vehicle-top'),close=el('button','×'),grid=el('div',null,'vehicle-grid'),side=el('div',null,'vehicle-side'),title=el('h2',c.name),more=el('div','상세 정보를 불러오고 있어요.','vehicle-more'),bottom=el('div',null,'vehicle-bottom');
 modal.onkeydown=null;title.id='vehicle-title';close.setAttribute('aria-label','상세창 닫기');close.onclick=closeDetail;
 top.append(el('b','차량 상세정보'),close);more.setAttribute('aria-live','polite');
 const amount=el('div','월 예상 리스료','vehicle-amount');amount.append(el('strong',c.amount?c.amount.toLocaleString('ko-KR')+'원':'별도 문의'));
 side.append(title,el('p',c.year+' · '+c.km),amount,el('p',[c.advance?'선납금 '+c.advance:'',c.months].filter(Boolean).join(' · ')));
 grid.append(c.image?gallery([c.image],c.name):el('div','사진 준비 중'),side);
 bottom.append(el('small','매물번호 '+c.id),(()=>{const actions=el('div',null,'vehicle-actions');const kakao=window.hiKakaoButton?window.hiKakaoButton('vehicle_detail','카카오톡 상담하기','vehicle-kakao'):null;if(kakao)actions.append(kakao);actions.append(consultation(c));return actions})());box.append(top,grid,more,bottom);modal.replaceChildren(box);
 if(!modal.open){document.documentElement.classList.add('viewing-car');modal.showModal()}modal.scrollTop=0;close.focus({preventScroll:true});
 if(window.hiTrackVehicleView)window.hiTrackVehicleView(c.name,'car_detail');
 const timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const res=await fetch('https://hilease-consultation.blackpetal131072.chatgpt.site/api/vehicle?id='+encodeURIComponent(c.id),{signal:controller.signal});
  if(!res.ok)throw Error();
  const d=await res.json();if(request!==controller||!modal.open)return;
  if(d.id!==c.id||!d.photos?.length)throw Error();
  title.textContent=d.name;
  // Keep the list image until a public detail image has loaded.
  const initial=grid.firstChild;
  const probe=new Image();
  probe.onload=async()=>{
   if(request!==controller||!modal.open)return;
   const available=await Promise.all(d.photos.slice(1).map(src=>new Promise(resolve=>{
    const pic=new Image();pic.onload=()=>resolve(src);pic.onerror=()=>resolve(null);
    const timer=setTimeout(()=>resolve(null),8500);
    pic.addEventListener('load',()=>clearTimeout(timer));pic.addEventListener('error',()=>clearTimeout(timer));pic.src=src;
   })));
   if(request===controller&&modal.open)initial.replaceWith(gallery([probe.src,...available.filter(Boolean)],d.name));
  };
  probe.src=d.photos[0];
  if(d.price)side.append(el('div','차량 가격  '+d.price+'만원','cash-price'));
  const dl=el('dl');for(const [label,value] of Object.entries(d.specs)){const pair=el('div');pair.append(el('dt',label),el('dd',value));dl.append(pair)}
  more.replaceChildren(el('h3','차량 정보'),dl);
  if(d.options.length){const opts=el('ul');for(const opt of d.options)opts.append(el('li',opt));more.append(el('h3','차량 옵션'),opts)}
  more.append(el('p',(form?'내차고에 등록된 정보입니다. ':'')+'판매 여부와 실제 계약 조건은 상담 시 확인해 주세요.'));
  if(d.terms)side.append(el('p',d.terms.replaceAll('/',' · ').replace('10만km','\n10만km').replace('*개인','\n* 개인'),'vehicle-terms'));
 }catch{
  if(request!==controller||!modal.open)return;
  const retry=el('button','다시 불러오기');retry.onclick=()=>show(c);
  more.replaceChildren(el('p','상세 정보를 불러오지 못해 목록 정보만 표시합니다. 판매 여부는 상담 시 확인해 주세요.'),retry)
 }finally{clearTimeout(timeout)}
}

function askWish(summary){
 if(!window.hiOpenConsult)return;
 window.hiOpenConsult((term||summary||'').slice(0,60),'find_car_cars');
}
const PAGE_SIZE=20;
const FILTERED=!!(amin||amax||init);
const API='https://hilease-consultation.blackpetal131072.chatgpt.site/api/inventory';
async function fetchPage(p){
 const u=new URL(API);
 if(form)u.searchParams.set('category','go-lease');
 u.searchParams.set('page',p);if(term)u.searchParams.set('q',term);
 const resp=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(16000)});
 if(resp.status===400){const e=new Error('badquery');e.code=400;throw e}
 if(!resp.ok)throw Error(String(resp.status));
 const data=await resp.json();
 if(!Array.isArray(data.cars)||data.page!==p)throw Error('bad');
 return data;
}
function passFilter(c){
 const amt=c.amount;
 if(amin&&!(amt!=null&&amt>=Number(amin)*10000))return false;
 if(amax&&!(amt!=null&&amt<=Number(amax)*10000))return false;
 const adv=String(c.advance||'');
 if(init==='zero'&&!/0\s*원/.test(adv))return false;
 if(init==='unknown'&&adv.trim()!=='')return false;
 return true;
}
function checkedLabel(ts){
 try{return '내차고 확인 '+new Date(ts).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' (한국 시간)'}catch(e){return ''}
}
function renderLocal(rows,pageNo){
 const total=Math.max(1,Math.ceil(rows.length/PAGE_SIZE)),at=Math.min(Math.max(1,pageNo),total);
 list.replaceChildren(...rows.slice((at-1)*PAGE_SIZE,at*PAGE_SIZE).map(card));
 paging.replaceChildren();
 if(total>1){
  for(let n=1;n<=total;n++){
   const b=el('button',String(n));b.type='button';b.setAttribute('aria-label',n+'페이지');
   if(n===at){b.setAttribute('aria-current','page');b.disabled=true;}
   b.onclick=()=>{const u=new URL(location.href);if(n>1)u.searchParams.set('page',n);else u.searchParams.delete('page');history.pushState(null,'',u.href);renderLocal(rows,n);window.scrollTo(0,0);};
   paging.append(b);
  }
 }
 return at;
}
async function refreshFiltered(){
 busy=true;list.setAttribute('aria-busy','true');paging.replaceChildren();
 list.replaceChildren(stateBox('loading','내차고 매물을 불러오는 중입니다.','월 납입금·초기비용 조건에 맞는 매물을 찾고 있어요.'));
 try{
  const first=await fetchPage(1);
  const totalPages=first.pages||(first.next?2:1);
  let all=first.cars.slice();
  for(let p=2;p<=totalPages;p++){const d=await fetchPage(p);all=all.concat(d.cars);}
  const rows=all.filter(passFilter);
  check.textContent=checkedLabel(first.checked)+' · 조건에 맞는 '+rows.length+'대';
  if(!rows.length){
   const summary=filterSummary();
   list.replaceChildren(stateBox('empty','원하는 차량 찾아드리기',(summary?'검색 조건: '+summary+'\n':'')+'지금은 조건에 맞는 실제 재고가 없어요. 원하시는 차량명을 그대로 남겨 주시면 가능한 조건을 찾아 연락드려요.',[
    {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>askWish(summary)},
    {label:'검색 초기화',onClick:()=>{location.href=path(1,'',{amount_min:'',amount_max:'',init:''});}}
   ]));
   return;
  }
  renderLocal(rows,page);
 }catch(e){
  check.textContent='';
  if(e&&e.code===400){list.replaceChildren(el('div','차량명은 한글, 영문, 숫자 위주로 입력해 주세요.','notice'));return;}
  list.replaceChildren(stateBox('error','매물 연동에 문제가 생겼어요','잠시 후 다시 시도해 주세요. 원하시는 차량을 남겨 주시면 상담으로 안내해 드려요.',[
   {label:'다시 불러오기',onClick:refreshFiltered},
   {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>askWish(filterSummary())}
  ]));
 }finally{busy=false;list.removeAttribute('aria-busy');}
}

function pick(cars){
 const result=[],sorted=cars.slice().sort((a,b)=>(a.amount||Infinity)-(b.amount||Infinity));
 for(const pattern of [/(^|[^H])EV|아이오닉|전기/i,/하이브리드|HEV/i,/모닝|레이 |캐스퍼|스파크/,/카니발|팰리세이드|쏘렌토|티볼리/,/제네시스/,/현대|기아/]){
 const choice=sorted.find(c=>pattern.test(c.name)&&!result.includes(c));if(choice)result.push(choice)}
 return [...new Set([...result,...sorted])].slice(0,6)
}
let until=0,busy=false;
async function refresh(){
 if(FILTERED)return refreshFiltered();
 if(busy)return;busy=true;
 check.textContent='';paging?.replaceChildren();list.setAttribute('aria-busy','true');
 list.replaceChildren(stateBox('loading',form?'내차고 매물을 불러오는 중입니다.':'추천 매물을 불러오는 중입니다.','잠시만 기다려 주세요.'));
 try{
 const u=new URL(API);
 if(form)u.searchParams.set('category','go-lease');
 u.searchParams.set('page',page);if(term)u.searchParams.set('q',term);
 const resp=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(16000)});
 if(resp.status===400){list.replaceChildren(el('div','차량명은 한글, 영문, 숫자 위주로 입력해 주세요.','notice'));return}
 if(!resp.ok)throw Error();
 const data=await resp.json();
 if(!Array.isArray(data.cars)||data.page!==page)throw Error();
 const rows=form?data.cars:pick(data.cars);
 list.replaceChildren(...rows.map(card));
 if(!rows.length&&form){
  list.replaceChildren(stateBox('empty','원하는 차량 찾아드리기',(term?'검색어: '+term+'\n':'')+'지금은 조건에 맞는 실제 재고가 없어요. 원하시는 차량명을 그대로 남겨 주시면 가능한 조건을 찾아 연락드려요.',[
   {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>askWish('')},
   {label:'검색 초기화',onClick:()=>{location.href=path(1,'',{amount_min:'',amount_max:'',init:''});}}
  ]));
  check.textContent=checkedLabel(data.checked);
  return;
 }
 if(!rows.length){
  list.append(el('div',term?'검색 결과가 없습니다. 다른 차종을 검색해 주세요.':'표시할 매물이 없습니다.','notice'));
 }
 check.textContent=(form?'내차고 확인 ':'매물 확인 ')+new Date(data.checked).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' (한국 시간)';
 if(paging){
 const total=data.pages||page+Number(data.next);
 const go=(p,title)=>{
  const a=el('a',title);a.href=path(p);
  if(p===page)a.setAttribute('aria-current','page');
  if(title===String(p))a.setAttribute('aria-label',p+'페이지');
  paging.append(a)
 };
 if(page>1)go(page-1,'이전');
 if(rows.length||page>1)for(let n=1;n<=total;n++)go(n,String(n));
 if(page<total)go(page+1,'다음');
 }
 until=Date.now()+Math.max(15000,Math.min(300000,data.checked+300000-Date.now()))
 }catch{
 list.replaceChildren(stateBox('error','매물 연동에 문제가 생겼어요','잠시 후 다시 시도해 주세요. 원하시는 차량을 남겨 주시면 상담으로 안내해 드려요.',[
  {label:'다시 불러오기',onClick:refresh},
  {label:'원하는 차량 상담받기',kind:'primary',onClick:()=>askWish(filterSummary())}
 ]));
 until=Date.now()+60000
 }finally{busy=false;list.removeAttribute('aria-busy')}
}
refresh();
const recheck=()=>{if(!FILTERED&&!modal.open&&!document.hidden&&Date.now()>=until)refresh()};
setInterval(recheck,15000);document.addEventListener('visibilitychange',recheck);window.addEventListener('pageshow',recheck);
})();

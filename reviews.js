(()=>{
const api='https://hilease-consultation.hi-lease.chatgpt.site/api/reviews?v=3';
const get=id=>document.getElementById(id),form=get('find'),box=get('stories'),info=get('result'),pager=get('paging'),dialog=get('reader'),body=get('articleBody'),input=form.querySelector('input');
const el=(tag,txt='')=>{let e=document.createElement(tag);e.textContent=txt;return e};
/* 실제 후기 본문에서 확인되는 상황 태그만 부여 (가짜 후기/추정 태그 없음) */
const TAGS=['전체','저신용','개인회생','일용직','주부/EV','법인/사업자'];
const REVIEW_TAGS={
 '46151':['저신용'],
 '46795':['주부/EV'],'46787':['주부/EV'],'46769':['주부/EV'],'46768':['주부/EV','법인/사업자'],'46487':['주부/EV'],'46478':['주부/EV'],'46464':['주부/EV'],'46297':['주부/EV'],'46260':['주부/EV'],'46258':['주부/EV'],'46257':['주부/EV'],'46242':['주부/EV'],'46186':['주부/EV'],'46127':['주부/EV'],
 '46808':['법인/사업자'],'46785':['법인/사업자'],'46506':['법인/사업자'],'46500':['법인/사업자'],'46439':['법인/사업자'],'46416':['법인/사업자'],'46403':['법인/사업자'],'46379':['법인/사업자'],'46345':['법인/사업자'],'46301':['법인/사업자'],'46152':['법인/사업자'],'46133':['법인/사업자'],'46237':['법인/사업자']
};
const CAMPAIGN_TAG={nightshift_01:'저신용',office_01:'개인회생',housewife_01:'주부/EV'};
const tagsOf=id=>REVIEW_TAGS[String(id)]||[];
const chips=el('div');chips.className='tagchips';chips.id='tagchips';chips.style.display='none';chips.setAttribute('role','group');chips.setAttribute('aria-label','고객 상황별 후기 분류');
const note=el('p');note.className='review-note';note.id='tagnote';note.hidden=true;
form.after(chips,note);
let items=[],loaded=false,selected='',version=0;
function state(){return new URLSearchParams(location.search)}
function path(changes){
 const u=new URL(location.href);
 for(const [key,val] of Object.entries(changes))if(val)u.searchParams.set(key,val);else u.searchParams.delete(key);
 return u.href
}
function go(link,inside=false){
 history.pushState({inside},'',link);show();
 if(!inside)window.scrollTo(0,0);
}
function navigate(a,inside=false){
 a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();go(a.href,inside)}
}
function retry(dest,fn){
 const b=el('button','다시 불러오기');b.onclick=fn;dest.append(b);
}
function photo(url,title){
 const image=el('img');image.alt=title+' 출고 사진';image.referrerPolicy='no-referrer';
 image.loading='lazy';image.onerror=()=>{const no=el('div','내차고 출고 기록');no.className='noImage';image.replaceWith(no)};
 if(url)image.src=url;
 return image;
}
async function fetchData(id=''){
 const r=await fetch(api+(id?'&id='+encodeURIComponent(id):''),{signal:AbortSignal.timeout(28000),cache:'no-store'});
 if(!r.ok)throw Error(String(r.status));
 return await r.json()
}
const normal=s=>s.toLowerCase().replace(/[\s-]/g,'');
function renderChips(activeTag){
 chips.replaceChildren();chips.style.display='none';
}
function render(){
 const params=state(),term=params.get('q')||'',activeTag='';
 input.value=term;
 const campaign=params.get('utm_campaign')||'';
 const wanted=CAMPAIGN_TAG[campaign]||'';
 renderChips(activeTag);
 let results=items.filter(i=>normal(i.title+' '+i.date).includes(normal(term)));
 if(activeTag)results=results.filter(i=>tagsOf(i.id).includes(activeTag));
 if(!activeTag&&wanted){
  const matchCount=results.filter(i=>tagsOf(i.id).includes(wanted)).length;
  results=results.slice().sort((a,b)=>(+tagsOf(b.id).includes(wanted))-(+tagsOf(a.id).includes(wanted)));
  note.textContent='';
 }else if(activeTag){
  note.textContent=activeTag==='개인회생'||activeTag==='일용직'?(results.length?'‘'+activeTag+'’ 상황으로 확인된 공개 후기입니다.':'‘'+activeTag+'’ 상황의 공개 후기는 아직 없어요.'):('‘'+activeTag+'’ 상황으로 확인된 공개 후기입니다.');
 }else{
  note.textContent='';
 }
 note.hidden=!note.textContent;
 const total=Math.ceil(results.length/12);
 const page=Math.max(1,Math.min(total,parseInt(params.get('page'))||1));
 info.textContent=results.length?(term||activeTag?'검색 결과 ':'전체 ')+results.length+'건':(activeTag?'‘'+activeTag+'’ 상황의 공개 후기는 아직 없어요.':'검색 결과가 없습니다. 다른 차명이나 제목을 입력해 주세요.');
 box.replaceChildren();pager.replaceChildren();
 for(const item of results.slice((page-1)*12,page*12)){
  const a=el('a');a.href=path({id:item.id});navigate(a,true);
  if(item.photo)a.append(photo(item.photo,item.title));
  a.append(el('h3',item.title));
  a.append(el('div',[item.date,'후기 보기'].filter(Boolean).join(' · ')));box.append(a)
 }
 for(let n=1;n<=total&&total>1;n++){
  const a=el('a',n);a.href=path({page:n>1?n:'',id:''});a.setAttribute('aria-label',n+' 페이지');
  if(n===page)a.setAttribute('aria-current','page');navigate(a);pager.append(a)
 }
}
async function openReview(id){
 selected=id;const key=++version;
 const item=items.find(v=>v.id===id);
 get('storyTitle').textContent=item?.title||'출고 후기';get('storyDate').textContent=item?.date||'';
 body.replaceChildren(el('p','후기를 불러오고 있어요.'));
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 if(window.hiSendEvent)window.hiSendEvent('ReviewView',{reviewId:String(id),triggerLocation:'reviews_detail'});
 try{
  const data=await fetchData(id);
  if(key!==version)return;
  get('storyTitle').textContent=data.title;get('storyDate').textContent=data.date;
  body.replaceChildren();
  for(const url of data.photos||[data.photo].filter(Boolean))body.append(photo(url,data.title));
  if(data.body)body.append(el('p',data.body));
  if(!body.children.length)body.append(el('p','등록된 본문이 없습니다.'));
 }catch(e){
  if(key!==version)return;
  body.textContent=e.message==='404'?'현재 공개된 목록에 없는 후기입니다.':'후기를 불러오지 못했습니다. ';
  if(e.message!=='404')retry(body,()=>openReview(id))
 }
}
function show(){
 const id=state().get('id');
 if(!id){
  version++;selected='';if(dialog.open)dialog.close();
  if(loaded)render();
 }else if(selected!==id)openReview(id)
}
function close(){
 if(history.state?.inside)history.back();
 else{history.replaceState(null,'',path({id:''}));show()}
}
dialog.oncancel=e=>{e.preventDefault();close()};
get('backReviews').onclick=get('closeReview').onclick=close;
window.addEventListener('popstate',show);
form.onsubmit=e=>{e.preventDefault();go(path({q:input.value.trim(),page:'',id:''}))};
form.onreset=e=>{e.preventDefault();go(path({q:'',page:'',id:''}))};
async function start(){
 info.textContent='후기를 불러오고 있어요.';
 try{items=(await fetchData()).items;loaded=true;render()}
 catch{info.textContent='후기 목록을 불러오지 못했습니다. ';retry(info,start)}
}
show();start();
})();

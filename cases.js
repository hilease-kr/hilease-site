(()=>{
 const gallery=document.querySelector('#cases .gallery');
 const base=document.querySelector('#cases a.all').href;
 /* 실제 후기 본문에서 확인되는 상황 태그만 부여 (가짜 후기/추정 태그 없음) */
 const REVIEW_TAGS={
  '46151':['저신용'],
  '46795':['주부/EV'],'46787':['주부/EV'],'46769':['주부/EV'],'46768':['주부/EV','법인/사업자'],'46487':['주부/EV'],'46478':['주부/EV'],'46464':['주부/EV'],'46297':['주부/EV'],'46260':['주부/EV'],'46258':['주부/EV'],'46257':['주부/EV'],'46242':['주부/EV'],'46186':['주부/EV'],'46127':['주부/EV'],
  '46808':['법인/사업자'],'46785':['법인/사업자'],'46506':['법인/사업자'],'46500':['법인/사업자'],'46439':['법인/사업자'],'46416':['법인/사업자'],'46403':['법인/사업자'],'46379':['법인/사업자'],'46345':['법인/사업자'],'46301':['법인/사업자'],'46152':['법인/사업자'],'46133':['법인/사업자'],'46237':['법인/사업자']
 };
 const CAMPAIGN_TAG={nightshift_01:'저신용',office_01:'개인회생',housewife_01:'주부/EV'};
 const tagsOf=id=>REVIEW_TAGS[String(id)]||[];
 let items=[];
 function shuffle(arr){
  const a=arr.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}
  return a;
 }
 function makeCard(item){
  const a=document.createElement('a'),img=new Image(),title=document.createElement('h3'),meta=document.createElement('div');
  const url=new URL(base);url.searchParams.set('id',item.id);a.href=url;
  const caption=/내\s*차\s*(?:고|go)/i.test(item.title)?'고객 출고 후기':item.title;
  img.alt=caption;img.referrerPolicy='no-referrer';img.src=item.photo;
  title.textContent=caption;
  meta.append(document.createTextNode([item.date,'후기 보기'].filter(Boolean).join(' · ')));
  a.append(img,title,meta);return a;
 }
 function render(){
  const pool=items.slice(),chosen=[];
  const campaign=new URLSearchParams(location.search).get('utm_campaign')||'';
  const wanted=CAMPAIGN_TAG[campaign];
  if(wanted){
   const match=shuffle(pool.filter(item=>tagsOf(item.id).includes(wanted)));
   for(const item of match){if(chosen.length>=4)break;chosen.push(item);pool.splice(pool.indexOf(item),1);}
  }
  while(chosen.length<4&&pool.length){
   const [item]=pool.splice(Math.floor(Math.random()*pool.length),1);
   chosen.push(item);
  }
  gallery.replaceChildren(...chosen.map(makeCard));
 }
 async function load(){
  try{
   const r=await fetch('https://hilease-consultation.blackpetal131072.chatgpt.site/api/reviews?v=3',{signal:AbortSignal.timeout(18000)});
   if(!r.ok)throw Error();
   items=(await r.json()).items.filter(item=>item.photo);
   if(!items.length)throw Error();
   render();
  }catch{
   const retry=document.createElement('button');retry.textContent='출고 사례 다시 불러오기';retry.onclick=load;gallery.replaceChildren(retry);
  }
 }
 window.addEventListener('pageshow',e=>{if(e.persisted&&items.length)render()});
 load();
})();

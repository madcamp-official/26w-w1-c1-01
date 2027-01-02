
'use strict';
const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>[...root.querySelectorAll(s)];
const paths = {
 suggestions:'<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8m-8 4h5"/>',
 pencil:'<path d="m15 5 4 4M4 20l1-5L17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L9 19Z"/>',
 vote:'<path d="M7 10H3v11h4zM7 10l5-7c1-1 3 0 3 2l-1 4h5a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 2H7"/>',
 eye:'<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
 find:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 motion:'<path d="M10 4v16l11-8ZM2 8h4M1 12h5M3 16h3"/>',
 document:'<path d="M7 3h10l3 3v14H4V3ZM8 9h6m-6 4h8m-8 4h5"/>',
 duplicate:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16H3V3h13v1"/>',
 game:'<path d="M8 5h8q4 0 5 6l1 6q0 5-5 1l-2-2H9l-2 2q-5 4-5-1l1-6q1-6 5-6Z"/><path d="M6 11h4M8 9v4m7-1h.2M18 10h.2"/>',
 ui:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 10h18M10 10v11"/>',
 design:'<path d="M12 3a9 9 0 0 0 0 18c3.3 0 3-2.3 2.4-3.5-.8-1.6.2-3 2.1-3h1.8c5.1 0 3.5-11.5-6.3-11.5Z"/><path stroke-width="3" d="M7 12h.1M10 8h.1m4.4 0h.1m3 3h.1"/>',
 code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18"/>',
 bookmark:'<path d="M5.2 5a2 2 0 0 1 2-2h9.6a2 2 0 0 1 2 2v16L12 16.6 5.2 21Z"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 check:'<path d="m4 12 5 5 11-11"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 sun:'<circle cx="12" cy="12" r="4.6"/><path d="M12 1v2.2M12 21v2m-11-11h2m18 0h2M4.3 4.3l1.5 1.5m12.4 12.4 1.5 1.5m0-15.4-1.5 1.5M5.8 18.2l-1.5 1.5"/>',
 reset:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>'
 ,profile:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>'
};
function icon(name,size=21){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function escapeHtml(text) {
 return String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
const pages={
 find:['홈','원하는 모습을 검색하고 AI에게 건넬 프롬프트를 만들어 보세요.',[]],
 suggestions:['건의함'],
 applied:['반영된 건의'],
 saved:['북마크','다시 보고 싶은 용어를 모아 두는 곳이에요.',[]]
};
let categories=[],terms=[],saved=new Set(),done=new Set();
const cardColors=['mint','lilac','butter','sky','pink','peach','butter','mint','lilac','peach','sky','pink'];

async function loadCatalog(){
 let sections,items;
 try{
  [sections,items]=await Promise.all([api('/categories'),api('/terms')]);
  if(!sections.length || !items.length)throw Error('Empty catalog');
 }catch{
  // Only the standalone preview needs the local seed data.
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='data/terms.js?v=5';
   script.onload=resolve;
   script.onerror=reject;
   document.head.append(script);
  });
  sections=Object.entries(catalogPages).map(([slug,[name,description,groups]])=>({slug,name,description,groups}));
  items=termGroups.flatMap(({page,visual=false,items})=>items.map(item=>({...item,page,visual})));
 }
 categories=sections.map(section=>section.slug);
 for(const {slug,name,description,groups} of sections)pages[slug]=[name,description,groups];
 pages.saved[2]=sections.map(section=>section.name);
 setCatalogTerms(items);
}
function setCatalogTerms(items){
 const colors=new Map();
 terms=items.map(item=>{
  const key=item.page+'-'+item.visual;
  const index=colors.get(key)||0;
  colors.set(key,index+1);
  const extra=item.extra??(item.visual?item.cue:'');
  const keywords=[item.ko,item.en,extra,item.cue,item.desc].join(' ');
  return {...item,color:cardColors[index%cardColors.length],extra,keywords};
 });
}
let page='ui',filter=-1,noticeTimer;
const grid=$('.grid'), dialog=$('#popup');
function notify(text){
 const note=$('#notice');
 note.textContent=text;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>note.textContent='',2100);
}
function progress(){
 const all=terms.filter(t=>page==='saved'?saved.has(t.id):t.page===page);
 const count=all.filter(t=>done.has(t.id)).length;
 $('#progress').innerHTML=all.length?`<span class="meter"><i style="width:${100*count/all.length}%"></i></span><span><b>${count} / ${all.length}</b> 체험 완료</span>`:'';
}
function mark(t,card){
 if(done.has(t.id))return;
 done.add(t.id);persist('/progress/'+encodeURIComponent(t.id),'PUT');progress();badge(card,t);
}
function badge(card,t){
 $('.done',card).innerHTML=done.has(t.id)?icon('check',16)+'체험 완료':'';
}
function popup(title,desc,ok,action){
 dialog.setAttribute('aria-labelledby','dialog-title');
 dialog.innerHTML=`<h2 id="dialog-title">${title}</h2><p>${desc}</p><div class="confirm">${action?'<button>취소</button>':''}<button>${ok}</button></div>`;
 $('.confirm',dialog).firstElementChild.onclick=()=>dialog.close();
 $('.confirm',dialog).lastElementChild.onclick=()=>{dialog.close();action?.()};
 dialog.showModal();
}
function showCredits(card,t){
 $('.term-credit',card)?.remove();
 if(t.suggestedBy?.length){
  const credit=document.createElement('div');
  credit.className='term-credit';
  credit.innerHTML=icon('suggestions',16);
  const names=new Map();
  for(const name of t.suggestedBy)names.set(name,(names.get(name)||0)+1);
  credit.append('건의 · '+[...names].map(([name,n])=>n>1?`${name} (${n}명)`:name).join(', '));
  $('.copy',card).append(credit);
 }
}
async function refreshCredits(){
 try{
  const latest=await api('/terms');
  setCatalogTerms(latest);
  for(const t of terms){
   const card=document.getElementById('term-'+t.id);
   if(card)showCredits(card,t);
  }
 }catch{ /* Keep the current catalog available while offline. */ }
}
function makeCard(t){
 const card=document.createElement('article');
 card.className=t.color;
 if(t.visual)card.classList.add('visual','visual-'+t.id);card.id='term-'+t.id;card.tabIndex=-1;card.setAttribute('aria-labelledby','title-'+t.id);
 card.innerHTML=`<div class="stage"><span class="done"></span><div class="demo ${escapeHtml(t.page)}"></div></div><div class="copy"><div class="title"><h2 id="title-${escapeHtml(t.id)}">${escapeHtml(t.ko)}<small lang="en">${escapeHtml(t.en)}</small></h2><button class="save" aria-label="${escapeHtml(t.ko)} 북마크" aria-pressed="${saved.has(t.id)}">${icon('bookmark',23)}</button></div><p>${escapeHtml(t.desc)}</p></div>`;
 showCredits(card,t);
 $('.save',card).onclick=e=>{
  const was=saved.has(t.id);
  if(was)saved.delete(t.id);else saved.add(t.id);
  e.currentTarget.setAttribute('aria-pressed',!was);
  notify(was?`${t.ko} 항목을 북마크에서 뺐어요.`:`${t.ko} 항목을 북마크에 담았어요.`);
  persist('/bookmarks/'+encodeURIComponent(t.id),was?'DELETE':'PUT');
  if(page==='saved'){card.remove();progress();if(!grid.children.length)renderGrid()}
 };
 if(t.page==='game'){card.classList.add('game-card');$('.title',card).insertBefore($('.done',card),$('.save',card))}
 badge(card,t);
 demo($('.demo',card),{...t,ko:escapeHtml(t.ko)},()=>mark(t,card));
 promptButtons(t,card);
 return card;
}
function renderGrid(){
 if(page==='find'){discoverList();return}
 grid.classList.remove('explore-grid');
 const list=terms.filter(t=>page==='saved'?saved.has(t.id)&&(filter<0||t.page===categories[filter]):t.page===page&&(filter<0||t.group===filter));
 grid.classList.toggle('has-game',list.some(t=>t.page==='game'));
 grid.replaceChildren(...list.map(makeCard));
 if(!list.length){
  grid.innerHTML=`<div class="empty">${icon('bookmark',36)}<b>아직 저장한 용어가 없어요.</b><p>용어 이름 옆의 북마크 아이콘을 눌러 담아 보세요.</p><button class="play mint">용어 둘러보기</button></div>`;
  $('.empty button').onclick=()=>navigate(categories[filter]||'ui');
 }
 progress();updatePicks();
}
function render(boardState){
 const board=page==='suggestions'||page==='applied';
 document.body.classList.toggle('finding',page==='find');
 $('#catalogView').hidden=board;
 $('#suggestionBoard').hidden=!board;
 $('#reset').hidden=board;
 $('#more').hidden=true;
 const [title,description,groups]=pages[page];
 $$('nav button,#saved').forEach(b=>{
  const selected=b.dataset.page===(board?'suggestions':page);
  b.classList.toggle('active',selected);b.setAttribute('aria-pressed',selected);
 });
 document.title=title+' · 용어블록';
 if(board){
  grid.replaceChildren();
  suggestions.enter(boardState);
  return;
 }
 $('#catalogView h1').innerHTML=page==='find'?'이런 건 <strong>뭐라고</strong> 부르지?':page==='saved'?'내 <strong>북마크</strong>':`${escapeHtml(title)} 용어 <strong>놀이터</strong>`;
 $('#intro').textContent=description;
 $('.hero img').src=page==='game'?'assets/images/play-game.svg':'assets/images/play.svg';
 $('#filters').innerHTML=['전체',...groups].map((s,i)=>`<button class="${filter===i-1?'active':''}" aria-pressed="${filter===i-1}">${escapeHtml(s)}</button>`).join('');
 $$('#filters button').forEach((b,i)=>b.onclick=()=>{
  filter=i-1;
  $$('#filters button').forEach(el=>{el.setAttribute('aria-pressed',el===b);el.classList.toggle('active',el===b)});
  renderGrid();
 });
 renderGrid();
}
function navigate(next,push=true,restore=history.state){
 if(push&&!$('#suggestionBoard').hidden&&next!==page){
  // Preserve the outgoing tab's own filters before navigating to a block.
  history.replaceState({...history.state,scroll:window.scrollY},'');
 }
 if(!suggestions.close()){
  if(!push)history.pushState(null,'','#'+page);
  return;
 }
 if((page==='suggestions'||page==='applied')&&!['suggestions','applied'].includes(next))refreshCredits();
 page=Object.hasOwn(pages,next)?next:'find';filter=-1;limit=12;
 if(page==='find')discovery().value='';
 const hash=page==='find'?'#home':'#'+page;
 if(push&&location.hash!==hash)history.pushState(null,'',hash);
 render(push?null:restore);window.scrollTo(0,0);
}
function bindNavigation(){
 $('nav').innerHTML=[...categories,'suggestions'].map(key=>`<button data-page="${escapeHtml(key)}">${icon(key)}${escapeHtml(pages[key][0])}</button>`).join('');
 $('#saved').dataset.page='saved';
 $$('nav button,#saved').forEach(b=>b.onclick=()=>navigate(b.dataset.page));
 $('.brand').onclick=e=>{e.preventDefault();navigate('find')};
 window.addEventListener('hashchange',()=>{
  const hash=location.hash.slice(1);
  navigate(hash==='home'||hash===''?'find':hash,false);
 });
 $('#reset').onclick=()=>popup('체험 기록을 초기화할까요?','모든 분야의 체험 완료 표시가 사라져요. 북마크는 그대로 유지돼요.','초기화',()=>{done.clear();persist('/progress','DELETE');renderGrid();notify('체험 기록을 초기화했어요.')});
 initDiscovery();
 suggestions.init();
}
for(const d of [dialog,$('#writer'),$('#suggestionDialog')])d.onclick=e=>{
 if(e.target!==d)return;
 const r=d.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){
  if(d.id==='suggestionDialog')suggestions.close();
  else d.close();
 }
};


function demo(box,t,complete){
 if(t.visual)return visualDemo(box,t,complete);
 if(t.page==='game')return gameDemo(box,t,complete);
 const find=s=>$(s,box),all=s=>$$(s,box);
 const show=html=>box.innerHTML=html;
 const stack=html=>show(`<div class="stack">${html}</div>`);
 const output=()=>find('output');
 function slider(min,max,start,update){
  const el=find('input');el.min=min;el.max=max;el.value=start;
  function refresh(){
   el.style.setProperty('--val',`${100*(el.value-min)/(max-min)}%`);update(+el.value);
  }
  el.oninput=()=>{refresh();complete()};refresh();
 }
 function segmented(items,display,initial=0,tabs=false){
  stack(`<div class="seg" ${tabs?'role="tablist"':''}>${items.map(x=>`<button ${tabs?'role="tab"':''}>${x}</button>`).join('')}</div><output ${tabs?'role="tabpanel"':''}></output>`);
  function choose(i){
   all('button').forEach((b,j)=>b.setAttribute(tabs?'aria-selected':'aria-pressed',i===j));
   output().innerHTML=display(i);
  }
  all('button').forEach((b,i)=>{
   b.onclick=()=>{choose(i);complete()};
   b.onkeydown=e=>{
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
     const next=all('button')[(i+(e.key==='ArrowRight'?1:-1)+items.length)%items.length];
     next.focus();next.click();
    }
   };
  });
  choose(initial);
 }
 function stepper(start,min,max,format,label=t.ko){
  stack(`<output></output><div class="num"><button aria-label="${label} 줄이기">−</button><b></b><button aria-label="${label} 늘리기">+</button></div>`);
  let value=start;
  function refresh(){
   find('.num b').textContent=value;
   all('button')[0].disabled=value<=min;all('button')[1].disabled=value>=max;
   output().innerHTML=format(value);
  }
  all('button').forEach((b,i)=>b.onclick=()=>{value+=i?1:-1;refresh();complete()});refresh();
 }
 const range=`<input type="range" aria-label="${t.ko} 조절">`;
 switch(t.id){
 case 'button':{
  show(`<button class="push">눌러 보세요<svg class="rays" aria-hidden="true" width="34" height="32" viewBox="0 0 34 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 13 8 3m6 14 9-10m-3 18 10-3"/></svg></button><output class="readout"></output>`);
  let n=0;
  find('button').onclick=()=>{output().textContent=`${++n}번 눌렀어요!`;complete()};
  break;
 }
 case 'toggle':
 case 'boolean':{
  show(`<button class="switch" role="switch" aria-label="${t.id==='toggle'?'설정':'논리값'}" aria-checked="true"><span></span></button><output class="readout"></output>`);
  const toggle=find('button');
  let on=true;
  function switchState(){
   toggle.setAttribute('aria-checked',on);
   output().textContent=t.id==='toggle'?(on?'켜짐':'꺼짐'):(on?'true (참)':'false (거짓)');
  }
  if(t.id==='boolean')switchState();
  toggle.onclick=()=>{on=!on;switchState();complete()};break;
 }
 case 'slider':
  show(`<div class="slider">${icon('sun',21)}${range}${icon('sun',34)}</div><output class="readout"></output>`);
  find('input').setAttribute('aria-label','밝기');
  slider(0,100,60,v=>{
   box.parentElement.style.background=`hsl(46 100% ${78+v*.2}%)`;
   find('input').setAttribute('aria-valuetext',v+'%');
  });
  find('input').addEventListener('input',e=>output().textContent=`밝기 ${e.target.value}%`);
  break;
 case 'checkbox':
 case 'radio':
  show(`<div class="options">${['이메일 알림','문자 알림'].map((x,i)=>`<label><input type="${t.id}" name="${t.id}" ${i===0?'checked':''}>${x}</label>`).join('')}</div>`);
  box.onchange=complete;break;
 case 'dropdown':
  show(`<label class="select"><select aria-label="과일 선택"><option disabled selected>과일 선택</option><option>사과</option><option>바나나</option><option>포도</option></select>${icon('down',19)}</label>`);
  find('select').onchange=complete;break;
 case 'text':
  show('<input type="text" class="field" aria-label="닉네임" maxlength="12" placeholder="닉네임을 입력하세요"><output class="readout"></output>');
  find('input').oninput=e=>{output().textContent=e.target.value.length+' / 12';complete()};break;
 case 'tip':{
  show('<div class="tip">무료 배송<button aria-describedby="tip-desc" aria-label="무료 배송 도움말">?</button><span id="tip-desc" role="tooltip" hidden>3만 원 이상 주문하면 무료예요.</span></div>');
  const b=find('button'),tip=find('span');
  function reveal(){tip.hidden=false;complete()}
  b.onpointerenter=e=>{if(e.pointerType==='mouse')reveal()};
  b.onfocus=()=>{if(b.matches(':focus-visible'))reveal()};
  b.onblur=()=>tip.hidden=true;
  b.onpointerleave=e=>{if(e.pointerType==='mouse')tip.hidden=true};
  b.onclick=e=>{if(tip.hidden)reveal();else if(e.pointerType==='touch')tip.hidden=true};
  b.onkeydown=e=>{if(e.key==='Escape')tip.hidden=true};
  break;
 }
 case 'progress':{
  stack('<div class="download"><span></span></div><button class="play">다운로드 체험</button>');
  let n=0;
  const b=find('button');
  b.onclick=()=>{
   complete();n=0;b.disabled=true;b.textContent='0%';
   find('.download span').style.width='0';
   const timer=setInterval(()=>{
    n+=10;b.textContent=n+'%';find('.download span').style.width=n+'%';
    if(n===100||!b.isConnected){clearInterval(timer);b.disabled=false;b.textContent='100% · 다시 시작'}
   },250);
  };break;
 }
 case 'tabs':segmented(['아침','점심','저녁'],i=>['토스트와 우유','볶음밥과 샐러드','된장찌개와 밥'][i],0,true);break;
 case 'accordion':
  show('<details><summary>배송은 얼마나 걸리나요?</summary><p>보통 2~3일 걸려요.</p></details>');
  find('details').ontoggle=complete;break;
 case 'modal':
  show('<button class="play">모달 열기</button>');
  find('button').onclick=()=>{popup('모달이 열렸어요','지금은 뒤에 있는 버튼을 누를 수 없어요. 이 창을 닫고 다른 블록을 눌러 보세요.','닫기');complete()};break;
 case 'hue':
  stack(`<div class="palette">${['#ff7965','#ffcc38','#60ce75','#67b9ff','#c398ff'].map((hex,i)=>`<button style="background:${hex}" aria-label="${['빨강','노랑','초록','파랑','보라'][i]}"></button>`).join('')}</div><output>색을 골라 보세요</output>`);
  all('button').forEach(b=>b.onclick=()=>{
   all('button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
   box.parentElement.style.background=`color-mix(in srgb, ${b.style.backgroundColor} 42%,white)`;
   output().textContent=b.getAttribute('aria-label');complete();
  });break;
 case 'weight':
  segmented(['보통','굵게'],i=>`<span class="sample" style="font-weight:${i?800:400}">용어블록</span>`);break;
 case 'align':
  segmented(['왼쪽','가운데','오른쪽'],i=>`<span class="align" style="align-items:${['flex-start','center','flex-end'][i]}"><i></i><i></i><i></i></span>`);break;
 case 'tracking':
 case 'leading':
  stack(`<span class="sample">${t.id==='tracking'?'가나다라마':'첫 번째 줄<br>두 번째 줄'}</span>${range}`);
  if(t.id==='tracking')slider(0,18,4,v=>find('.sample').style.letterSpacing=v+'px');
  else slider(22,42,28,v=>find('.sample').style.cssText=`font-size:18px;line-height:${v}px`);
  break;
 case 'opacity':
 case 'radius':
 case 'shadow':
 case 'saturation':{
  stack(`<div class="layer"></div>${range}`);
  const item=find('.layer');
  if(t.id==='opacity'){
   item.insertAdjacentHTML('beforebegin','<b style="position:absolute;top:30%">안녕!</b>');
   slider(0,100,65,v=>{item.style.opacity=v/100;item.style.position='relative';find('input').setAttribute('aria-valuetext',v+'%')});
  }else if(t.id==='radius')slider(0,32,14,v=>item.style.borderRadius=v+'px');
  else if(t.id==='shadow')slider(0,15,6,v=>item.style.boxShadow=v?`${v}px ${v}px ${v/2}px #1d15198c`:'none');
  else slider(0,100,85,v=>item.style.background=`hsl(10 ${v}% 60%)`);
  break;
 }
 case 'variable':stepper(3,0,99,n=>`<code>점수 = ${n}</code>`, '점수');break;
 case 'condition':stepper(59,0,100,n=>`합격 기준 60점 · <b>${n>=60?'합격':'불합격'}</b>`, '점수');break;
 case 'loop':stepper(3,1,7,n=>`<span class="shapes" aria-label="사각형 ${n}개">${'<i></i>'.repeat(n)}</span>`,'사각형 그리기 횟수');break;
 case 'array':
  stack(`<div class="shapes">${['가','나','다','라'].map(x=>`<button>${x}</button>`).join('')}</div><output></output>`);
  function selectItem(i){
   all('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
   output().innerHTML=`<code>글자[${i}] = "${all('button')[i].textContent}"</code>`;
  }
  all('button').forEach((b,i)=>b.onclick=()=>{selectItem(i);complete()});selectItem(0);break;
 case 'function':stepper(2,0,20,n=>`<code>두배(${n}) = ${n*2}</code>`,'입력값');break;
 case 'math':segmented(['+','−','×','÷'],i=>`<code>8 ${['+','−','×','÷'][i]} 2 = ${[10,6,16,4][i]}</code>`);break;
 case 'string':segmented(['안녕','하나','12'],i=>`<code>"${['안녕','하나','12'][i]}" + "3" = "${['안녕','하나','12'][i]}3"</code>`);break;
 case 'compare':stepper(5,0,10,n=>`<code>${n} &gt; 5</code> 는 ${n>5?'참 (true)':'거짓 (false)'}`,'왼쪽 값');break;
 }
}
function closeAccountDialog(){const d=$('#accountDialog');if(d.open)d.close()}
function showAccount(){
 const profile=$('#profile');
 $('#login').hidden=!!currentUser;
 profile.hidden=!currentUser;
 if(!currentUser){
  $('.profile-image',profile).removeAttribute('src');
  return;
 }
 const defaultIcon=$('.profile-default',profile);
 const image=$('.profile-image',profile);
 if(currentUser.picture){
  image.src=currentUser.picture;
  image.hidden=false;
  defaultIcon.hidden=true;
  image.onerror=()=>{image.hidden=true;defaultIcon.hidden=false};
 }else{
  image.hidden=true;
  defaultIcon.hidden=false;
 }
}
function openAccountDialog(){
 const d=$('#accountDialog');
 if(!d.open){
  d.innerHTML=currentUser?'<div class="account-top"><div class="account-avatar"></div><div><h2 id="accountTitle"></h2><p id="accountEmail"></p></div></div><button id="logout" class="account-action">로그아웃</button>':'<h2 id="accountTitle">로그인</h2><p>Google 계정으로 용어블록을 이용해 보세요.</p><button id="googleLogin" class="google-login"><span aria-hidden="true">G</span>Google로 로그인</button>';
  d.showModal();
  if(currentUser){
   $('.account-avatar',d).innerHTML=currentUser.picture?'<img alt="">':`<span>${icon('profile',28)}</span>`;
   if(currentUser.picture){$('.account-avatar img',d).src=currentUser.picture}
   suggestions.profile(d);
   $('#accountTitle',d).textContent=currentUser.name||'사용자';
   $('#accountEmail',d).textContent=currentUser.email||'';
  }
  if(!currentUser)$('#googleLogin',d).onclick=()=>signIn();
  else $('#logout',d).onclick=signOut;
 }
}
$('#login').onclick=openAccountDialog;
$('#profile').onclick=openAccountDialog;
for(const d of [$('#accountDialog')]){
 d.onclick=e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 };
}
async function start(){
 document.querySelector('header').inert=true;
 $('#syncError button').onclick=()=>location.reload();
 await Promise.all([loadCatalog(),loadAccount()]);
 if(!currentUser)loadGuest();
 showAccount();
 bindNavigation();
 watchSession();
 let hash=location.hash.slice(1);
 let restore=history.state;
 try{
  const raw=sessionStorage.getItem('pending-board');
  sessionStorage.removeItem('pending-board');
  const pending=JSON.parse(raw);
  if(currentUser&&!hash&&['suggestions','applied'].includes(pending?.page)){
   hash=pending.page;
   restore=pending;
   history.replaceState(null,'','#'+hash);
  }
 }catch{}
 navigate(hash==='home'||hash===''?'find':hash,false,restore);
 document.querySelector('header').inert=false;
 resumePrompt();
}
start().catch(()=>showSyncError('용어를 불러오지 못했어요. 연결 상태를 확인해 주세요.'));

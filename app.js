
'use strict';
const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>[...root.querySelectorAll(s)];
const paths = {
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
};
function icon(name,size=21){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const pages={
 ui:['UI','UI는 사람이 보고 조작하는 화면 요소예요. 직접 눌러 보세요.',['입력과 선택','정보 표시','탐색과 이동']],
 design:['디자인','색과 글자, 모양을 바꾸며 디자인의 차이를 살펴보세요.',['색상','글자','배치와 모양','질감과 효과']],
 motion:['모션','블록을 눌러 움직임을 확인하고 원하는 동작을 프롬프트에 담아 보세요.',['반응','화면 전환','강조와 반복']],
 code:['프로그래밍','값을 바꾸고 결과를 보며 코드가 어떻게 작동하는지 알아보세요.',['데이터','실행 흐름','연산']],
 game:['게임 디자인','가운데 선을 좌우로 움직여 같은 장면의 적용 전후를 비교해 보세요.',['표면과 빛','절차적 생성','화면 효과']],
 saved:['북마크','다시 보고 싶은 용어를 모아 두는 곳이에요.',['UI','디자인','모션','프로그래밍','게임 디자인']]
};
const categories=Object.keys(pages).filter(key=>key!=='saved');
pages.find=['둘러보기','원하는 모습을 검색하고 AI에게 건넬 프롬프트를 만들어 보세요.',[]];
const terms=[];
function addTerms(page,rows){
 rows.forEach(([id,ko,en,group,desc,extra=''],n)=>{
  const color=['mint','lilac','butter','sky','pink','peach','butter','mint','lilac','peach','sky','pink'][n];
  terms.push({page,id,ko,en,group,desc,color,extra});
 });
}
addTerms('ui',[
 ['button','버튼','Button',0,'누르면 저장이나 전송 같은 동작을 한 번 실행해요.','클릭'],
 ['toggle','토글','Toggle',0,'누를 때마다 설정을 켜거나 꺼요.','스위치 switch'],
 ['slider','슬라이더','Slider',0,'손잡이를 움직여 밝기나 음량 같은 값을 조절해요.','범위'],
 ['checkbox','체크박스','Checkbox',0,'여러 항목을 각각 선택하거나 해제할 수 있어요.','체크 박스'],
 ['radio','라디오 버튼','Radio Button',0,'여러 항목 중 하나만 선택할 수 있어요.'],
 ['dropdown','드롭다운','Dropdown',0,'누르면 펼쳐지는 목록에서 항목을 골라요.','드랍다운 셀렉트 select'],
 ['text','입력란','Text Field',0,'이름이나 검색어처럼 짧은 글을 직접 입력하는 칸이에요.','텍스트 필드 인풋 input'],
 ['tip','툴팁','Tooltip',1,'아이콘에 마우스를 올리거나 터치하면 짧은 설명이 나타나요.','도움말'],
 ['progress','진행 표시줄','Progress Bar',1,'다운로드 같은 작업이 얼마나 끝났는지 막대 길이로 보여 줘요.','프로그레스 바 진행률'],
 ['tabs','탭','Tabs',2,'한 화면에서 항목을 바꿔 가며 내용을 볼 수 있어요.'],
 ['accordion','아코디언','Accordion',2,'제목을 누르면 아래에 숨겨진 내용이 펼쳐지거나 접혀요.','접기'],
 ['modal','모달','Modal',1,'현재 화면 위에 뜨는 창이에요. 창을 닫아야 원래 화면을 쓸 수 있어요.','팝업 대화 상자']
]);
addTerms('design',[
 ['hue','색상','Hue',0,'빨강, 노랑, 파랑처럼 색을 구별하는 특성이에요.','색상환'],
 ['weight','글자 굵기','Font Weight',1,'글자를 이루는 획의 두께예요. 굵어지면 더 눈에 띄어요.','폰트 서체 볼드'],
 ['radius','모서리 반경','Border Radius',2,'값이 커질수록 뾰족한 모서리가 둥글게 변해요.','라운드 둥글기'],
 ['opacity','불투명도','Opacity',0,'뒤에 있는 것이 얼마나 가려지는지 나타내요. 0%면 완전히 투명해요.','투명도'],
 ['tracking','자간','Letter Spacing',1,'글자와 글자 사이의 간격이에요.','글자 간격'],
 ['align','정렬','Alignment',2,'글이나 요소를 왼쪽, 가운데, 오른쪽 같은 기준에 맞춰 놓아요.'],
 ['saturation','채도','Saturation',0,'색이 얼마나 선명한지 나타내요. 채도가 낮아지면 회색에 가까워져요.'],
 ['leading','행간','Line Spacing',1,'한 줄과 다음 줄 사이의 간격이에요.','줄 간격'],
 ['shadow','그림자','Shadow',2,'물체 뒤에 어두운 모양을 더해 떠 있는 것처럼 보여 줘요.','섀도우']
]);
addTerms('code',[
 ['variable','변수','Variable',0,'값에 붙인 이름이에요. 여기서는 ‘점수’라는 이름에 저장된 숫자를 바꿔 보세요.','score'],
 ['condition','조건문','If Statement',1,'조건이 맞는지에 따라 실행할 동작을 골라요.','분기 if else'],
 ['loop','반복문','Loop',1,'같은 동작을 정해진 횟수만큼 또는 조건이 맞는 동안 반복해요.','for while'],
 ['array','배열','Array',0,'여러 값을 순서대로 묶어요. 여기서는 첫 번째 값의 번호가 0이에요.','인덱스 index'],
 ['function','함수','Function',1,'자주 쓰는 동작을 묶어 두고 필요할 때 불러서 써요.','호출'],
 ['math','산술 연산자','Arithmetic Operator',2,'더하기나 곱하기처럼 어떤 계산을 할지 알려 주는 기호예요.','계산'],
 ['string','문자열','String',0,'글자를 순서대로 이은 값이에요. 따옴표 안의 숫자도 글자로 다뤄요.','텍스트'],
 ['compare','비교 연산자','Comparison Operator',2,'두 값을 비교해 결과를 참 또는 거짓으로 알려 줘요.','비교'],
 ['boolean','논리값','Boolean',0,'참과 거짓 중 하나만 담을 수 있는 값이에요.','불리언 true false']
]);
addTerms('game',[
 ['normal','노멀 매핑','Normal Mapping',0,'평평한 벽의 각 지점에 빛을 받는 방향을 따로 기록해요. 조명을 돌려 보면 벽의 모양은 그대로인데 무늬가 튀어나온 듯 보여요.','법선 맵 노멀맵 텍스처 normal map 조명'],
 ['noise','절차적 노이즈 생성','Procedural Noise',1,'이웃한 지점끼리 비슷한 값을 갖는 무늬를 계산해요. 이 값을 섬의 높이에 더하면 매끈한 해안선에 곶과 만이 생겨요.','지형 섬 지도 랜덤 생성 시드 value noise procedural generation'],
 ['toon','셀 셰이딩','Cel Shading',0,'부드럽게 변하는 명암을 몇 단계로 나눠 칠해요. 단계가 적을수록 만화처럼 밝은 곳과 어두운 곳의 경계가 선명해져요.','툰 셰이딩 셀 쉐이딩 toon shading'],
 ['bloom','블룸','Bloom',2,'화면에서 밝은 부분만 골라 주변으로 번지게 해요. 네온 간판과 창문 주변에 퍼지는 빛을 살펴보세요.','후처리 빛 번짐 발광 glow'],
 ['scatter','절차적 배치','Procedural Placement',1,'정해진 규칙으로 물체를 놓을 자리를 계산해요. 같은 수의 나무를 간격에 변화를 주어 배치하면 줄지어 선 숲이 자연스럽게 흩어져요.','숲 나무 분산 배치 scatter'],
 ['fog','거리 안개','Distance Fog',2,'멀리 있는 물체일수록 안개 색을 더 많이 섞어요. 멀리 있는 산과 가까운 나무 사이의 거리가 어떻게 느껴지는지 비교해 보세요.','대기 원근법 깊이 포그 공기원근법']
]);
prepareTerms();
const savedKey='termblock-v1';
function readState(){
 try{return JSON.parse(localStorage.getItem(savedKey))||{}}catch{return {}}
}
const state=readState(), saved=new Set(state.saved), done=new Set(state.done);
function persist(){
 try{localStorage.setItem(savedKey,JSON.stringify({saved:[...saved],done:[...done]}))}catch{notify('이 브라우저에서는 기록이 이번 방문 동안만 유지돼요.')}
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
 done.add(t.id);persist();progress();badge(card,t);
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
function makeCard(t){
 const card=document.createElement('article');
 card.className=t.color;
 if(t.visual)card.classList.add('visual','visual-'+t.id);card.id='term-'+t.id;card.tabIndex=-1;card.setAttribute('aria-labelledby','title-'+t.id);
 card.innerHTML=`<div class="stage"><span class="done"></span><div class="demo ${t.page}"></div></div><div class="copy"><div class="title"><h2 id="title-${t.id}">${t.ko}<small lang="en">${t.en}</small></h2><button class="save" aria-label="${t.ko} 북마크" aria-pressed="${saved.has(t.id)}">${icon('bookmark',23)}</button></div><p>${t.desc}</p></div>`;
 $('.save',card).onclick=e=>{
  const was=saved.has(t.id);
  if(was)saved.delete(t.id);else saved.add(t.id);
  e.currentTarget.setAttribute('aria-pressed',!was);
  notify(was?`${t.ko} 항목을 북마크에서 뺐어요.`:`${t.ko} 항목을 북마크에 담았어요.`);
  persist();
  if(page==='saved'){card.remove();progress();if(!grid.children.length)renderGrid()}
 };
 if(t.page==='game'){card.classList.add('game-card');$('.title',card).insertBefore($('.done',card),$('.save',card))}
 badge(card,t);
 demo($('.demo',card),t,()=>mark(t,card));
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
function render(){
 document.body.classList.toggle('finding',page==='find');
 $('#more').hidden=true;
 const [title,description,groups]=pages[page];
 $$('nav button,#saved').forEach(b=>{
  const selected=b.dataset.page===page;
  b.classList.toggle('active',selected);b.setAttribute('aria-pressed',selected);
 });
 $('h1').innerHTML=page==='find'?'이런 건 <strong>뭐라고</strong> 부르지?':page==='saved'?'내 <strong>북마크</strong>':`${title} 용어 <strong>놀이터</strong>`;
 $('#intro').textContent=description;
 $('.hero img').src=page==='game'?'play-game.svg':'play.svg';
 document.title=title+' · 용어블록';
 $('#filters').innerHTML=['전체',...groups].map((s,i)=>`<button class="${filter===i-1?'active':''}" aria-pressed="${filter===i-1}">${s}</button>`).join('');
 $$('#filters button').forEach((b,i)=>b.onclick=()=>{
  filter=i-1;
  $$('#filters button').forEach(el=>{el.setAttribute('aria-pressed',el===b);el.classList.toggle('active',el===b)});
  renderGrid();
 });
 renderGrid();
}
function navigate(next,push=true){
 page=Object.hasOwn(pages,next)?next:'find';filter=-1;limit=12;
 if(page==='find')discovery().value='';
 if(push&&location.hash!=='#'+page)history.pushState(null,'','#'+page);
 render();window.scrollTo(0,0);
}
$('nav').innerHTML=['find',...categories].map(key=>`<button data-page="${key}">${icon(key)}${pages[key][0]}</button>`).join('');
$('#saved').dataset.page='saved';
$$('nav button,#saved').forEach(b=>b.onclick=()=>navigate(b.dataset.page));
$('.brand').onclick=e=>{e.preventDefault();navigate('find')};
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1),false));
$('#reset').onclick=()=>popup('체험 기록을 초기화할까요?','모든 분야의 체험 완료 표시가 사라져요. 북마크는 그대로 유지돼요.','초기화',()=>{done.clear();persist();renderGrid();notify('체험 기록을 초기화했어요.')});
initDiscovery();
for(const d of [dialog,$('#writer')])d.onclick=e=>{
 if(e.target!==d)return;
 const r=d.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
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
navigate(location.hash.slice(1),false);


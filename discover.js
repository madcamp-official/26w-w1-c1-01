
'use strict';
const phrases={
 button:['누르면 실행하기 제출 전송 클릭','한 번 누르면 지정된 작업을 실행해 줘. 실행 중에는 다시 누를 수 없게 해 줘.'],
 toggle:['켜고 끄는 스위치 온오프 알림 설정 밀어서 좌우','설정을 켜고 끄는 스위치를 만들어 줘. 값은 즉시 반영하고 켜진 상태는 손잡이가 오른쪽에 오게 해 줘.'],
 slider:['밀어서 조절 바 볼륨 가로 막대 소리 크기','가로 막대의 손잡이를 밀어 0부터 100까지 조절하게 하고 현재 수치를 옆에 표시해 줘. 초기값은 {v}으로 해 줘.'],
 checkbox:['네모 체크 여러개 중복 선택 복수','항목마다 독립적인 네모 선택 상자를 두고 여러 개를 동시에 선택할 수 있게 해 줘.'],
 radio:['동그라미 단일 한개만 고르기 택일','여러 선택지 중 하나만 고를 수 있게 하고 다른 것을 선택하면 이전 선택을 해제해 줘.'],
 dropdown:['누르면 아래로 펼쳐지는 메뉴 목록 고르기','선택 칸을 누르면 아래로 목록을 펼치고 항목을 고르면 그 이름을 표시한 뒤 목록을 닫아 줘.'],
 text:['빈 칸 쓰는 곳 텍스트 박스 글 입력','한 줄 입력칸과 레이블을 만들고 오른쪽 아래에 현재 글자 수와 최대 글자 수를 표시해 줘.'],
 tip:['마우스 올리면 작은 말풍선 설명 물음표','도움말 아이콘에 마우스를 올리거나 키보드로 포커스하면 짧은 설명을 말풍선으로 띄워 줘. 터치로도 열 수 있게 해 줘.'],
 progress:['채워지는 막대 얼마나 진행 로딩 퍼센트','전체 작업 중 끝난 비율만큼 가로 막대를 채우고 퍼센트를 표시해 줘.'],
 tabs:['상단 메뉴 누르면 내용 전환 바뀌는','같은 위치에서 상단 항목을 누르면 하단 내용만 바뀌게 해 줘. 현재 선택한 항목 아래에 굵은 선을 그어 줘.'],
 accordion:['누르면 펼쳐지는 질문답변 접었다 펴기 더보기 FAQ','질문을 누르면 바로 아래에 답변을 펼치고 다시 누르면 접어 줘. 펼침 상태를 아이콘으로 구별해 줘.'],
 modal:['배경 어두워지고 가운데 뜨는 창 팝업 확인','화면 가운데 대화 상자를 띄우고 배경을 어둡게 해 줘. 닫기 전까지 뒤쪽 조작을 막고 Esc로 닫을 수 있게 해 줘.'],
 hue:['색깔 바꾸기 팔레트 색조','색상 견본을 선택하면 미리보기 색을 바로 바꾸고 선택한 색에 테두리를 표시해 줘.'],
 weight:['글씨 두껍게 진하게 볼드 얇게','제목은 굵게, 본문은 보통 굵기로 구분해 줘. 같은 서체를 사용해 줘.'],
 radius:['둥근 모서리 동글동글 라운딩 각진','카드 네 모서리의 둥글기를 {v}px로 맞춰 줘.'],
 opacity:['뒤가 보이는 투명 비치는','해당 요소의 불투명도를 {v}%로 설정해 뒤쪽 배경이 보이는 정도를 조절해 줘.'],
 tracking:['글씨 사이 벌리기 글자 간격 띄엄띄엄','제목의 글자 사이 간격을 {v}px로 설정해 줘.'],
 align:['가운데 맞춤 줄 맞추기 좌측 우측','텍스트를 {choice} 기준으로 맞춰 줘.'],
 saturation:['쨍한 선명한 색 빠진 무채색 회색','색상과 밝기를 유지하고 HSL 채도를 {v}%로 맞춰 줘.'],
 leading:['줄 사이 글씨 위아래 간격','본문 글자 크기는 18px, 줄 높이는 {v}px로 설정해 줘.'],
 shadow:['박스 밑에 입체감 떠 있는 그림자','카드 뒤로 검은 그림자가 오른쪽과 아래로 각각 {v}px 보이게 해 줘.'],
 variable:['값 기억 저장 숫자 점수 변경','현재 점수를 저장할 변수를 만들고 버튼을 누를 때마다 값을 갱신해 화면과 일치시켜 줘.'],
 condition:['만약 조건에 따라 다르게 분기','점수가 60점 이상이면 합격, 미만이면 불합격을 표시해 줘.'],
 loop:['여러번 계속 반복 자동으로 같은 모양','같은 모양을 사용자가 지정한 개수만큼 반복해서 그려 줘.'],
 array:['순서 있는 목록 리스트 인덱스 묶음','항목을 순서가 있는 배열에 담고 선택한 위치의 항목을 가져오게 해 줘.'],
 function:['재사용 같은 작업 여러 곳 호출','같은 계산은 한 함수에 모으고 여러 곳에서 입력값만 바꿔 호출할 수 있게 해 줘.'],
 math:['사칙연산 더하기 나누기','선택한 기호에 따라 두 수의 합, 차, 곱, 몫을 계산해 줘. 0으로 나누려 하면 안내해 줘.'],
 string:['글자 이어붙이기 텍스트 합치기','입력값을 문자열로 다뤄서 숫자를 입력해도 덧셈 대신 두 값을 이어 붙여 줘.'],
 compare:['크다 작다 같은지 확인','입력값이 5보다 큰지 비교해 결과를 참 또는 거짓으로 표시해 줘.'],
 boolean:['참 거짓 켰는지 여부','알림을 켰는지 여부를 true 또는 false로 저장하고 스위치 상태와 동기화해 줘.'],
 normal:['입체 울퉁불퉁한 돌벽 질감 빛 반사 표면 요철 범프','평평한 벽에 노멀 맵을 적용해 무늬가 도드라져 보이게 해 줘. 조명 방향은 처음에 {v}도로 두고 빛을 돌리면 요철의 명암이 바뀌게 해 줘.'],
 noise:['불규칙 자연스러운 랜덤 섬 해안선 울퉁불퉁한 지형 만들기 맵 자동 생성','섬의 높이에 여러 크기의 연속적인 노이즈를 합쳐 불규칙한 해안선을 만들어 줘. 굴곡 강도는 {v}%로 시작하고 시드를 바꾸면 다른 지형이 생성되게 해 줘.'],
 toon:['애니 만화처럼 투디 카툰 색이 단계별로 나뉘는','캐릭터가 받는 빛의 밝기를 {v}단계로 나눠 만화처럼 명암 경계가 선명하게 보이게 해 줘.'],
 bloom:['게임 네온 야경 빛이 번지는 눈부신 밝은 부분 후광','화면에서 밝은 광원만 추출해 흐리게 한 뒤 원본에 더해 줘. 번짐 강도는 조절 범위의 {v}%로 시작해 줘.'],
 scatter:['무작위 배치 나무 풀 숲 흩어져 랜덤','나무를 일정한 간격으로 배치한 뒤 각 위치에 무작위 변화를 줘. 흩어짐은 {v}%로 시작하고 전체 나무 수는 유지해 줘.'],
 fog:['멀리 갈수록 흐려지는 뿌옇게 안개 낀 산','카메라에서 멀어질수록 물체에 안개 색을 더 많이 섞어 줘. 가까운 물체는 선명하게 유지하고 안개 농도는 {v}%에서 조절할 수 있게 해 줘.']
};
const featured='press glass carousel toast glow flip gradient skeleton bounce drawer typing neo sheet pixel normal noise dots ripple badge blur hover accordion fade mesh toggle stroke pulse shake grain fab zoom progress chip dash spin'.split(' ');
function prepareTerms(){
 for(const [key,rows] of Object.entries(newTerms)){
  addTerms(key,rows);
  for(const row of rows)phrases[row[0]]=[row[5],row[6]];
 }
 for(const t of terms){
  t.cue=phrases[t.id][0];t.request=phrases[t.id][1];
  t.visual=Object.values(newTerms).some(rows=>rows.some(r=>r[0]===t.id));
  t.keywords=[t.ko,t.en,t.extra,t.cue,t.desc].join(' ');
 }
}
const simplify=s=>s.toLowerCase().normalize('NFC').replace(/유리창|유리판/g,'유리').replace(/글씨|글꼴/g,'글자').replace(/이미지/g,'사진').replace(/마우스\s*커서/g,'마우스').replace(/뿌옇|뿌연|흐려|흐린|흐리|흐릿/g,'흐림').replace(/누르|눌렀|누른|누를|클릭/g,'누르').replace(/번지|번져/g,'번짐').replace(/넘겨|넘기|넘어가/g,'넘김').replace(/생기|나타나|나타났|나오는|뜨는/g,'등장').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function matching(input){
 const key=s=>simplify(s).replaceAll(' ','');
 const q=key(input);
 const rank=t=>featured.includes(t.id)?featured.indexOf(t.id):100+terms.indexOf(t);
 if(!q)return terms.slice().sort((a,b)=>rank(a)-rank(b));
 const section=categories.find(k=>key(pages[k][0])===q);
 if(section)return terms.filter(t=>t.page===section);
 const words=simplify(input).split(' ').map(w=>w.replace(/(에서|처럼|하게|해줘|으로|되는|하고|이랑|하는|나요|가|이|에|을|를|는|은|로|게|한|고|다|요)$/,'')).filter(w=>w.length>=2&&!['효과','느낌','싶어','만들','이런','같은','살짝','화면'].includes(w));
 const score=t=>{
  const names=[key(t.ko),key(t.en)];
  if(names.includes(q))return 500;
  const cat=key(pages[t.page][0]);
  const blob=key(t.keywords),main=key(t.cue+' '+t.extra);
  let x=names.some(n=>n.includes(q))?80:cat===q?50:main.includes(q)?60:blob.includes(q)?32:0;
  for(const w of new Set(words)){
   if(names.some(n=>n.includes(w)))x+=12;
   else if(main.includes(w))x+=10;
   else if(blob.includes(w))x+=5;
   else if(cat===w)x+=3;
  }
  if(q.length>=3){
   let bits=0;
   for(let i=1;i<q.length;i++){
    const pair=q.slice(i-1,i+1);
    if(['하는','되는','하고','해서','처럼','해줘','같은','으로','고싶','싶어','효과','하게','있어','느낌'].includes(pair))continue;
    if(main.includes(pair))bits+=2;else if(blob.includes(pair))bits++;
   }
   if(bits>=3||x)x+=bits;
  }
  return x;
 };
 const ordered=terms.map(t=>[t,score(t)]).sort((a,b)=>b[1]-a[1]||rank(a[0])-rank(b[0]));
 const threshold=Math.min(21,(ordered[0]?.[1]||0)*.42);
 return ordered.filter(([,s])=>s>0&&s>=threshold).map(([t])=>t);
}


let picks=new Map(),limit=12,edited=null;
try{picks=new Map(JSON.parse(localStorage.getItem('tb-picks'))||[])}catch{}
const discovery=()=>$('#look');
function promptText(t,card){
 const value=$('input[type=range]',card)?.value;
 const selected=$('.palette [aria-pressed=true]',card)?.getAttribute('aria-label');
 const settings={
  hue:selected?' 초기 선택은 '+selected+'으로 해 줘.':'',
  loop:' 처음에는 '+($('.num b',card)?.textContent||3)+'개를 그려 줘.',
  variable:' 시작 점수는 '+($('.num b',card)?.textContent||0)+'점으로 해 줘.',
  toggle:$('.switch',card)?.getAttribute('aria-checked')==='true'?' 처음에는 켜 둬.':' 처음에는 꺼 둬.',
  mesh:' 첫 색상의 중심은 왼쪽에서 '+value+'% 지점에 둬.'
 };
 const choice=$('.seg button[aria-pressed=true]',card)?.textContent;
 return `${t.ko} (${t.en})\n${t.request.replaceAll('{v}',value).replaceAll('{choice}',choice)}`+(settings[t.id]||'');
}
function updatePicks(){
 if(!picks.size)edited=null;
 $('#pickedCount').textContent=picks.size;
 $$('.pick').forEach(b=>{
  const on=picks.has(b.dataset.id);
  b.setAttribute('aria-pressed',on);b.innerHTML=(on?icon('check',17):'<span aria-hidden="true">+</span>')+(on?'담김':'담기');
 });
 try{localStorage.setItem('tb-picks',JSON.stringify([...picks]))}catch{}
}
function promptButtons(t,card){
 const bar=document.createElement('div');bar.className='promptbar';
 bar.innerHTML=`<button class="inspect" aria-label="${t.ko} 프롬프트 보기">${icon('document',17)}프롬프트 보기</button><button class="pick" aria-label="${t.ko} 프롬프트 담기" data-id="${t.id}"></button>`;
 card.append(bar);
 $('.inspect',bar).onclick=()=>openWriter(t,card);
 const pick=$('.pick',bar);
 pick.onclick=()=>{
  if(picks.has(t.id)){picks.delete(t.id);notify('프롬프트에서 뺐어요.')}
  else{picks.set(t.id,promptText(t,card));notify('현재 설정으로 담았어요. 상단의 내 프롬프트에서 확인하세요.')}
  updatePicks();
 };
}
function openWriter(t,card){
 const d=$('#writer'),combined=!t;
 const empty=combined&&!picks.size;
 d.innerHTML=`<div class="writer-top"><h2 id="writerTitle">${combined?'내 프롬프트':t.ko+' 프롬프트'}</h2><button aria-label="닫기">${icon('close')}</button></div>`;
 $('.writer-top button',d).onclick=()=>d.close();
 if(empty){
  d.insertAdjacentHTML('beforeend','<p>마음에 드는 블록에서 <b>+ 담기</b>를 눌러 보세요. 여러 용어와 설정을 한 번에 복사할 수 있어요.</p><div class="confirm"><button>둘러보기</button></div>');
  $('.confirm button',d).onclick=()=>{d.close();navigate('find')};
 }else{
  d.insertAdjacentHTML('beforeend',`<div class="basket"></div><label for="draft">원하는 대상과 동작에 맞게 수정해 보세요.</label><textarea id="draft" rows="${combined?9:6}"></textarea><div class="copy-status" role="status"></div><div class="confirm">${combined?'':'<button class="include">내 프롬프트에 담기</button>'}<button class="copyNow">${icon('duplicate',17)}복사하기</button></div>`);
  const draft=$('#draft'),status=$('.copy-status',d);
  const compose=()=>[...picks.values()].join('\n\n');
  draft.value=combined?(edited?.source===compose()?edited.value:compose()):promptText(t,card);
  if(combined){
   for(const [id,line] of picks){
    const b=document.createElement('button');const item=terms.find(x=>x.id===id);
    if(!item)continue;
    b.textContent=item.ko;b.insertAdjacentHTML('beforeend',icon('close',15));
    b.setAttribute('aria-label',item.ko+' 빼기');
    b.onclick=()=>{
     const current=draft.value;
     picks.delete(id);updatePicks();b.remove();
     draft.value=current.replace(line,'').replace(/\n{3,}/g,'\n\n').trim();
     edited=picks.size?{source:compose(),value:draft.value}:null;
     if(!picks.size&&!draft.value)openWriter();
     else status.textContent='목록에서 뺐어요. 직접 고친 문장은 남아 있을 수 있어요.';
    };
    $('.basket',d).append(b);
   }
  }else{
   if(picks.has(t.id))$('.include',d).textContent='담은 문장 바꾸기';
   $('.include',d).onclick=()=>{
    if(!draft.value.trim()){status.textContent='담을 문장을 입력해 주세요.';return}
    picks.set(t.id,draft.value.trim());updatePicks();d.close();notify('내 프롬프트에 담았어요.');
   };
  }
  draft.oninput=()=>{status.textContent='';if(combined)edited={source:compose(),value:draft.value}};
  $('.copyNow',d).onclick=async()=>{
   if(!draft.value.trim()){status.textContent='복사할 문장을 입력해 주세요.';return}
   let ok=false;
   try{await navigator.clipboard.writeText(draft.value);ok=true}catch{draft.focus();draft.select();try{ok=document.execCommand('copy')}catch{}}
   status.textContent=ok?'복사했어요. AI 채팅창에 붙여 넣어 보세요.':'문장을 선택했어요. 기기의 복사 기능을 사용해 주세요.';
  };
 }
 if(!d.open)d.showModal();
}
function discoverList(more=false){
 const q=discovery().value.trim(),list=matching(q),next=list.slice(more?limit-12:0,limit);
 grid.classList.remove('has-game');grid.classList.add('explore-grid');
 if(!more)grid.replaceChildren();
 grid.append(...next.map(makeCard));
 $('#more').hidden=limit>=list.length;
 $('#total').textContent=(q?'검색 결과 ':'전체 용어 ')+list.length+'개';
 $('#clearLook').hidden=!discovery().value;
 $$('#ideas button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===q));
 if(!list.length){
  grid.innerHTML='<div class="empty"><b>비슷한 용어를 찾지 못했어요.</b><p>“유리”, “빛 번짐”, “옆으로 넘기는 사진”처럼 짧게 적어 보세요.</p><button class="play mint">전체 용어 보기</button></div>';
  $('.empty button').onclick=()=>searchFor('');
 }
 updatePicks();
}
function searchFor(s){
 discovery().value=s;limit=12;discoverList();
}
function initDiscovery(){
 const q=discovery();
 q.oninput=()=>{limit=12;discoverList()};
 q.onkeydown=e=>{if(e.key==='Escape')searchFor('')};
 $('#clearLook').onclick=()=>{searchFor('');q.focus()};
 $('#more').onclick=()=>{limit+=12;discoverList(true)};
 $('#mine').onclick=()=>openWriter();

 $('#search').onclick=()=>{if(page!=='find')navigate('find');q.focus();q.select()};
 $('#ideas').replaceChildren(...['유리처럼 흐릿한','사진을 옆으로 넘기기','빛이 번지는','버튼을 누르면','통통 튀는'].map(x=>{
  const b=document.createElement('button');b.textContent=x;b.onclick=()=>searchFor(q.value===x?'':x);return b;
 }));
 document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.target.matches('input,select,textarea')&&!$('dialog[open]')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('#search').click()}
 });
}


'use strict';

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
 $('#ideas').replaceChildren(...searchIdeas.map(x=>{
  const b=document.createElement('button');b.textContent=x;b.onclick=()=>searchFor(q.value===x?'':x);return b;
 }));
 document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.target.matches('input,select,textarea')&&!$('dialog[open]')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('#search').click()}
 });
}


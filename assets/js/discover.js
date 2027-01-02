'use strict';

// 둘러보기에서 먼저 보여 줄 용어 ID와 검색 제안 문구
const featured = [
  "press", "glass", "carousel", "toast", "glow", "flip", "gradient",
  "skeleton", "bounce", "drawer", "typing", "neo", "sheet", "pixel",
  "normal", "noise", "dots", "ripple", "badge", "blur", "hover",
  "accordion", "fade", "mesh", "toggle", "stroke", "pulse", "shake",
  "grain", "fab", "zoom", "progress", "chip", "dash", "spin",
];
const searchIdeas = ['유리처럼 흐릿한','사진을 옆으로 넘기기','빛이 번지는','버튼을 누르면','통통 튀는'];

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


const picks=new Map();
let limit=12,edited=null,draftTitle='',draftSaved=false,editorDirty=false;
// Keep additions to a saved prompt separate from both its edited text and the draft.
let addingTerms=null;
let captureEditor=null, suspendedPrompt=null;

// Clear both the editor and the state used to reopen it, even when the board hides the catalog.
function resetPromptWorkspace(){
 for(const dialog of [$('#popup'),$('#writer')]){
  dialog.close();
  dialog.replaceChildren();
 }
 captureEditor=null;
 addingTerms=null;
 $('#termPicker').hidden=true;
 $('#termPicker strong').textContent='';
 $('#termPicker span').textContent='';
 editorDirty=false;
 picks.clear();
 picksChanged();
 try{sessionStorage.removeItem('pending-prompt')}catch{}
}

function currentDraftText(){
 const source=[...picks.values()].join('\n\n');
 return edited?.source===source?edited.value:source;
}
function hasUnsavedPrompt(){
 return !!suspendedPrompt||(picks.size>0&&!draftSaved)||editorDirty||!!(addingTerms?.dirty||addingTerms?.added.size);
}
function warnBeforeLeaving(event){
 event.preventDefault();
 event.returnValue=true;
}
function markDiscarded(){
 // A flag lets the next page explain the reload without storing any draft text.
 try{sessionStorage.setItem('prompt-discarded','1')}catch{}
}
function updatePromptWarning(enabled=hasUnsavedPrompt()){
 const hint=$('#writer .draft-warning');
 if(hint)hint.hidden=!enabled;
 if(enabled){
  window.addEventListener('beforeunload',warnBeforeLeaving);
  window.addEventListener('pagehide',markDiscarded);
 }else{
  window.removeEventListener('beforeunload',warnBeforeLeaving);
  window.removeEventListener('pagehide',markDiscarded);
 }
}
function activePicks(){
 return addingTerms?.added??picks;
}
function picksChanged(){
 if(!addingTerms){
  draftSaved=false;
  if(!picks.size){edited=null;draftTitle=''}
 }
 updatePicks();
 updatePromptWarning();
}
function startAddingTerms(id,title,content,existing){
 addingTerms={id,title,content,existing,added:new Map(),dirty:editorDirty};
 $('#writer').close();
 $('#termPicker strong').textContent=title.trim()||'이름 없는 프롬프트';
 $('#termPicker').hidden=false;
 if(!$('.grid article'))navigate('find');
 else updatePicks();
 $('#termPicker .apply-terms').focus({preventScroll:true});
}
function editedPromptWithTerms(apply){
 const {id,title,content,existing,added,dirty}=addingTerms;
 const extra=apply?promptItems(added):[];
 return {
  id,title,content:[content,...extra.map(item=>item.promptText)].filter(Boolean).join('\n\n'),
  items:[...promptItems(existing),...extra],dirty:dirty||extra.length>0
 };
}
function finishAddingTerms(apply){
 const snapshot=editedPromptWithTerms(apply);
 addingTerms=null;
 $('#termPicker').hidden=true;
 $('#termPicker strong').textContent='';
 updatePicks();
 openWriter(null,null,snapshot);
 $('.add-terms').focus();
}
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
 const selection=activePicks();
 $('#pickedCount').textContent=selection.size+(addingTerms?.existing.size??0);
 if(addingTerms)$('#termPicker span').textContent='새 용어 '+selection.size+'개 선택';
 $$('.pick').forEach(b=>{
  b.disabled=!!addingTerms?.existing.has(b.dataset.id);
  const on=b.disabled||selection.has(b.dataset.id);
  b.setAttribute('aria-pressed',on);
  b.innerHTML=on?icon('check',17)+(b.disabled?'기존 용어':'담김'):'<span aria-hidden="true">+</span>담기';
 });
}
function promptButtons(t,card){
 const bar=document.createElement('div');bar.className='promptbar';
 bar.innerHTML=`<button class="inspect" aria-label="${escapeHtml(t.ko)} 프롬프트 보기">${icon('document',17)}프롬프트 보기</button><button class="pick" aria-label="${escapeHtml(t.ko)} 프롬프트 담기" data-id="${escapeHtml(t.id)}"></button>`;
 card.append(bar);
 $('.inspect',bar).onclick=()=>openWriter(t,card);
 const pick=$('.pick',bar);
 pick.onclick=()=>{
  const selection=activePicks();
  if(selection.delete(t.id))notify('프롬프트에서 뺐어요.');
  else{
   selection.set(t.id,promptText(t,card));
   notify(addingTerms?'현재 설정으로 담았어요.':'현재 설정으로 담았어요. 상단의 내 프롬프트에서 확인하세요.');
  }
  picksChanged();
 };
}
function writerFrame(title,dirty=false){
 const d=$('#writer');
 captureEditor=null;
 editorDirty=dirty;
 d.onclose=()=>{if(!d.open){editorDirty=false;updatePromptWarning()}};
 updatePromptWarning();
 d.innerHTML=`<div class="writer-top"><h2 id="writerTitle"></h2><button aria-label="프롬프트 창 닫기">${icon('close')}</button></div>`;
 $('#writerTitle',d).textContent=title;
 $('.writer-top button',d).onclick=()=>d.close();
 d.scrollTop=0;
 if(!d.open)d.showModal();
 return d;
}

function writerActions(d,actions='',{draft=false,savedId}={}){
 d.insertAdjacentHTML('beforeend',`<div class="confirm">
  ${savedId?'<button class="delete-prompt">삭제</button>':''}
  ${draft?'':'<button class="close-writer">닫기</button>'}
  ${actions}
 </div>`);
 if(!draft)$('.close-writer',d).onclick=()=>savedId?showLibrary('',savedId):d.close();
}

function writerTabs(d,library=false){
 d.insertAdjacentHTML('beforeend',`<div class="writer-tabs">
  <button aria-pressed="${!library}">작성 중</button>
  <button aria-pressed="${library}">저장한 프롬프트</button>
 </div>`);
 const [draft,list]=$$('.writer-tabs button',d);
 draft.onclick=()=>openWriter();
 list.onclick=()=>showLibrary();
}

async function showLibrary(message='',focusId){
 const d=writerFrame('내 프롬프트');
 writerTabs(d,true);
 d.insertAdjacentHTML('beforeend','<div class="library-status" role="status"></div><div class="prompt-list" role="region" aria-label="저장한 프롬프트 목록"></div>');
 writerActions(d);
 const status=$('.library-status',d), list=$('.prompt-list',d);
 status.textContent='목록을 불러오고 있어요.';
 try{
  const entries=await api('/prompts');
  status.textContent=message||(entries.length?'':'아직 저장한 프롬프트가 없어요.');
  for(const entry of entries){
   const row=document.createElement('button');
   row.innerHTML=icon('document',19)+'<span></span>'+icon('down',17);
   $('span',row).textContent=entry.title;
   row.onclick=async()=>{
    row.disabled=true;
    try{
     const prompt=await api('/prompts/'+entry.id);
     if(row.isConnected&&d.open)openWriter(null,null,prompt);
    }catch{
     status.textContent='프롬프트를 불러오지 못했어요.';
     row.disabled=false;
    }
   };
   list.append(row);
   if(entry.id===focusId&&d.open)row.focus();
  }
 }catch{status.textContent='목록을 불러오지 못했어요. 다시 시도해 주세요.'}
}

function promptDraft(){
 return {title:draftTitle,content:currentDraftText(),items:promptItems(picks)};
}

function promptLoginState(input){
 if(picks.size)return {accountId:currentUser?.accountId??null,draft:input??promptDraft()};
 return suspendedPrompt;
}

function promptSessionChanged(previous){
 if(previous){
  const draft=picks.size&&!draftSaved?promptDraft():null;
  const edit=addingTerms?editedPromptWithTerms(true):
   ($('#writer').open&&editorDirty?captureEditor?.():null);
  suspendedPrompt=!currentUser&&previous.accountId&&(draft||edit?.dirty)
   ?{accountId:previous.accountId,draft,edit}:null;
  resetPromptWorkspace();
  if(suspendedPrompt){
   openAccountDialog();
   $('#accountDialog p').textContent='로그인이 만료됐어요. 같은 계정으로 다시 로그인하면 이 탭에서 수정 중이던 프롬프트를 복원할 수 있어요.';
  }
 }else if(currentUser&&suspendedPrompt){
  const pending=suspendedPrompt;
  suspendedPrompt=null;
  if(!picks.size)restorePrompt(pending);
  updatePromptWarning();
 }
}

function restorePrompt({accountId,draft,edit}){
 if(accountId!==null&&accountId!==currentUser.accountId)return;
 if(draft){
  picks.clear();
  for(const {termId,promptText} of draft.items)picks.set(termId,promptText);
  draftTitle=draft.title;
  edited={source:[...picks.values()].join('\n\n'),value:draft.content};
  picksChanged();
 }
 if(edit){
  openWriter(null,null,edit);
  $('#writer .copy-status').textContent='수정 내용을 복원했어요. 확인한 뒤 저장해 주세요.';
 }else if(draft&&page!=='suggestions'&&page!=='applied')openWriter();
}

// Consume the login handoff once. An ordinary reload always starts empty.
function resumePrompt(){
 try{localStorage.removeItem('tb-picks')}catch{}
 const reload=performance.getEntriesByType('navigation')[0]?.type==='reload';
 let input,discarded;
 try{
  input=sessionStorage.getItem('pending-prompt');
  sessionStorage.removeItem('pending-prompt');
  discarded=sessionStorage.getItem('prompt-discarded');
  sessionStorage.removeItem('prompt-discarded');
 }catch{return}
 if(reload){
  if(discarded||input)notify('새로고침으로 저장하지 않은 프롬프트가 지워졌어요.');
  return;
 }
 if(!currentUser||!input)return;
 try{
  suspendedPrompt=null;
  restorePrompt(JSON.parse(input));
 }catch{notify('작성 중인 문장을 불러오지 못했어요.')}
}

window.addEventListener('pageshow',event=>{
 if(!event.persisted)return;
 // Back from a cancelled login, with the original page still in memory.
 try{sessionStorage.removeItem('pending-prompt');sessionStorage.removeItem('prompt-discarded')}catch{}
 updatePromptWarning();
});

function openWriter(t,card,snapshot){
 const combined=!t;
 const selection=snapshot?new Map(snapshot.items.map(item=>[item.termId,item.promptText])):picks;
 const d=writerFrame(t?t.ko+' 프롬프트':snapshot?.id?'저장한 프롬프트':'내 프롬프트',snapshot?.dirty);
 if(combined&&currentUser)writerTabs(d,!!snapshot?.id);
 if(combined&&!selection.size){
  d.insertAdjacentHTML('beforeend','<p>마음에 드는 블록에서 <b>+ 담기</b>를 눌러 보세요. 여러 용어와 설정을 한 번에 복사할 수 있어요.</p>');
  writerActions(d,'<button class="browse">둘러보기</button>',{draft:true});
  $('.browse',d).onclick=()=>{d.close();navigate('find')};
  return;
 }
 if(combined){
  d.insertAdjacentHTML('beforeend',`<label class="prompt-name">프롬프트 이름<input id="promptName" placeholder="예) 로그인" maxlength="200" autocomplete="off"></label>
   <div class="basket"></div>`);
 }
 d.insertAdjacentHTML('beforeend',`<label for="draft">원하는 대상과 동작에 맞게 수정해 보세요.</label>
  <textarea id="draft" autocomplete="off" rows="${combined?7:6}" maxlength="${combined?4000000:16000}"></textarea>
  <div class="draft-warning" hidden>저장하지 않은 프롬프트는 새로고침하면 사라져요.</div>
  <div class="copy-status" role="status"></div>`);
 writerActions(d,`
  ${combined&&!snapshot?'<button class="clear-draft">전체 지우기</button>':''}
  ${combined?'':'<button class="include">내 프롬프트에 담기</button>'}
  <button class="copyNow">${icon('duplicate',17)}복사하기</button>
  ${combined?`<button class="save-prompt">${currentUser?'저장':'로그인하고 저장'}</button>`:''}
 `,{draft:combined&&!snapshot?.id,savedId:snapshot?.id});
 const draft=$('#draft',d),status=$('.copy-status',d);
 const compose=()=>[...selection.values()].join('\n\n');
 draft.value=t?promptText(t,card):snapshot?.content??currentDraftText();
 updatePromptWarning();
 draft.oninput=()=>{
  status.textContent='';
  if(combined&&!snapshot){
   edited={source:compose(),value:draft.value};
   draftSaved=false;
  }else editorDirty=true;
  updatePromptWarning();
 };
 if(combined){
  if(!snapshot)$('.clear-draft',d).onclick=()=>{
   popup('작성 중인 프롬프트를 지울까요?','담은 용어와 입력한 이름, 본문을 모두 지워요. 저장한 프롬프트는 그대로 남아요.','전체 지우기',()=>{
    picks.clear();
    picksChanged();
    openWriter();
    $('.browse',d).focus();
   });
  };
  const name=$('#promptName',d);
  name.value=snapshot?.title??draftTitle;
  name.oninput=()=>{
   if(!snapshot){draftTitle=name.value;draftSaved=false}
   else editorDirty=true;
   status.textContent='';
   updatePromptWarning();
  };
  for(const [id,line] of selection){
   const b=document.createElement('button');
   const label=terms.find(x=>x.id===id)?.ko||id;
   b.textContent=label;
   b.insertAdjacentHTML('beforeend',icon('close',15));
   b.setAttribute('aria-label',label+' 빼기');
   b.onclick=()=>{
    if(snapshot&&selection.size===1){status.textContent='용어를 하나 이상 남겨 주세요.';return}
    selection.delete(id);
    b.remove();
    draft.value=draft.value.replace(line,'').replace(/\n{3,}/g,'\n\n').trim();
    if(!snapshot){
     picksChanged();
     if(!selection.size){openWriter();return}
     edited={source:compose(),value:draft.value};
    }else{editorDirty=true;updatePromptWarning()}
    status.textContent='목록에서 뺐어요. 직접 고친 문장은 남아 있을 수 있어요.';
   };
   $('.basket',d).append(b);
  }
  if(snapshot){
   $('.basket',d).insertAdjacentHTML('beforeend','<button class="add-terms"><span aria-hidden="true">+</span>용어 추가</button>');
   $('.add-terms',d).onclick=()=>startAddingTerms(snapshot.id,name.value,draft.value,selection);
  }
  if(snapshot?.id)captureEditor=()=>({
   id:snapshot.id,title:name.value,content:draft.value,items:promptItems(selection),dirty:true
  });
  const save=$('.save-prompt',d);
  save.onclick=async()=>{
   if(!currentUser){
    signIn({title:name.value,content:draft.value,items:promptItems(selection)});
    return;
   }
   const title=name.value.trim();
   if(!title){status.textContent='프롬프트 이름을 입력해 주세요.';name.focus();return}
   if(!draft.value.trim()){status.textContent='저장할 문장을 입력해 주세요.';draft.focus();return}
   const input={title,content:draft.value,items:promptItems(selection)};
   save.disabled=true;
   try{
    const id=snapshot?.id;
    await api(id?'/prompts/'+id:'/prompts',id?'PUT':'POST',input);
    const unchanged=name.value.trim()===title&&draft.value===input.content&&selection.size===input.items.length;
    if(!id&&unchanged&&save.isConnected){
     draftSaved=true;
     updatePromptWarning();
    }
    if(save.isConnected&&d.open){
     if(unchanged)showLibrary('저장했어요.');
     else{
      status.textContent='이전 내용을 저장했어요. 방금 수정한 내용은 다시 저장해 주세요.';
      save.disabled=false;
     }
    }
   }catch(error){
    status.textContent=error.status===401?'다시 로그인해 주세요.':'저장하지 못했어요. 내용을 확인하고 다시 시도해 주세요.';
    save.disabled=false;
   }
  };
  if(snapshot?.id)$('.delete-prompt',d).onclick=()=>{
   popup('저장한 프롬프트를 삭제할까요?','삭제한 프롬프트는 복구할 수 없어요.','삭제',async()=>{
    try{
     await api('/prompts/'+snapshot.id,'DELETE');
     if(d.open&&save.isConnected)showLibrary('삭제했어요.');
    }catch{status.textContent='삭제하지 못했어요. 다시 시도해 주세요.'}
   });
  };
 }else{
  const include=$('.include',d);
  if(addingTerms?.existing.has(t.id)){
   include.hidden=true;
   status.textContent='편집 중인 프롬프트에 이미 담긴 용어예요.';
  }else if(activePicks().has(t.id))include.textContent='담은 문장 바꾸기';
  else if(addingTerms)include.textContent='편집 중인 프롬프트에 담기';
  include.onclick=()=>{
   if(!draft.value.trim()){status.textContent='담을 문장을 입력해 주세요.';return}
   activePicks().set(t.id,draft.value.trim());
   picksChanged();
   d.close();
   notify(addingTerms?'편집 중인 프롬프트에 담았어요.':'내 프롬프트에 담았어요.');
  };
 }
 $('.copyNow',d).onclick=async()=>{
  if(!draft.value.trim()){status.textContent='복사할 문장을 입력해 주세요.';return}
  let ok=false;
  try{await navigator.clipboard.writeText(draft.value);ok=true}catch{draft.focus();draft.select();try{ok=document.execCommand('copy')}catch{}}
  status.textContent=ok?'복사했어요. AI 채팅창에 붙여 넣어 보세요.':'문장을 선택했어요. 기기의 복사 기능을 사용해 주세요.';
 };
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
  grid.innerHTML='<div class="empty"><b>비슷한 용어를 찾지 못했어요.</b><p>“유리”, “빛 번짐”, “옆으로 넘기는 사진”처럼 짧게 적어 보세요.</p><button class="play mint">전체 용어 보기</button><button class="play to-board">건의함 가기</button></div>';
  $('.empty button').onclick=()=>searchFor('');
  $('.to-board').onclick=()=>navigate('suggestions');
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
 $('#mine').onclick=()=>addingTerms?finishAddingTerms(true):openWriter();
 $('#termPicker .apply-terms').onclick=()=>finishAddingTerms(true);
 $('#termPicker .cancel-terms').onclick=()=>finishAddingTerms(false);

 $('#search').onclick=()=>{if(page!=='find')navigate('find');q.focus();q.select()};
 $('#ideas').replaceChildren(...searchIdeas.map(x=>{
  const b=document.createElement('button');b.textContent=x;b.onclick=()=>searchFor(q.value===x?'':x);return b;
 }));
 document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.target.matches('input,select,textarea')&&!$('dialog[open]')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('#search').click()}
 });
}


'use strict';

const suggestions = (() => {
 const board=document.querySelector('#suggestionBoard');
 const modal=document.querySelector('#suggestionDialog');
 const list=document.querySelector('#suggestionList');
 const status=document.querySelector('#boardStatus');
 const pager=document.querySelector('#boardPager');
 const date=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'});
 const search=document.querySelector('#boardSearch input');
 const myPosts=document.querySelector('#mySuggestions');
 let q='',mine=false,selected=null;
 // Only changed votes are needed to reconstruct this tab's previous order on another page.
 const deferredVotes=new Set();
 let sort='votes',index=0,request=0,nickname='',canApply=false;

 function init(){
  // WebKit can show a keyboard outline when a pointer-opened dialog moves focus.
  // Escape dismisses the dialog without changing how the user entered it.
  function pointerFocus(enabled){
   board.classList.toggle('pointer-focus',enabled);
   modal.classList.toggle('pointer-focus',enabled);
  }
  for(const area of [board,modal]){
   area.addEventListener('pointerdown',()=>pointerFocus(true),true);
  }
  document.addEventListener('keydown',event=>{
   if(['Tab','Enter',' '].includes(event.key))pointerFocus(false);
  },true);
  modal.oncancel=event=>{if(!canClose())event.preventDefault()};
  window.addEventListener('beforeunload',event=>{
   if(modal.open&&dirty()){event.preventDefault();event.returnValue=''}
  });
  $('#applicationNotice').onclick=showApplied;
  updateNotice();
  window.addEventListener('focus',refreshNotice);
  window.setInterval(()=>{if(!document.hidden)refreshNotice()},60000);
  $('#newSuggestion').onclick=()=>currentUser?compose():login(true);
  $('#boardSearch').onsubmit=event=>{
   event.preventDefault();
   q=search.value.trim();
   render();
  };
  search.oninput=()=>{if(q&&!search.value){q='';render()}};
  myPosts.onclick=()=>{mine=!mine;render()};
  $$('#boardTabs button').forEach(button=>button.onclick=()=>{
   sort=button.dataset.page==='applied'?'applied':'votes';
   navigate(button.dataset.page);
  });
  $$('#boardSort button').forEach(button=>button.onclick=()=>{
   if(button.dataset.sort==='votes')deferredVotes.clear();
   sort=button.dataset.sort;
   render();
  });
  $$('#boardPager button').forEach((button,i)=>button.onclick=()=>{
   render(index+(i?1:-1));
   $('.board-controls').scrollIntoView();
  });
 }

 function showApplied(){
  closeAccountDialog();
  mine=true;q='';sort='applied';
  navigate('applied');
 }

 let noticeRequest=0;
 async function refreshNotice(){
  const user=currentUser,ticket=++noticeRequest;
  if(!user){updateNotice();return}
  try{
   const count=await api('/users/me/suggestion-notifications');
   if(user!==currentUser||ticket!==noticeRequest)return;
   user.unreadSuggestions=count;
   updateNotice();
  }catch{ /* Keep the last successful count while offline. */ }
 }

 function updateNotice(){
  const count=currentUser?.unreadSuggestions||0;
  const nav=$('nav [data-page=suggestions]');
  const notice=$('#applicationNotice');
  const link=$('#accountApplications');
  const label=`새로 반영된 내 건의 ${count}건`;
  nav.setAttribute('aria-label',count?'건의함, '+label:'건의함');
  if(count)nav.dataset.unread=count>99?'99+':count;
  else delete nav.dataset.unread;
  notice.hidden=!count;
  notice.textContent=label+' · 글을 열어 확인하세요 →';
  if(link)link.textContent=count?label+' 보기':'반영된 내 건의 보기';
 }

 function login(write=false){
  openAccountDialog();
  $('#googleLogin').onclick=()=>signIn(undefined,write);
  $('#accountDialog p').textContent='로그인하면 용어를 건의하고 다른 사람의 건의를 추천할 수 있어요.';
 }

 let draftSnapshot=null,suspended=null;
 function loginState(write){
  if(board.hidden&&!suspended)return null;
  if(suspended)return {...suspended.board,draft:suspended.draft};
  return {...state(),write};
 }

 function sessionChanged(previous){
  deferredVotes.clear();
  const id=selected;
  if(previous&&modal.open&&draftSnapshot){
   suspended={board:state(),draft:draftSnapshot()};
  }
  const draft=suspended?.draft;
  modal.close();
  modal.replaceChildren();
  modal.removeAttribute('aria-busy');
  selected=null;
  dirty=()=>false;
  draftSnapshot=null;
  nickname=currentUser?.suggestionNickname||'';
  canApply=false;
  updateNotice();
  if(board.hidden)return;
  list.replaceChildren();
  render(index).then(loaded=>{
   if(!loaded||modal.open)return;
   if(draft&&currentUser?.accountId===draft.accountId){
    suspended=null;
    compose(draft.item,draft);
   }else if(!currentUser&&draft){
    login(true);
    $('#accountDialog p').textContent='로그인이 만료됐어요. 같은 계정으로 다시 로그인하면 작성 중인 건의를 이어 쓸 수 있어요.';
   }else if(id)open(id,false);
  });
 }

 function state(){
  return {page,index,sort,q,mine,selected,scroll:window.scrollY};
 }

 function remember(){
  if(!board.hidden&&location.hash==='#'+page)history.replaceState(state(),'');
 }

 async function enter(saved){
  selected=null;
  if(saved?.page!==page){
   if(page==='applied')sort='applied';
   return render();
  }
  ({sort,q,mine}=saved);
  const activePage=page;
  const loaded=await render(saved.index);
  if(!loaded||page!==activePage||modal.open)return;
  window.scrollTo(0,saved.scroll);
  if(saved.draft&&saved.draft.accountId===currentUser?.accountId)compose(saved.draft.item,saved.draft);
  else if(saved.write&&currentUser)compose();
  else if(saved.selected)open(saved.selected,false);
 }

 async function render(next=0){
  const ticket=++request;
  index=next;
  const applied=page==='applied';
  if(!applied&&sort==='applied')sort='votes';
  $('#boardSort [data-sort=applied]').hidden=!applied;
  myPosts.hidden=!currentUser;
  if(!currentUser)mine=false;
  myPosts.setAttribute('aria-pressed',mine);
  search.value=q;
  $$('#boardTabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===page));
  $$('#boardSort button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sort===sort));
  if(list.dataset.page!==page){
   list.dataset.page=page;
   list.replaceChildren();
   pager.hidden=true;
  }
  for(const button of $$('button',pager))button.disabled=true;
  list.setAttribute('aria-busy','true');
  if(!list.children.length)status.textContent='건의를 불러오고 있어요.';
  try{
   const query=new URLSearchParams({page:index});
   if(q)query.set('q',q);
   if(mine)query.set('mine','true');
   const personalOrder=!applied&&sort==='votes'&&deferredVotes.size>0;
   const result=personalOrder
    ?await api('/suggestions/ranking?'+query,'POST',{deferredVotes:[...deferredVotes]})
    :await api(`/suggestions?status=${applied?'applied':'open'}&sort=${sort}&${query}`);
   if(ticket!==request||board.hidden)return;
   refreshNotice();
   canApply=result.canApply;
   nickname=result.nickname;
   if(currentUser)currentUser.suggestionNickname=nickname;
   const total=applied?result.appliedCount:result.openCount;
   const pages=Math.ceil(total/result.pageSize);
   if(index&&index>=pages)return render(Math.max(0,pages-1));
   $('#boardTabs [data-page=suggestions] span').textContent=result.openCount;
   $('#boardTabs [data-page=applied] span').textContent=result.appliedCount;
   status.replaceChildren();
   list.replaceChildren(...result.items.map(row));
   if(!total&&(q||mine)){
    status.innerHTML='<div class="empty"><b>조건에 맞는 건의가 없어요.</b><p>다른 검색어나 게시판을 선택해 보세요.</p><button class="play mint">전체 보기</button></div>';
    $('button',status).onclick=()=>{mine=false;q='';render()};
   }else if(!total){
    status.innerHTML=`<div class="empty">
     <img src="assets/images/suggestion.svg" width="124" height="96" alt="">
     <b>${applied?'아직 반영된 건의가 없어요.':'첫 건의를 기다리고 있어요.'}</b>
     <p>${applied?'새 블록이 만들어지면 여기서 바로 열어 볼 수 있어요.':'이름을 몰라도 괜찮아요. 어디서 본 어떤 모습인지 설명해 주세요.'}</p>
    </div>`;
   }
   pager.hidden=pages<2;
   $('span',pager).textContent=(index+1)+' / '+pages;
   pager.firstElementChild.disabled=index===0;
   pager.lastElementChild.disabled=index+1>=pages;
   remember();
   return true;
  }catch{
   if(ticket!==request||board.hidden)return;
   list.replaceChildren();
   pager.hidden=true;
   status.innerHTML='<div class="empty"><b>건의를 불러오지 못했어요.</b><p>서버 연결을 확인하고 다시 시도해 주세요.</p><button class="play mint">다시 불러오기</button></div>';
   $('button',status).onclick=()=>render(index);
  }finally{
   if(ticket===request)list.removeAttribute('aria-busy');
  }
 }

 function kind(item){
  return item.kind==='term'?'<span class="suggestion-kind">용어</span>':'<span class="suggestion-kind meaning">의미·동작</span>';
 }

 function meta(item){
  return `<span class="suggestion-meta"><b>${escapeHtml(item.nickname)}</b>${item.mine?'<em>내 건의</em>':''}
   ${item.unread?'<em class="new-application">새 반영</em>':''}
   <time datetime="${escapeHtml(item.createdAt)}">${date.format(new Date(item.createdAt))}</time>
   ${item.appliedAt?'<span>'+date.format(new Date(item.appliedAt))+' 반영</span>':''}
   <span>${icon('eye',16)} 조회 ${item.views}</span></span>`;
 }

 function row(item){
  const li=document.createElement('li');
  li.dataset.id=item.id;
  li.innerHTML=`<div class="suggestion-summary">
   <button class="read-suggestion">
    <span class="suggestion-head">${kind(item)}<strong>${escapeHtml(item.title)}</strong></span>
    ${meta(item)}
   </button></div>`;
  $('.read-suggestion',li).onclick=()=>open(item.id);
  if(item.termId)$('.suggestion-summary',li).append(termLink(item));
  li.append(voteButton(item));
  return li;
 }

 // Keep the current rows in place until the reader explicitly changes the list.
 function updateRow(item){
  if(board.hidden)return;
  const original=$(`li[data-id="${item.id}"]`,list);
  if(!original)return;
  if(!!item.termId!==(page==='applied')){render(index);return}
  const focused=document.activeElement;
  const target=focused===original.querySelector('.suggestion-vote')?'.suggestion-vote':'.read-suggestion';
  const restore=original.contains(focused);
  const replacement=row(item);
  original.replaceWith(replacement);
  if(restore)$(target,replacement).focus({preventScroll:true});
 }

 function changed(id,source){
  if(board.hidden)return;
  const show=source.isConnected&&modal.open&&modal.contains(source);
  render(index);
  if(show)open(id,false,'이 건의가 변경되어 최신 내용을 다시 불러왔어요.');
  else notify('건의가 변경되어 목록을 다시 불러왔어요.');
 }

 function voteButton(item,inModal=false,button=document.createElement('button')){
  button.removeAttribute('aria-busy');
  const closed=!!item.termId||item.mine;
  button.className='suggestion-vote';
  button.disabled=closed;
  button.setAttribute('aria-pressed',item.voted);
  button.setAttribute('aria-label',item.title+' · 추천 '+item.votes+'개'+(item.voted&&!closed?', 추천 취소':''));
  button.innerHTML=icon('vote',19)+`<span>${inModal&&item.voted&&!closed?'추천 취소':'추천'}</span> ${item.votes}`;
  if(closed)button.title=item.termId?'반영이 완료된 건의예요.':'내 건의는 추천할 수 없어요.';
  button.onclick=async()=>{
   if(!currentUser){login();return}
   if(button.hasAttribute('aria-busy'))return;
   button.setAttribute('aria-busy','true');
   const voter=currentUser;
   try{
    const updated=await api('/suggestions/'+item.id+'/vote',item.voted?'DELETE':'PUT');
    if(voter!==currentUser)return;
    if(updated.voted!==item.voted&&!deferredVotes.delete(item.id))deferredVotes.add(item.id);
    const inList=$(`li[data-id="${item.id}"] .suggestion-vote`,list);
    if(inList)voteButton(updated,false,inList);
    if(selected===item.id&&modal.open&&$('.suggestion-vote',modal)){
     voteButton(updated,true,$('.suggestion-vote',modal));
     $('.suggestion-error',modal).textContent='';
    }
    if(!inModal)notify(updated.voted?'추천했어요.':'추천을 취소했어요.');
   }catch(error){
    button.removeAttribute('aria-busy');
    if([404,409].includes(error.status)){changed(item.id,button);return}
    const message=error.status===401?'다시 로그인해 주세요.':'추천을 변경하지 못했어요. 다시 시도해 주세요.';
    if(inModal&&button.isConnected)$('.suggestion-error',modal).textContent=message;
    else notify(message);
   }
  };
  return button;
 }

 function termLink(item){
  const button=document.createElement('button');
  button.className='term-link';
  button.textContent=item.termName+' 블록 보기 →';
  button.onclick=async()=>{
   let term=terms.find(t=>t.id===item.termId);
   if(!term?.suggestedBy?.includes(item.nickname)){
    button.disabled=true;
    try{
     setCatalogTerms(await api('/terms'));
     term=terms.find(t=>t.id===item.termId);
    }catch{ /* The cached block may still be available. */ }
    button.disabled=false;
   }
   if(!button.isConnected||board.hidden||(modal.contains(button)&&!modal.open))return;
   if(!term){
    const message='블록을 불러올 수 없어요. 다시 불러와 주세요.';
    if(modal.open)$('.suggestion-error',modal).textContent=message;
    else notify(message);
    return;
   }
   navigate(term.page);
   const card=document.getElementById('term-'+term.id);
   card.focus({preventScroll:true});
   card.scrollIntoView({block:'center'});
  };
  return button;
 }

 let dirty=()=>false;
 function canClose(){
  if(!modal.open)return true;
  if(modal.hasAttribute('aria-busy'))return false;
  return !dirty()||window.confirm('작성 중인 건의를 지우고 닫을까요?');
 }

 function close(){
  if(!canClose())return false;
  modal.close();
  return true;
 }

 function frame(title){
  draftSnapshot=null;
  dirty=()=>false;
  selected=null;
  modal.onclose=null;
  modal.innerHTML=`<div class="writer-top"><h2 id="suggestionTitle">${title}</h2>
   <button aria-label="건의 창 닫기">${icon('close')}</button></div>
   <div class="suggestion-body"></div><div class="suggestion-error" role="alert"></div>`;
  $('.writer-top button',modal).onclick=close;
  modal.showModal();
  modal.scrollTop=0;
  return $('.suggestion-body',modal);
 }

 async function open(id,count=true,message=''){
  const body=frame('건의 보기');
  selected=id;
  remember();
  modal.onclose=()=>{
   if(modal.open||selected!==id)return;
   selected=null;
   remember();
   if(!board.hidden)$(`[data-id="${id}"] .read-suggestion`,list)?.focus({preventScroll:true});
  };
  body.textContent='건의를 불러오고 있어요.';
  try{
   // Only opening a post counts as a view. Sorting and voting never call this endpoint.
   const item=await (count?api('/suggestions/'+id+'/views','POST'):api('/suggestions/'+id));
   updateRow(item);
   if(item.mine&&item.termId)refreshNotice();
   if(!modal.open||!body.isConnected)return;
   $('.suggestion-error',modal).textContent=message;
   body.innerHTML=`<div class="suggestion-head">${kind(item)}<strong>${escapeHtml(item.title)}</strong></div>
    ${meta(item)}
    ${item.details?`<p class="suggestion-details">${escapeHtml(item.details)}</p>`:''}
    <div class="suggestion-actions"></div>`;
   const actions=$('.suggestion-actions',body);
   actions.append(voteButton(item,true));
   if(item.termId){
    actions.append(termLink(item));
   }
   if(item.mine&&!item.termId){
    actions.insertAdjacentHTML('beforeend','<button class="edit-suggestion">수정</button><button class="withdraw">삭제</button>');
    $('.edit-suggestion',actions).onclick=()=>compose(item);
    $('.withdraw',actions).onclick=event=>withdraw(item,event.currentTarget);
   }
   if(canApply)adminControls(body,item);
  }catch(error){
   if(error.status===404){
    body.textContent='삭제된 건의예요.';
    if(!board.hidden)render(index);
   }else body.textContent='건의를 불러오지 못했어요. 다시 시도해 주세요.';
  }
 }

 async function withdraw(item,button){
  if(!window.confirm('이 건의와 받은 추천을 삭제할까요? 삭제하면 되돌릴 수 없어요.'))return;
  button.disabled=true;
  try{
   await api('/suggestions/'+item.id+'?revision='+item.revision,'DELETE');
   if(button.isConnected)modal.close();
   if(!board.hidden)render(index);
   notify('건의를 삭제했어요.');
  }catch(error){
   if([404,409].includes(error.status)){changed(item.id,button);return}
   if(button.isConnected)$('.suggestion-error',modal).textContent='건의를 삭제하지 못했어요. 다시 시도해 주세요.';
   button.disabled=false;
  }
 }

 const clean=value=>value.replace(/^[\s\p{Cf}]+|[\s\p{Cf}]+$/gu,'');
 function nicknameField(input){
  const counter=document.createElement('small');
  counter.className='nickname-count';
  input.before(counter);
  input.oninput=()=>{
   const value=clean(input.value);
   const count=Array.from(value).length;
   counter.textContent=count+' / 20자';
   input.setCustomValidity(!count?'공개 닉네임을 입력해 주세요.':count>20?'닉네임은 20자까지 입력할 수 있어요.':'');
  };
  input.oninput();
 }

 function profile(dialog){
  $('#logout',dialog).insertAdjacentHTML('beforebegin',`<form id="nicknameForm">
   <label>건의 기본 닉네임<input required name="nickname" autocomplete="off" placeholder="최대 20자"></label>
   <button>저장</button>
   <small>다음 건의부터 자동으로 채워져요. 이미 올린 글과 블록의 이름은 그대로예요.</small>
   <div role="status"></div>
  </form>`);
  $('#nicknameForm',dialog).insertAdjacentHTML('beforebegin','<button class="account-action" id="accountApplications"></button>');
  $('#accountApplications',dialog).onclick=showApplied;
  updateNotice();
  refreshNotice();
  const form=$('#nicknameForm',dialog),input=form.elements.nickname;
  input.value=currentUser.suggestionNickname??nickname;
  nicknameField(input);
  form.onsubmit=async event=>{
   event.preventDefault();
   input.oninput();
   if(!form.reportValidity())return;
   const status=$('[role=status]',form);
   const user=currentUser;
   input.disabled=$('button',form).disabled=true;
   try{
    const saved=await api('/users/me/suggestion-nickname','PUT',{nickname:clean(input.value)});
    if(currentUser!==user)return;
    user.suggestionNickname=nickname=input.value=saved.nickname;
    status.textContent='기본 닉네임을 저장했어요.';
   }catch{status.textContent='저장하지 못했어요. 다시 시도해 주세요.'}
   finally{input.disabled=$('button',form).disabled=false}
  };
 }

 function compose(item,draft){
  const body=frame(item?'내 건의 수정':'용어 건의하기');
  body.innerHTML=`<form>
   <div class="writer-tabs" role="group" aria-label="건의 유형">
    <button type="button" data-kind="term">용어 이름</button>
    <button type="button" data-kind="meaning">의미·동작</button>
   </div>
   <label><span class="suggestion-label"></span><input name="title" required maxlength="100" autocomplete="off"></label>
   <label>자세한 설명 <small>(선택)</small>
    <textarea name="details" rows="4" maxlength="2000" placeholder="어떤 상황에서 쓰는지 예를 들어 주세요."></textarea>
   </label>
   <label>공개 닉네임<input name="nickname" required placeholder="최대 20자" autocomplete="off" aria-describedby="nicknameHint"></label>
   <p id="nicknameHint">게시판에 공개되며, 건의가 반영되면 용어 블록에도 표시돼요.</p>
   <div class="confirm"><button type="button">취소</button><button type="submit">${item?'수정 저장':'건의 올리기'}</button></div>
  </form>`;
  const form=$('form',body),fields=form.elements;
  fields.nickname.value=item?.nickname??nickname;
  nicknameField(fields.nickname);
  fields.title.value=item?.title??'';
  fields.details.value=item?.details??'';
  const types=$$('[data-kind]',form);
  types.forEach(b=>b.onclick=()=>{
   types.forEach(option=>option.setAttribute('aria-pressed',option===b));
   const term=b.dataset.kind==='term';
   $('.suggestion-label',form).textContent=term?'추가할 용어':'어떤 모습이나 동작을 찾고 있나요?';
   fields.title.placeholder=term?'예) 무한 스크롤':'예) 아래로 내리면 글이 계속 나타나요';
   fields.title.focus();
  });
  types[item?.kind==='meaning'?1:0].click();
  const values=()=>({
   kind:$('[data-kind][aria-pressed=true]',form).dataset.kind,
   title:fields.title.value,details:fields.details.value,nickname:fields.nickname.value
  });
  const initial=JSON.stringify(values());
  dirty=()=>initial!==JSON.stringify(values());
  $('.confirm button',form).onclick=close;
  // A retry must identify the same write, even when its first response was lost.
  const requestId=item?undefined:(draft?.requestId??crypto.randomUUID());
  const accountId=currentUser.accountId;
  if(draft){
   for(const name of ['title','details','nickname'])fields[name].value=draft.input[name];
   fields.nickname.oninput();
   types[draft.input.kind==='meaning'?1:0].click();
  }
  draftSnapshot=()=>({accountId,item,input:values(),requestId});
  form.onsubmit=async event=>{
   event.preventDefault();
   if(modal.hasAttribute('aria-busy'))return;
   const input={...values(),requestId};
   for(const name of ['title','details','nickname'])input[name]=clean(input[name]);
   const error=$('.suggestion-error',modal);
   if(!input.title||!input.nickname){
    error.textContent='건의 내용과 공개 닉네임을 입력해 주세요.';
    fields[input.title?'nickname':'title'].focus();
    return;
   }
   const submit=$('[type=submit]',form);
   const label=submit.textContent;
   error.textContent='';
   modal.setAttribute('aria-busy','true');
   for(const control of $$('button,input,textarea',modal))control.disabled=true;
   submit.textContent='저장 중…';
   try{
    if(item)await api('/suggestions/'+item.id+'?revision='+item.revision,'PUT',input);
    else await api('/suggestions','POST',input);
   }catch(e){
    error.textContent=e.status===401?'다시 로그인해 주세요.':
     item&&[404,409].includes(e.status)?'이미 변경되거나 삭제된 건의예요. 작성한 내용을 복사한 뒤 최신 글을 확인해 주세요.':
     e.status===409?'같은 요청으로 저장된 글이 있어요. 내 건의에서 확인해 주세요.':
     e.status===400?'입력한 내용을 확인해 주세요.':'저장 결과를 확인하지 못했어요. 그대로 다시 누르면 중복 없이 확인할 수 있어요.';
    return;
   }finally{
    if(form.isConnected){
     modal.removeAttribute('aria-busy');
     for(const control of $$('button,input,textarea',modal))control.disabled=false;
     submit.textContent=label;
    }
   }
   if(!form.isConnected)return;
   dirty=()=>false;
   if(item){
    render(index);
    open(item.id,false);
    notify('건의를 수정했어요.');
    return;
   }
   q='';sort='latest';
   navigate('suggestions');
   notify('건의를 올렸어요.');
  };
 }

 function adminControls(body,item){
  const controls=document.createElement('div');
  controls.className='suggestion-admin';
  body.append(controls);
  if(item.termId){
   controls.innerHTML='<button>반영 취소</button>';
  }else{
   controls.innerHTML=`<label>반영할 용어 블록<input type="search" aria-label="블록 검색" placeholder="한글·영문 이름 검색"><select aria-label="블록 선택"><option value="">블록 선택</option></select></label>
    <button class="play mint">반영하기</button>`;
   const select=$('select',controls);
   const search=$('input',controls);
   search.oninput=()=>{
    const query=search.value.trim().toLowerCase();
    const matches=terms.filter(t=>(t.ko+' '+t.en).toLowerCase().includes(query));
    select.replaceChildren(new Option(matches.length?'블록 선택 ('+matches.length+')':'일치하는 블록 없음',''));
    for(const t of matches)select.add(new Option(`${t.ko} (${t.en})`,t.id));
    if(matches.length===1)select.selectedIndex=1;
   };
   search.oninput();
  }
  const button=$('button',controls);
  const error=$('.suggestion-error',modal);
  button.onclick=async()=>{
   const termId=$('select',controls)?.value;
   if(!item.termId&&!termId){error.textContent='연결할 블록을 선택해 주세요.';return}
   if(item.termId&&!window.confirm('블록 연결을 해제하고 건의 게시판으로 되돌릴까요?'))return;
   button.disabled=true;
   try{
    await api('/suggestions/'+item.id+'/application?revision='+item.revision,item.termId?'DELETE':'PUT',item.termId?undefined:{termId});
   }catch(e){
    if([404,409].includes(e.status)){changed(item.id,button);return}
    error.textContent='반영 상태를 변경하지 못했어요. 권한과 블록을 확인해 주세요.';
    button.disabled=false;
    return;
   }
   let message=item.termId?'건의 게시판으로 되돌렸어요.':'블록에 건의자 닉네임을 표시했어요.';
   try{setCatalogTerms(await api('/terms'))}
   catch{message='반영 상태를 변경했어요. 블록을 보려면 새로고침해 주세요.'}
   if(!controls.isConnected||!modal.open)return;
   sort=item.termId?'votes':'applied';
   navigate(item.termId?'suggestions':'applied');
   notify(message);
  };
 }

 return {init,enter,loginState,sessionChanged,close,profile};
})();

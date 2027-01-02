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
 let sort='votes',index=0,request=0,canApply=false;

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
   if(modal.open&&editor?.isDirty()){event.preventDefault();event.returnValue=''}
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

 let editor=null,suspended=null;
 function loginState(write){
  if(board.hidden&&!suspended)return null;
  if(suspended)return {...suspended.board,draft:suspended.draft};
  return {...state(),write};
 }

 function sessionChanged(previous){
  deferredVotes.clear();
  const id=selected;
  if(previous&&modal.open&&editor){
   suspended={board:state(),draft:editor.snapshot()};
  }
  const draft=suspended?.draft;
  modal.close();
  modal.replaceChildren();
  modal.removeAttribute('aria-busy');
  selected=null;
  editor=null;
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
   if(currentUser)currentUser.suggestionNickname=result.nickname;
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
  if(!terms.some(t=>t.id===item.termId)){
   const note=document.createElement('span');
   note.className='suggestion-meta';
   note.textContent=item.termName+' · 현재 목록에 없는 블록이에요.';
   return note;
  }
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

 function canClose(){
  if(!modal.open)return true;
  if(modal.hasAttribute('aria-busy'))return false;
  return !editor?.isDirty()||window.confirm('작성 중인 건의를 지우고 닫을까요?');
 }

 function close(){
  if(!canClose())return false;
  modal.close();
  return true;
 }

 function frame(title){
  editor=null;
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
   if(canApply)mountSuggestionAdmin(body,item,{
    onConflict:changed,
    onApplied(){
     sort=item.termId?'votes':'applied';
     navigate(item.termId?'suggestions':'applied');
    }
   });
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

 function profile(dialog){
  suggestionEditor.profile(dialog);
  $('#nicknameForm',dialog).insertAdjacentHTML('beforebegin','<button class="account-action" id="accountApplications"></button>');
  $('#accountApplications',dialog).onclick=showApplied;
  updateNotice();
  refreshNotice();
 }

 function compose(item,draft){
  const body=frame(item?'내 건의 수정':'용어 건의하기');
  editor=suggestionEditor.mount(body,item,draft,{close,onSaved(){
   editor=null;
   if(item){
    render(index);
    open(item.id,false);
    notify('건의를 수정했어요.');
    return;
   }
   q='';sort='latest';
   navigate('suggestions');
   notify('건의를 올렸어요.');
  }});
 }

 return {init,enter,loginState,sessionChanged,close,profile};
})();

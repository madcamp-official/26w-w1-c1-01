'use strict';

function mountSuggestionAdmin(body,item,{onConflict,onApplied}){
 const modal=body.closest('dialog');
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
   if([404,409].includes(e.status)){onConflict(item.id,button);return}
   error.textContent='반영 상태를 변경하지 못했어요. 권한과 블록을 확인해 주세요.';
   button.disabled=false;
   return;
  }
  let message=item.termId?'건의 게시판으로 되돌렸어요.':'블록에 건의자 닉네임을 표시했어요.';
  try{setCatalogTerms(await api('/terms'))}
  catch{message='반영 상태를 변경했어요. 블록을 보려면 새로고침해 주세요.'}
  if(!controls.isConnected||!modal.open)return;
  onApplied();
  notify(message);
 };
}

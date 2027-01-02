'use strict';

const suggestionEditor=(()=>{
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
  const form=$('#nicknameForm',dialog),input=form.elements.nickname;
  input.value=currentUser.suggestionNickname??'';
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
    user.suggestionNickname=input.value=saved.nickname;
    status.textContent='기본 닉네임을 저장했어요.';
   }catch{status.textContent='저장하지 못했어요. 다시 시도해 주세요.'}
   finally{input.disabled=$('button',form).disabled=false}
  };
 }

 function mount(body,item,draft,{close,onSaved}){
  const modal=body.closest('dialog');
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
  fields.nickname.value=item?.nickname??currentUser.suggestionNickname??'';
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
  $('.confirm button',form).onclick=close;
  // A retry must identify the same write, even when its first response was lost.
  const requestId=item?undefined:(draft?.requestId??crypto.randomUUID());
  const accountId=currentUser.accountId;
  if(draft){
   for(const name of ['title','details','nickname'])fields[name].value=draft.input[name];
   fields.nickname.oninput();
   types[draft.input.kind==='meaning'?1:0].click();
  }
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

   onSaved();
  };
  return {
   isDirty:()=>initial!==JSON.stringify(values()),
   snapshot:()=>({accountId,item,input:values(),requestId})
  };
 }

 return {profile,mount};
})();

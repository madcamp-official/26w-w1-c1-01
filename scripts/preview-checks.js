'use strict';

// This file runs only in the temporary preview page, with no Node.js access.
async function checkPage(width) {
  const frame = document.createElement('iframe');
  frame.width = width;
  frame.height = 840;
  const loaded = new Promise(resolve => { frame.onload = resolve; });
  frame.src = '/';
  document.body.append(frame);
  await loaded;
  const page = frame.contentDocument;
  const app = frame.contentWindow;
  const find = selector => page.querySelector(selector);
  const warnsOnLeave = () => !app.dispatchEvent(new app.Event('beforeunload',{cancelable:true}));
  const check = (condition, label) => {
    if (!condition) throw new Error(width + 'px ' + label);
  };
  try {
    for (let n = 0; n < 100 && !find('.grid article'); n++) {
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    check(find('.grid article'), '용어 목록');
    check([...page.querySelectorAll('nav button')].map(b=>b.dataset.page).join(',') === 'ui,design,motion,game,suggestions',
      '분야 메뉴');
    app.navigate('code',false);
    check(find('#total').textContent === '전체 용어 63개' && app.matching('').every(t=>t.page !== 'code'),
      '이전 분야 주소에서 홈으로 이동 및 검색 목록 확인');
    const font = '700 16px "Pretendard Variable"';
    const faces = await page.fonts.load(font,'용어블록');
    await page.fonts.ready;
    check(faces.some(face => face.status === 'loaded') && page.fonts.check(font,'용어블록')
      && app.getComputedStyle(find('h1')).fontFamily.startsWith('"Pretendard Variable"'),
      '내장 Pretendard 웹폰트 로드와 적용');
    for (const id of ['toast','glow','flip']) {
      const title = find('#title-'+id);
      const style = app.getComputedStyle(title);
      check(style.webkitTextStrokeWidth === '0px' && style.fontSynthesis === 'none'
        && style.fontFamily.startsWith('"Pretendard Variable"') && style.fontWeight === '700'
        && page.fonts.check('700 '+style.fontSize+' "Pretendard Variable"', title.textContent),
        id+' 카드 제목에 실제 글꼴 굵기를 사용하고 윤곽선 중복 방지');
    }
    const images = [...page.images].filter(image => image.hasAttribute('src'));
    await Promise.all(images.map(image => image.decode()));
    check(images.length >= 2 && images.every(image => image.naturalWidth > 0), '이미지 로딩');
    const layout = () => ['.brand','#saved','main'].map(selector => {
      const { left, width } = find(selector).getBoundingClientRect();
      return [left,width].join(',');
    }).join('|');
    const homeLayout = layout();
    find('#saved').click();
    check([...page.querySelectorAll('#filters button')].map(b=>b.textContent).join(',') === '전체,UI,디자인,모션,게임 디자인',
      '북마크 분야 필터');
    check(find('.grid .empty') && layout() === homeLayout, '빈 북마크 이동 시 가로 위치 유지');
    find('nav [data-page="ui"]').click();
    find('#term-toggle .switch').click();
    check(find('#term-toggle output').textContent === '꺼짐', '토글 체험');
    find('#term-button .save').click();
    const uiLayout = layout();
    find('#saved').click();
    check(find('#term-button') && layout() === uiLayout, '용어가 있는 북마크 이동 시 가로 위치 유지');
    find('#term-button .save').click();
    check(find('.grid .empty') && layout() === uiLayout, '마지막 북마크 해제 시 가로 위치 유지');
    find('.brand').click();
    const search = find('#look');
    search.value = '토스트';
    search.dispatchEvent(new Event('input'));
    const button = find('#term-toast .demo button');
    const message = find('#term-toast .pop-message');
    check(button && message, '토스트 검색');
    const start = button.getBoundingClientRect();
    const stationary = () => {
      const rect = button.getBoundingClientRect();
      return rect.x === start.x && rect.y === start.y;
    };
    button.click();
    check(message.textContent && stationary(), '토스트 표시와 버튼 위치');
    const opacity = () => Number(frame.contentWindow.getComputedStyle(message).opacity);
    if (!frame.contentWindow.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const [fade] = message.getAnimations();
      const { delay, duration } = fade.effect.getTiming();
      fade.pause();
      fade.currentTime = delay / 2;
      check(opacity() === 1, '페이드 전 토스트 표시');
      fade.currentTime = delay + duration / 2;
      check(opacity() > 0 && opacity() < 1 && stationary(), '토스트 페이드 아웃');
      button.click();
      check(opacity() === 1 && stationary(), '페이드 도중 다시 눌러 토스트 표시');
    }
    await new Promise(resolve => setTimeout(resolve, 1600));
    check(!message.textContent && stationary(), '토스트 자동 닫기와 버튼 위치');
    find('#term-toast .inspect').click();
    check(find('#writer').open && find('#draft').value.includes('토스트'), '프롬프트 보기');
    find('#writer .include').click();
    search.value = '버튼';
    search.dispatchEvent(new Event('input'));
    find('#term-button .pick').click();
    find('#mine').click();
    check(find('#writer #promptName') && find('#draft').value.includes('토스트'), '내 프롬프트 작성');
    find('#promptName').value = '로그인';
    find('#promptName').dispatchEvent(new Event('input'));
    find('#draft').value = '직접 작성한 문장';
    find('#draft').dispatchEvent(new Event('input'));
    check(warnsOnLeave() && !find('.draft-warning').hidden, '새로고침 전 초안 소실 안내');
    check(!app.localStorage.getItem('tb-picks') && !app.sessionStorage.getItem('pending-prompt'), '비로그인 초안 자동 저장 방지');
    check(!find('#writer .close-writer') && find('#writer .confirm > .clear-draft:first-child'), '작성 중 하단 버튼 배치');
    find('#writer .writer-top button').click();
    check(!find('#writer').open && find('#pickedCount').textContent === '2', '닫을 때 목록 유지');
    find('#mine').click();
    find('#writer .clear-draft').click();
    find('#popup .confirm button:first-child').click();
    check(find('#promptName').value === '로그인' && find('#draft').value === '직접 작성한 문장'
      && page.querySelectorAll('#writer .basket button').length === 2, '전체 지우기 취소');
    find('#writer .clear-draft').click();
    find('#popup .confirm button:last-child').click();
    check(find('#pickedCount').textContent === '0' && find('#writer .browse') && !find('#draft')
      && find('#term-button .pick').getAttribute('aria-pressed') === 'false'
      && !warnsOnLeave(), '작성 중인 목록 전체 지우기');
    check(!find('#writer .close-writer') && !find('#writer .clear-draft'), '빈 작성 목록 하단 버튼');
    find('#writer .writer-top button').click();
    find('#term-button .pick').click();
    find('#mine').click();
    check(!find('#promptName').value && find('#draft').value.includes('버튼'), '이름과 본문 초기화');
    find('#writer .basket button').click();
    find('#writer .writer-top button').click();

    find('nav [data-page="motion"]').click();
    const spinner = find('#term-spin .spin');
    const status = find('#term-spin .spin-status');
    const checkmark = spinner.querySelector('svg');
    const play = find('#term-spin .demo button');
    const spinStyle = frame.contentWindow.getComputedStyle(spinner);
    const visible = () => spinStyle.visibility === 'visible';
    const checked = () => checkmark.getBoundingClientRect().width > 0;
    const playY = play.getBoundingClientRect().y;
    const center = element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return [x + width / 2, y + height / 2];
    };
    const origin = center(spinner);
    check(!visible() && !status.textContent, '재생 전 스피너 숨김');
    for (let i = 0; i < 2; i++) {
      play.click();
      if (!frame.contentWindow.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const [rotation] = spinner.getAnimations();
        check(rotation && visible() && !checked() && !status.textContent, '스피너 표시와 회전 시작');
        const { duration, iterations } = rotation.effect.getTiming();
        check(duration * iterations === 2000, '스피너 2초 재생');
        rotation.currentTime = duration / 4;
        check(new DOMMatrix(spinStyle.transform).b > 0.99, '스피너 90도 회전');
        play.click();
        check(rotation.currentTime === 0 && !checked(), '회전 중 다시 재생');
        check(visible() && play.getBoundingClientRect().y === playY, '스피너 재생 중 버튼 위치');
        rotation.finish();
        await rotation.finished;
      }
      check(visible() && checked() && status.textContent === '완료', '회전 후 체크 표시와 완료 문구');
      check(center(checkmark).every((n, axis) => Math.abs(n - origin[axis]) < 0.1), '체크 표시 중앙 정렬');
      check(play.getBoundingClientRect().y === playY, '완료 후 버튼 위치');
    }

    find('nav [data-page="ui"]').click();
    for (const id of ['drawer', 'sheet', 'fab']) {
      const demo = find('#term-' + id + ' .demo');
      const open = demo.querySelector('button');
      const overlay = demo.querySelector('.mini-overlay');
      const panel = demo.querySelector('.panel-' + id);
      open.click();
      panel.querySelector('b').click();
      check(!overlay.hidden, id + ' 문구 클릭');
      panel.click();
      check(!overlay.hidden, id + ' 패널 여백 클릭');
      panel.querySelector('button svg').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      check(overlay.hidden && page.activeElement === open, id + ' 닫기 아이콘과 포커스 복원');
      open.click();
      overlay.click();
      check(overlay.hidden, id + ' 바깥 배경 클릭');
      open.click();
      page.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      check(overlay.hidden, id + ' Esc');
    }

    find('nav [data-page="suggestions"]').click();
    find('#newSuggestion').click();
    check(find('#accountDialog').open && find('#googleLogin') && !find('#suggestionDialog').open,
      '비로그인 건의 시 로그인 안내');
    find('#accountDialog').close();
    find('nav [data-page="ui"]').click();

    // Exercise the account UI in this isolated iframe without contacting a real account.
    const items = [{termId:'button', promptText:'로그인 버튼'}, {termId:'glass', promptText:'유리 배경'}];
    const entries = Array.from({length:40}, (_,i) => ({id:i+1,title:'프롬프트 '+(i+1)}));
    const requests = [];
    app.api = async (path, method, body) => {
      check(path !== '/prompt-items', '초안 API 호출 금지');
      if (method) requests.push({path, method, body});
      if (path === '/prompts') return entries;
      if (path === '/prompts/40') return {...entries[39],content:'저장한 문장',items};
      return {'/users/me':{accountId:1,name:'테스트'}, '/bookmarks':[], '/progress':[]}[path];
    };
    app.sessionStorage.setItem('pending-prompt',JSON.stringify({accountId:null,draft:{title:'로그인',content:'직접 작성한 문장',items}}));
    await app.loadAccount();
    app.resumePrompt();
    check(find('#writer').open && find('#promptName').value === '로그인' && find('#draft').value === '직접 작성한 문장'
      && find('#pickedCount').textContent === '2' && !app.sessionStorage.getItem('pending-prompt'), '로그인 후 초안 복원과 임시 데이터 삭제');
    find('#writer .writer-top button').click();
    find('#mine').click();
    check(find('#writer .save-prompt').textContent === '저장' && find('#draft').value === '직접 작성한 문장'
      && warnsOnLeave(), '로그인 후 작성창 다시 열기');
    const actionStyle = button => {
      const style = app.getComputedStyle(button);
      return [button.offsetLeft,style.color,style.border,style.borderRadius,style.padding,style.boxShadow].join('|');
    };
    const clear = find('#writer .confirm > .clear-draft:first-child');
    const clearStyle = actionStyle(clear);
    check(!find('#writer .close-writer') && clear.offsetTop === find('#writer .save-prompt').offsetTop, '작성 중 버튼 정렬');
    clear.click();
    find('#popup .confirm button:last-child').click();
    await Promise.resolve();
    check(!requests.length && !warnsOnLeave(), '로그인 후에도 작성 목록만 비우기');
    await app.showLibrary();
    const list = find('#writer .prompt-list');
    const footer = find('#writer .close-writer');
    const footerTop = footer.getBoundingClientRect().top;
    check(list.children.length === 40 && list.scrollHeight > list.clientHeight && list.clientHeight > 0
      && app.getComputedStyle(list).overflowY === 'auto', '저장 목록 스크롤');
    list.scrollTop = list.scrollHeight;
    check(list.scrollTop > 0 && footer.getBoundingClientRect().top === footerTop
      && find('#writer').scrollHeight <= find('#writer').clientHeight, '목록만 스크롤');
    await list.lastElementChild.onclick();
    check(!find('#writer .clear-draft') && find('#writer .save-prompt').textContent === '저장'
      && find('#draft').value === '저장한 문장', '저장한 프롬프트 편집');
    check(actionStyle(find('#writer .confirm > .delete-prompt:first-child')) === clearStyle, '전체 지우기와 삭제 디자인 일치');
    check(find('#writer').scrollWidth <= find('#writer').clientWidth, '프롬프트 버튼 너비');
    const picker = find('#termPicker');
    find('#writer .add-terms').click();
    check(!find('#writer').open && !picker.hidden && !warnsOnLeave()
      && find('#term-button .pick').disabled && find('#pickedCount').textContent === '2', '저장한 용어 선택 표시');
    find('#term-button .inspect').click();
    check(find('#writer .include').hidden, '기존 용어 중복 추가 방지');
    find('#writer .close-writer').click();
    find('#term-toggle .pick').click();
    check(warnsOnLeave() && find('#pickedCount').textContent === '3', '용어 선택 중 새로고침 경고');
    find('#term-toggle .pick').click();
    check(!warnsOnLeave() && find('#pickedCount').textContent === '2', '새 용어 선택 해제');
    find('#term-toggle .pick').click();
    find('#termPicker .cancel-terms').click();
    check(find('#writer').open && picker.hidden && find('#draft').value === '저장한 문장'
      && !warnsOnLeave() && find('#pickedCount').textContent === '0', '선택 취소 후 수정 전 상태 복원');
    find('#writer .basket button').click();
    find('#writer .add-terms').click();
    check(warnsOnLeave() && !find('#term-button .pick').disabled, '기존 용어를 뺀 후에도 편집 상태 유지');
    find('#term-button .pick').click();
    find('#termPicker .apply-terms').click();
    check(warnsOnLeave() && !find('#writer .draft-warning').hidden
      && find('#draft').value.startsWith('저장한 문장\n\n버튼'), '용어를 다시 담고 돌아오면 저장 전 경고 유지');
    await find('#writer .close-writer').onclick();
    check(find('#writer').open && find('#writer .prompt-list')?.children.length === 40
      && !find('#draft') && !warnsOnLeave() && !requests.length, '저장 없이 편집을 닫으면 저장한 목록으로 복귀');
    check(page.activeElement === find('#writer .prompt-list button:last-child'), '편집한 항목으로 포커스 복원');
    find('#writer .close-writer').click();
    check(!find('#writer').open, '목록에서 닫으면 프롬프트 창 닫기');

    const type = (selector, text) => {
      const input = find(selector);
      input.value = text;
      input.dispatchEvent(new Event('input'));
    };
    find('#term-drawer .pick').click();
    find('#mine').click();
    type('#promptName','별도 초안');
    type('#draft','초안 본문');
    await app.showLibrary();
    await find('#writer .prompt-list button:last-child').onclick();
    const title = '<로그인> '.repeat(30).trim();
    type('#promptName',title);
    type('#draft','편집한 본문');
    find('#writer .add-terms').click();
    check(find('#termPicker strong').textContent === title && picker.scrollWidth <= picker.clientWidth
      && find('#term-drawer .pick').getAttribute('aria-pressed') === 'false', '긴 이름 표시와 별도 초안 분리');
    find('#term-toggle .pick').click();
    find('nav [data-page="motion"]').click();
    find('#search').click();
    type('#look','토스트');
    find('#term-toast .inspect').click();
    type('#draft','직접 고친 토스트 문장');
    find('#writer .include').click();
    check(!find('#writer').open && find('#pickedCount').textContent === '4'
      && find('#term-toast .pick').getAttribute('aria-pressed') === 'true', '검색 후 수정한 문장 추가');
    find('#termPicker .apply-terms').click();
    const content = find('#draft').value;
    check(!requests.length && picker.hidden && find('#promptName').value === title
      && content.startsWith('편집한 본문\n\n토글') && content.endsWith('\n\n직접 고친 토스트 문장')
      && find('#pickedCount').textContent === '1', '편집 복귀 시 이름과 본문 유지 및 선택 순서');
    find('#writer .add-terms').click();
    check(find('#term-toast .pick').disabled, '재진입 시 추가한 용어 중복 방지');
    type('#look','스피너');
    find('#term-spin .pick').click();
    find('#termPicker .cancel-terms').click();
    check(find('#draft').value === content && find('#promptName').value === title, '선택 취소 시 이전 편집 내용 보존');
    find('#writer .add-terms').click();
    find('#mine').click();
    await find('#writer .save-prompt').onclick();
    const [update] = requests;
    check(requests.length === 1 && update.path === '/prompts/40' && update.method === 'PUT'
      && update.body.title === title && update.body.content === content
      && update.body.items.map(item => item.termId).join() === 'button,glass,toggle,toast'
      && update.body.items[3].promptText === '직접 고친 토스트 문장', '같은 저장본에 한 번만 수정 요청');
    find('#writer .writer-tabs button').click();
    check(find('#promptName').value === '별도 초안' && find('#draft').value === '초안 본문'
      && page.querySelectorAll('#writer .basket button').length === 1, '용어 추가 후에도 별도 초안 유지');
    find('#writer').close();
    await checkSuggestions(app,find,check);
    await checkAccountChange(app,find,check,items);
  } finally {
    frame.remove();
  }
}

async function checkAccountChange(app,find,check,items) {
  find('#suggestionDialog').close();
  app.navigate('ui');
  let account = {accountId:1,name:'첫 계정'};
  const updates = [];
  app.api = async (path,method,body) => {
    if (method === 'PUT') {
      if (!account) {
        await app.checkSession();
        throw Object.assign(Error('expired'),{status:401});
      }
      updates.push({path,body});
      return;
    }
    if (path === '/users/me') {
      if (!account) throw Object.assign(Error('signed out'),{status:401});
      return account;
    }
    if (path === '/prompts') return [];
    if (path === '/users/me/suggestion-notifications') return 0;
    return [];
  };
  find('#mine').click();
  check(find('#draft').value === '초안 본문','첫 계정의 프롬프트 확인');
  await find('.save-prompt').onclick();
  account = null;
  await app.checkSession();
  check(!find('#writer').open && !find('#draft') && find('#pickedCount').textContent === '0',
    '다른 탭 로그아웃 시 편집창과 담은 용어 초기화');
  find('#mine').click();
  check(!find('#draft') && !find('#promptName'),'로그아웃 후 비로그인 화면에 이전 계정 내용 없음');
  find('#writer').close();
  account = {accountId:2,name:'다른 계정',picture:'/assets/images/mark.svg'};
  await app.checkSession();
  find('#profile').click();
  const avatars = ['#profile','.account-avatar'];
  const photosLoaded = () => avatars.every(selector => {
    const image = find(selector+' img');
    return image?.naturalWidth && image.offsetWidth && image.referrerPolicy === 'no-referrer';
  });
  for (let i=0; i<50 && !photosLoaded(); i++) await new Promise(resolve=>setTimeout(resolve,10));
  check(photosLoaded(), '프로필 버튼과 계정 창 사진 표시');
  account = {...account,picture:'/assets/images/missing-avatar.svg'};
  await app.checkSession();
  await new Promise(resolve=>setTimeout(resolve,50));
  check(avatars.every(selector => find(selector+' .profile-default')?.offsetWidth && !find(selector+' img')),
    '같은 계정의 사진 변경과 불러오기 실패 시 기본 아이콘 표시');
  find('#accountDialog').close();
  find('#mine').click();
  check(!find('#draft') && !find('#promptName') && !app.sessionStorage.getItem('pending-prompt'),
    '계정 전환 시 저장한 프롬프트가 새 계정에 남지 않음');
  find('#writer').close();
  app.openWriter(null,null,{id:40,title:'비공개 제목',content:'본문',items});
  find('.add-terms').click();
  account = {accountId:3,name:'세 번째 계정'};
  await app.checkSession();
  check(find('#termPicker').hidden && !find('#termPicker strong').textContent
    && find('#pickedCount').textContent === '0','계정 전환 시 용어 추가 중인 제목과 선택 삭제');

  const edit = () => {
    app.openWriter(null,null,{id:40,title:'저장본',content:'원래 내용',items});
    find('#promptName').value = '수정 중인 이름';
    find('#promptName').dispatchEvent(new Event('input'));
    find('#draft').value = '만료 직전 수정';
    find('#draft').dispatchEvent(new Event('input'));
    find('#writer .basket button').click();
  };
  edit();
  account = null;
  await find('.save-prompt').onclick();
  check(!find('#writer').open && !find('#draft') && find('#accountDialog').open
    && find('#accountDialog p').textContent.includes('같은 계정'), '저장 중 인증 만료 안내와 편집 내용 숨김');
  const pending = app.promptLoginState();
  check(pending.accountId === 3 && pending.edit.id === 40 && !app.sessionStorage.getItem('pending-prompt'),
    '재로그인 전에는 저장본 편집 내용을 메모리에만 보관');
  find('#accountDialog').close();
  app.sessionStorage.setItem('pending-prompt', JSON.stringify(pending));
  account = {accountId:3,name:'세 번째 계정'};
  await app.loadAccount();
  app.resumePrompt();
  check(!updates.length && find('#writer').open && find('#promptName').value === '수정 중인 이름'
    && find('#draft').value === '만료 직전 수정' && app.hasUnsavedPrompt()
    && !app.sessionStorage.getItem('pending-prompt'), '같은 계정 재로그인 후 일회성 복원과 자동 저장 방지');
  await find('.save-prompt').onclick();
  check(updates.length === 1 && updates[0].path === '/prompts/40'
    && updates[0].body.items.map(item=>item.termId).join() === 'glass', '복원 후 원래 저장본에 변경된 용어 순서 저장');

  edit();
  find('.add-terms').click();
  find('#term-button .pick').click();
  account = null;
  await app.checkSession();
  account = {accountId:3,name:'세 번째 계정'};
  await app.checkSession();
  check(find('#writer').open && find('#draft').value.startsWith('만료 직전 수정')
    && find('#writer .basket button:nth-child(2)').textContent.includes('버튼'), '용어 추가 중 세션 만료 후 같은 계정으로 복원');
  account = null;
  await app.checkSession();
  account = {accountId:4,name:'네 번째 계정'};
  await app.checkSession();
  check(!find('#writer').open && !find('#draft') && !app.hasUnsavedPrompt()
    && !app.promptLoginState(), '다른 계정으로 로그인하면 복원 데이터 폐기');
}

async function checkSuggestions(app,find,check) {
  const post = {id:1,revision:0,nickname:'<새싹>',kind:'term',title:'버튼',details:'<b>눌러 보기</b>',
    createdAt:'2027-01-01T12:00:00Z',votes:2,voted:false,mine:false,views:0};
  const items = [post];
  let admin = false, query, retryId, finishWrite, ranking;
  app.api = async (path,method,body) => {
    if (path === '/users/me/suggestion-notifications') return 0;
    if (path.startsWith('/suggestions/ranking?')) {
      ranking = {path,method,body};
      return {openCount:1,appliedCount:0,pageSize:15,items:[{...post}],nickname:'',canApply:admin};
    }
    if (path.startsWith('/suggestions?')) {
      query = new URLSearchParams(path.split('?')[1]);
      const applied = items.filter(item => item.termId);
      const open = items.filter(item => !item.termId);
      return {openCount:open.length,appliedCount:applied.length,pageSize:15,nickname:'',canApply:admin,
        items:(query.get('status') === 'applied' ? applied : open).map(item=>({...item}))};
    }
    if (path === '/suggestions' && method === 'POST') {
      if (!retryId) {
        retryId = body.requestId;
        items.push({...post,...body,mine:true,id:2,views:0});
        await new Promise(resolve => {finishWrite = resolve});
        throw Error('lost response');
      }
      check(body.requestId === retryId, '같은 작성 요청 ID로 재시도');
      return items[1];
    }
    if (path === '/suggestions/2/views') return {...items[1],views:++items[1].views};
    if (path === '/suggestions/2') return {...items[1]};
    if (path === '/suggestions/2?revision=0' && method === 'PUT') {
      return Object.assign(items[1],body,{revision:1});
    }
    if (path === '/suggestions/2?revision=1' && method === 'DELETE') {
      items.pop();
      return;
    }
    if (path === '/suggestions/1') return {...post};
    if (path === '/suggestions/1/views' && method === 'POST') {
      post.views++;
      return {...post};
    }
    if (path === '/suggestions/1/vote') {
      post.voted = method === 'PUT';
      post.votes += post.voted ? 1 : -1;
      return {...post};
    }
    if (path === '/suggestions/1/application?revision=0' && method === 'PUT') {
      Object.assign(post, {termId:body.termId,termName:'버튼',appliedAt:post.createdAt});
      items.push({...post,id:3,termId:'variable',termName:'변수'});
      return;
    }
    if (path === '/terms') return [{id:'button',ko:'버튼',en:'Button',page:'ui',group:0,desc:'클릭',
      cue:'누르기',request:'버튼',suggestedBy:[post.nickname,post.nickname]}];
    throw new Error(path);
  };
  const click = async selector => {
    find(selector).click();
    await new Promise(resolve => setTimeout(resolve,10));
  };
  const modal = find('#suggestionDialog');
  const board = find('#suggestionBoard');
  await click('nav [data-page="suggestions"]');
  check(!board.hidden && query.get('sort') === 'votes' && board.scrollWidth <= board.clientWidth
    && find('.bar').scrollWidth <= find('.bar').clientWidth, '건의함 기본 정렬과 화면 너비');
  find('#boardSearch input').value = '  버튼  ';
  await click('#boardSearch button');
  await click('#mySuggestions');
  check(query.get('q') === '버튼' && query.get('mine') === 'true','건의 검색과 내 건의 필터');
  await click('#mySuggestions');
  find('#boardSearch input').value = '';
  await click('#boardSearch button');
  await click('#boardSort [data-sort="views"]');
  check(query.get('sort') === 'views' && !post.views,'조회순 정렬만으로 조회 수 증가 금지');
  const row = '.read-suggestion';
  const close = '#suggestionDialog .writer-top button';
  const outline = selector => app.getComputedStyle(find(selector)).outlineStyle;
  find(row).dispatchEvent(new app.PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));
  await click(row);
  check(app.document.activeElement === find(close) && outline(close) === 'none','마우스로 연 건의 창 닫기 버튼의 테두리');
  find(close).dispatchEvent(new app.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  modal.close();
  // The headless preview's virtual clock can finish before the queued close event.
  modal.dispatchEvent(new app.Event('close'));
  check(app.document.activeElement === find(row) && outline(row) === 'none','마우스로 연 건의 닫기 후 포커스 복귀와 테두리');
  find(row).dispatchEvent(new app.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  await click(row);
  check(app.document.activeElement === find(close) && outline(close) === 'solid','키보드로 연 건의 창의 포커스 표시');
  check(modal.open && post.views === 2 && !find('.suggestion-admin')
    && find('.suggestion-details').textContent === post.details && !find('.suggestion-details b'),
    '상세 조회와 일반 사용자 권한, 본문 텍스트 처리');
  const originalRow = find('#suggestionList li');
  const originalVote = find('#suggestionList .suggestion-vote');
  const originalQuery = query;
  await click('#suggestionDialog .suggestion-vote');
  check(find('#suggestionList .suggestion-vote').getAttribute('aria-pressed') === 'true'
    && post.votes === 3 && post.views === 2, '상세 추천과 목록 동기화');
  modal.close();
  await click('#suggestionList .suggestion-vote');
  check(post.votes === 2 && !post.voted,'목록 추천 취소');
  check(query === originalQuery && originalRow === find('#suggestionList li')
    && originalVote === find('#suggestionList .suggestion-vote'), '추천과 취소 시 목록과 버튼 위치 고정');
  await click('#boardSort [data-sort="votes"]');
  await click('#suggestionList .suggestion-vote');
  find('#boardSearch input').value = '버튼';
  await click('#boardSearch button');
  check(ranking?.method === 'POST' && ranking.body.deferredVotes.join() === '1'
    && !ranking.path.includes('deferredVotes') && ranking.path.includes('q='), '기존 추천순을 요청 본문으로 유지');
  await click('#suggestionList .suggestion-vote');
  find('#boardSearch input').value = '';
  await click('#boardSearch button');
  check(!post.voted && query.get('sort') === 'votes' && !query.has('deferredVotes'), '원상 복귀 후 기본 정렬 사용');
  await click('#newSuggestion');
  await click('[data-kind="meaning"]');
  find('#suggestionDialog [name="title"]').value = '  눌렀을 때 반응하는 동작  ';
  const nickname = find('#suggestionDialog [name="nickname"]');
  nickname.value = '🍀'.repeat(20);
  nickname.dispatchEvent(new app.Event('input'));
  check(nickname.validity.valid && find('.nickname-count').textContent === '20 / 20자','닉네임 이모지 길이');
  nickname.value = '구름';
  nickname.dispatchEvent(new app.Event('input'));
  const originalConfirm = app.confirm;
  app.confirm = () => false;
  await click(close);
  app.confirm = originalConfirm;
  check(modal.open && find('#suggestionDialog [name="title"]').value.trim(),'창 닫기 취소 시 초안 유지');
  await click('#suggestionDialog [type="submit"]');
  check(retryId && find(close).disabled && find('#suggestionDialog textarea').disabled
    && !modal.dispatchEvent(new app.Event('cancel',{cancelable:true})), '전송 중 변경과 닫기 차단');
  finishWrite();
  await new Promise(resolve => setTimeout(resolve,10));
  check(modal.open && !find(close).disabled && find('.suggestion-error').textContent,'응답 유실 후 재시도 안내');
  await click('#suggestionDialog [type="submit"]');
  check(!modal.open && items[1].title === '눌렀을 때 반응하는 동작' && items[1].kind === 'meaning'
    && items[1].nickname === '구름' && query.get('sort') === 'latest'
    && find('#suggestionList li:last-child .suggestion-vote').disabled, '의미 건의 작성과 본인 추천 차단');
  await click('#suggestionList li:last-child .read-suggestion');
  await click('.edit-suggestion');
  find('#suggestionDialog [name="title"]').value = '수정된 건의';
  await click('#suggestionDialog [type="submit"]');
  check(find('#suggestionDialog strong').textContent === '수정된 건의' && items[1].views === 1,
    '본인 글 수정과 추가 조회 방지');
  app.confirm = () => true;
  await click('.withdraw');
  app.confirm = originalConfirm;
  check(!modal.open && items.length === 1,'본인 건의 삭제');
  admin = true;
  await click('#boardSort [data-sort="votes"]');
  await click('.read-suggestion');
  const blockSearch = find('.suggestion-admin input');
  blockSearch.value = 'button';
  blockSearch.dispatchEvent(new app.Event('input'));
  const select = find('.suggestion-admin select');
  const apply = find('.suggestion-admin button').getBoundingClientRect();
  const bounds = select.getBoundingClientRect();
  check([...select.options].some(o=>o.value==='button') && (bounds.right<=apply.left || bounds.bottom<=apply.top),
    '개발자 블록 검색 및 반영 버튼 간격');
  select.value = 'button';
  await click('.suggestion-admin button');
  check(!modal.open && query.get('sort') === 'applied' && query.get('status') === 'applied' && find('.term-link')
    && find('#suggestionList .suggestion-vote').disabled, '반영한 건의 분리와 추천 마감');
  const archived = find('#suggestionList [data-id="3"]');
  check(archived.textContent.includes('변수 · 현재 목록에 없는 블록') && !archived.querySelector('.term-link'),
    '제거한 블록에 대한 건의 기록은 링크 없이 표시');
  await click('.read-suggestion');
  const views = post.views;
  await click('#suggestionDialog .term-link');
  check(board.hidden && find('#term-button .term-credit').textContent.includes(post.nickname+' (2명)')
    && find('#pickedCount').textContent === '1', '연결한 블록으로 이동, 건의자 표시와 프롬프트 유지');
  app.history.back();
  for (let i=0;i<50 && !modal.open;i++) await new Promise(resolve=>setTimeout(resolve,10));
  check(modal.open && !board.hidden && query.get('sort') === 'applied' && post.views === views
    && find('#suggestionDialog .term-link'), '뒤로 가기에서 상세 복귀와 조회 수 유지');
}

async function run() {
  const result = document.querySelector('#result');
  try {
    for (const width of [1280, 390]) await checkPage(width);
    result.textContent = 'PASS 1280px / 390px · 내장 웹폰트, 계정 전환과 세션 만료 복구, 건의 작성·조회·추천·반영·블록 연결, 북마크 위치 유지, 편집 닫기·목록 복귀, 용어 추가·취소·수정 저장, 초안 분리·복원, 새로고침 경고, 전체 지우기·목록 스크롤, 검색 및 예시';
  } catch (error) {
    result.textContent = 'FAIL ' + error.message;
  }
}

run();

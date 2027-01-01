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
    const images = [...page.images].filter(image => image.hasAttribute('src'));
    await Promise.all(images.map(image => image.decode()));
    check(images.length >= 2 && images.every(image => image.naturalWidth > 0), '이미지 로딩');
    const layout = () => ['.brand','#saved','main'].map(selector => {
      const { left, width } = find(selector).getBoundingClientRect();
      return [left,width].join(',');
    }).join('|');
    const homeLayout = layout();
    find('#saved').click();
    check(find('.grid .empty') && layout() === homeLayout, '빈 북마크 이동 시 가로 위치 유지');
    find('nav [data-page="ui"]').click();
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

    // Exercise the account UI in this isolated iframe without contacting a real account.
    const items = [{termId:'button', promptText:'로그인 버튼'}, {termId:'glass', promptText:'유리 배경'}];
    const entries = Array.from({length:40}, (_,i) => ({id:i+1,title:'프롬프트 '+(i+1)}));
    const requests = [];
    app.api = async (path, method, body) => {
      check(path !== '/prompt-items', '초안 API 호출 금지');
      if (method) requests.push({path, method, body});
      if (path === '/prompts') return entries;
      if (path === '/prompts/40') return {...entries[39],content:'저장한 문장',items};
      return {'/users/me':{name:'테스트'}, '/bookmarks':[], '/progress':[]}[path];
    };
    app.sessionStorage.setItem('pending-prompt',JSON.stringify({title:'로그인',content:'직접 작성한 문장',items}));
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
  } finally {
    frame.remove();
  }
}

async function run() {
  const result = document.querySelector('#result');
  try {
    for (const width of [1280, 390]) await checkPage(width);
    result.textContent = 'PASS 1280px / 390px · 북마크 위치 유지, 편집 닫기·목록 복귀, 용어 추가·취소·수정 저장, 초안 분리·복원, 새로고침 경고, 전체 지우기·목록 스크롤, 검색 및 예시';
  } catch (error) {
    result.textContent = 'FAIL ' + error.message;
  }
}

run();

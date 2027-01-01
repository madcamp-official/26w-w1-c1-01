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
  const find = selector => page.querySelector(selector);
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
      && frame.contentWindow.localStorage.getItem('tb-picks') === '[]', '작성 중인 목록 전체 지우기');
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
    const app = frame.contentWindow;
    const items = [{termId:'button', promptText:'로그인 버튼'}, {termId:'glass', promptText:'유리 배경'}];
    const entries = Array.from({length:40}, (_,i) => ({id:i+1,title:'프롬프트 '+(i+1)}));
    const requests = [];
    app.api = async (path, method, body) => {
      if (method) requests.push({path, method, body});
      if (path === '/prompts') return entries;
      if (path === '/prompts/40') return {...entries[39],content:'저장한 문장',items};
      return {'/users/me':{name:'테스트'}, '/bookmarks':[], '/progress':[], '/prompt-items':{items}}[path];
    };
    await app.loadAccount();
    find('#mine').click();
    check(find('#writer .save-prompt').textContent === '저장', '작성 중 저장 버튼');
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
    check(requests.length === 1 && requests[0].method === 'PUT' && requests[0].path === '/prompt-items'
      && requests[0].body.items.length === 0, '계정의 작성 목록만 비우기');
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
    find('#writer .close-writer').click();
    check(!find('#writer').open && requests.length === 1, '저장 없이 닫기');
  } finally {
    frame.remove();
  }
}

async function run() {
  const result = document.querySelector('#result');
  try {
    for (const width of [1280, 390]) await checkPage(width);
    result.textContent = 'PASS 1280px / 390px · 용어 목록, 이미지, 검색, 토스트, 프롬프트 하단 버튼·전체 지우기·목록 스크롤, 스피너, 드로어, 바텀 시트, 플로팅 액션 버튼';
  } catch (error) {
    result.textContent = 'FAIL ' + error.message;
  }
}

run();

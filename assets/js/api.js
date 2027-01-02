'use strict';

const API_ORIGIN = ['localhost','127.0.0.1'].includes(location.hostname)
  && ['3000','5173','5500','8000'].includes(location.port)
  ? 'http://localhost:8080' : '';
let currentUser = null;
let csrfToken;
let writes = Promise.resolve();
let syncFailed = false;

async function api(path, method='GET', body) {
  const headers = {};
  if (method !== 'GET') {
    csrfToken ??= api('/auth/csrf').catch(error => { csrfToken = null; throw error; });
    const token = await csrfToken;
    headers[token.headerName] = token.token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(API_ORIGIN+'/api/v1'+path, {
    method, headers, credentials:'include', cache:'no-store',
    signal:AbortSignal.timeout(10000), body:JSON.stringify(body)
  });
  if (!response.ok) {
    const error = new Error('HTTP '+response.status);
    error.status = response.status;
    throw error;
  }
  if (response.status !== 204) return response.json();
}

function showSyncError(message) {
  syncFailed = true;
  $('#syncError span').textContent = message;
  $('#syncError').hidden = false;
}

function promptItems(selection) {
  return [...selection].map(([termId,promptText]) => ({termId,promptText}));
}

// Apply bookmark and progress changes in the order they happened.
function persist(path, method, body) {
  if (!currentUser) {
    try {
      localStorage.setItem('wordbank-v1',JSON.stringify({saved:[...saved],done:[...done]}));
    } catch {
      notify('이 브라우저에서는 기록이 이번 방문 동안만 유지돼요.');
    }
    return;
  }
  writes = writes.then(async () => {
    if (syncFailed) return;
    await api(path, method, body);
  }).catch(() => showSyncError('계정에 변경 사항을 저장하지 못했어요. 다시 불러오면 저장된 기록으로 돌아갑니다.'));
}

async function loadAccount() {
  try {
    currentUser = await api('/users/me');
  } catch (error) {
    if (error.status && ![401,404].includes(error.status)) showSyncError('로그인 상태를 확인할 수 없어요.');
    return;
  }
  try {
    const [bookmarks, progress] = await Promise.all([
      api('/bookmarks'), api('/progress')
    ]);
    saved = new Set(bookmarks);
    done = new Set(progress);
  } catch {
    showSyncError('계정 기록을 불러오지 못했어요. 다시 불러오기 전까지 변경 사항이 저장되지 않아요.');
  }
}

function loadGuest() {
  try {
    const state = JSON.parse(localStorage.getItem('wordbank-v1')) || {};
    saved = new Set(state.saved);
    done = new Set(state.done);
  } catch { /* Keep the empty in-memory guest state if storage is unavailable. */ }
}

function signIn(input,write=false) {
  if (picks.size) {
    const draft = input ?? {title:draftTitle, content:currentDraftText(), items:promptItems(picks)};
    try {
      sessionStorage.setItem('pending-prompt', JSON.stringify(draft));
    } catch {
      if (!window.confirm('브라우저에 초안을 임시 보관할 수 없어요. 작성한 내용을 지우고 로그인할까요?')) return;
    }
    updatePromptWarning(false);
  }
  try {
    if (page === 'suggestions' || page === 'applied') sessionStorage.setItem('pending-board',JSON.stringify({...suggestions.state(),write}));
    else sessionStorage.removeItem('pending-board');
  } catch {}
  location.href = API_ORIGIN+'/oauth2/authorization/google';
}

async function signOut() {
  if (hasUnsavedPrompt() && !window.confirm('로그아웃하면 작성 중인 프롬프트가 사라져요. 로그아웃할까요?')) return;
  try {
    await writes;
    await api('/auth/logout','POST');
    updatePromptWarning(false);
    location.reload();
  } catch {
    closeAccountDialog();
    notify('로그아웃하지 못했어요. 다시 시도해 주세요.');
  }
}

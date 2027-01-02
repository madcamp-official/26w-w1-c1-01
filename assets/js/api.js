'use strict';

const API_ORIGIN = ['localhost','127.0.0.1'].includes(location.hostname)
  && ['3000','5173','5500','8000'].includes(location.port)
  ? 'http://localhost:8080' : '';
let currentUser = null;
let csrfToken;
let writes = Promise.resolve();
let syncFailed = false;

async function api(path, method='GET', body, retried=false) {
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
    if ([401,403].includes(response.status) && path !== '/users/me' && path !== '/auth/csrf') {
      csrfToken = null;
      await checkSession();
      // Only retry a public view rejected before it reached the controller.
      if (!retried && response.status === 403 && method === 'POST' && path.endsWith('/views')) {
        return api(path, method, body, true);
      }
    }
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
  const owner = currentUser;
  writes = writes.then(async () => {
    if (syncFailed || owner !== currentUser) return;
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
  await loadRecords(currentUser);
}

async function loadRecords(user) {
  try {
    const [bookmarks, progress] = await Promise.all([
      api('/bookmarks'), api('/progress')
    ]);
    if (user !== currentUser) return;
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

// Send only an invalidation signal. Each tab checks its own session and CSRF token.
function announceSession() {
  try { localStorage.setItem('wordbank-session', String(Date.now())); } catch {}
}

let sessionCheck;
function checkSession() {
  csrfToken = null;
  sessionCheck ??= reconcileSession().finally(() => { sessionCheck = null; });
  return sessionCheck;
}

async function reconcileSession() {
  let account;
  try {
    account = await api('/users/me');
  } catch (error) {
    if (error.status !== 401) return;
    account = null;
  }
  if (currentUser?.accountId === account?.accountId) {
    if (currentUser && account && currentUser.picture !== account.picture) {
      currentUser.picture = account.picture;
      showAccount();
    }
    return;
  }
  const previous = currentUser;
  currentUser = account;
  closeAccountDialog();
  $('#accountDialog').replaceChildren();
  showAccount();
  saved = new Set();
  done = new Set();
  syncFailed = false;
  $('#syncError').hidden = true;
  if (!account) loadGuest();
  suggestions.sessionChanged(previous);
  promptSessionChanged(previous);
  if (!$('#catalogView').hidden) renderGrid();
  if (account) loadRecords(account).then(() => {
    if (!$('#catalogView').hidden && currentUser === account) renderGrid();
  });
}

function watchSession() {
  window.addEventListener('storage', event => {
    if (event.key === 'wordbank-session') checkSession();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) checkSession(); });
  try {
    if (sessionStorage.getItem('wordbank-sign-in') && currentUser) announceSession();
    sessionStorage.removeItem('wordbank-sign-in');
  } catch {}
}

function signIn(input,write=false) {
  const prompt = promptLoginState(input);
  const board = suggestions.loginState(write);
  try {
    sessionStorage.removeItem('pending-prompt');
    sessionStorage.removeItem('pending-board');
    sessionStorage.setItem('wordbank-sign-in','1');
    if (prompt) sessionStorage.setItem('pending-prompt',JSON.stringify(prompt));
    if (board) sessionStorage.setItem('pending-board',JSON.stringify(board));
  } catch {
    try {
      sessionStorage.removeItem('pending-prompt');
      sessionStorage.removeItem('pending-board');
      sessionStorage.removeItem('wordbank-sign-in');
    } catch {}
    if ((prompt || board) && !window.confirm('작성 중인 내용을 임시 보관할 수 없어요. 내용을 지우고 로그인할까요?')) return;
  }
  updatePromptWarning(false);
  location.href = API_ORIGIN+'/oauth2/authorization/google';
}

async function signOut() {
  if (hasUnsavedPrompt() && !window.confirm('로그아웃하면 작성 중인 프롬프트가 사라져요. 로그아웃할까요?')) return;
  try {
    await writes;
    await api('/auth/logout','POST');
    announceSession();
    resetPromptWorkspace();
    location.reload();
  } catch {
    closeAccountDialog();
    notify('로그아웃하지 못했어요. 다시 시도해 주세요.');
  }
}

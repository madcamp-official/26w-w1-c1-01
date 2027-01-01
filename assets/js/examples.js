'use strict';

function landscape(n=0){
 const [sky,sun,hill,near,sea]=[['#87c9ff','#ffde67','#319782','#125a54','#88e4de'],['#ffc08f','#fff390','#c26172','#5a326c','#fe9574'],['#6860c6','#fffad7','#42489f','#212153','#7977e2']][n];
 return `<svg class="scene" aria-hidden="true" viewBox="0 0 300 165" preserveAspectRatio="xMidYMid slice"><rect width="300" height="165" fill="${sky}"/><circle cx="${201-n*44}" cy="${51+n*3}" r="30" fill="${sun}"/><path fill="#fff" d="M24 46h80c-2-8-8-14-17-12-6-20-32-19-37-2-12-4-21 3-26 14Z"/><path fill="${hill}" d="M0 103 77 49 101 77 130 62 194 107 244 66 300 91V165H0Z"/><path fill="#fff" d="m50 68 27-19 19 22-15-8-6 6-8-5Z"/><path fill="${sea}" d="M0 109H300V165H0Z"/><path d="M114 119h58m-35 7h26m12-10h16m-36 22h-40" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path fill="${near}" d="M0 87Q62 96 107 150L0 165ZM300 83Q240 84 161 165H300Z"/><path fill="${near}" d="m32 61-20 50h40ZM63 85l-22 44h44ZM272 47l-21 61h42Zm-33 28-16 43h32Z"/></svg>`;
}
function visualDemo(box,t,complete){
 const q=s=>box.querySelector(s),all=s=>Array.from(box.querySelectorAll(s));
 const show=s=>box.innerHTML=s;
 const push=(label,cls='')=>`<button class="play ${cls}">${label}</button>`;
 const set=html=>show(`<div class="stack">${html}</div>`);
 const id=t.id;
 const effects={
  glass:[0,24,9,'유리 흐림',`<div class="glass-panel"><i>✧</i><b>Glass</b></div>`],
  gradient:[0,360,120,'색의 방향',''],mesh:[0,100,32,'색의 위치',''],
  blur:[0,10,3,'흐림',landscape()],grain:[0,100,38,'입자 농도',landscape(1)+'<canvas width="360" height="180"></canvas>'],
  glow:[0,40,22,'빛 번짐','<b>Neon</b>'],stroke:[0,5,2,'선 두께','<b>Type</b>'],
  dots:[7,36,16,'점 간격',''],pixel:[2,20,8,'픽셀 크기',landscape()+'<canvas></canvas>']
 };
 if(effects[id]){
  const [min,max,value,label,drawing]=effects[id];
  show(`<div class="art fx-${id}">${drawing}</div><input class="artslider" type="range" min="${min}" max="${max}" value="${value}" aria-label="${label}">`);
  const a=q('.art'),r=q('input'),cv=q('canvas');
  if(id==='grain'){
   const ctx=cv.getContext('2d'),im=ctx.createImageData(360,180);
   for(let j=0;j<im.data.length;j+=4){const k=Math.random()*255;im.data.set([k,k,k,255],j)}
   ctx.putImageData(im,0,0);
  }
  let img;
  function paint(){
   const v=+r.value;
   r.style.setProperty('--val',(v-min)/(max-min)*100+'%');
   a.style.setProperty('--size',v+'px');
   a.style.setProperty('--angle',v+'deg');
   a.style.setProperty('--pos',v+'%');
   if(id==='grain')cv.style.opacity=v/100;
   if(id==='pixel'&&img.naturalWidth){
    cv.width=Math.ceil(a.clientWidth/v)||40;cv.height=Math.ceil(a.clientHeight/v)||20;
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
   }
  }
  if(id==='pixel'){
   img=new Image();img.onload=paint;
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(q('svg').outerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="300" height="165" '));
  }
  r.oninput=()=>{paint();complete()};paint();return;
 }
 const motions={bounce:'통통',shake:'입력 오류',fade:'나타나기',slide:'들어오기',pulse:'두근'};
 if(motions[id]){
  set(`<span class="sample-motion ${id}">${motions[id]}</span>${push('재생')}`);
  q('button').onclick=()=>{
   const el=q('.sample-motion');el.classList.remove('playing');void el.offsetWidth;el.classList.add('playing');complete();
  };return;
 }
 switch(id){
 case 'spin':{
  set(`<div class="spin-status" role="status"><span class="spin">${icon('check',26)}</span><b></b></div>${push('재생')}`);
  const circle=q('.spin'),label=q('.spin-status b');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let rotation;
  q('button').onclick=async()=>{
   if(rotation?.playState==='running'){
    rotation.currentTime=0;
    return;
   }
   label.textContent='';
   circle.className='spin playing';
   if(!reducedMotion.matches){
    rotation=circle.animate({transform:['rotate(0deg)','rotate(360deg)']},{duration:1000,iterations:2});
    await rotation.finished;
   }
   if(!circle.isConnected)return;
   circle.classList.replace('playing','finished');
   label.textContent='완료';
   complete();
  };
  return;
 }
 case 'press':show(`<button class="big-press">꾹 눌러 보세요<svg aria-hidden="true" width="31" height="31" viewBox="0 0 32 32"><path d="M5 12 8 3m6 14 9-10m-3 18 10-3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>`);
 q('button').onclick=()=>{const b=q('button');b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),210);complete()};return;
 case 'hover':show(push('마우스를 올려 보세요','hover-card'));q('button').onpointerenter=complete;break;
 case 'ripple':show(push('아무 곳이나 눌러요','ripple-box'));q('button').onclick=e=>{
  const b=e.currentTarget,c=document.createElement('i'),r=b.getBoundingClientRect();
  c.style.left=(e.detail?e.clientX-r.x:r.width/2)+'px';c.style.top=(e.detail?e.clientY-r.y:r.height/2)+'px';b.append(c);setTimeout(()=>c.remove(),700);complete();
 };return;
 case 'flip':show('<button class="flip-box"><b>앞면</b><b>뒷면</b></button>');break;
 case 'typing':set('<b>한 글자씩 써져요.</b>'+push('재생'));{
  let timer;q('button').onclick=()=>{clearInterval(timer);let n=0;const label=q('b'),message='한 글자씩 써져요.';label.textContent='│';timer=setInterval(()=>{label.textContent=message.slice(0,++n)+(n<message.length?'│':'');if(n>=message.length)clearInterval(timer)},100);complete()};
 }return;
 case 'zoom':case 'duo':show(`<button class="picture fx-${id}" aria-label="${t.ko} 전환">${landscape(1)}</button>`);break;
 case 'neo':show('<button class="neo-key">눌러 보기</button>');break;
 case 'dash':show('<button class="dash-box">파일 놓기</button>');break;
 case 'carousel':{
  show(`<div class="slides"><div class="strip">${[0,1,2].map(n=>`<button aria-label="다음 사진">${landscape(n)}</button>`).join('')}</div></div><div class="slide-dots">${[1,2,3].map(i=>`<button aria-label="사진 ${i}"></button>`).join('')}</div>`);
  let current=0,start=0,swipe=false;
  function go(n){
   current=(n+3)%3;
   q('.strip').style.transform=`translateX(${-current*100}%)`;
   all('.slide-dots button').forEach((el,i)=>el.setAttribute('aria-pressed',i===current));
   all('.strip button').forEach((el,i)=>el.tabIndex=i===current?0:-1);
  }
  all('.slide-dots button').forEach((el,i)=>el.onclick=()=>{go(i);complete()});
  const s=q('.slides');s.onpointerdown=e=>{start=e.clientX;swipe=false;s.setPointerCapture(e.pointerId)};
  s.onpointerup=e=>{if(Math.abs(e.clientX-start)>20){go(current+(e.clientX<start?1:-1));swipe=true;complete()}};
  s.onclick=e=>{if(!swipe||!e.detail){go(current+1);complete()}swipe=false};
  s.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){go(current+(e.key==='ArrowRight'?1:-1));all('.strip button')[current].focus({preventScroll:true});complete()}};
  go(0);return;
 }
 case 'toast':{
  show(push('저장하기'));
  const message=document.createElement('span');
  message.className='pop-message';
  message.setAttribute('role','status');
  box.after(message);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let fade,timer;
  q('button').onclick=()=>{
   clearTimeout(timer);
   fade?.cancel();
   message.textContent='저장했어요';
   const delay=300,duration=reducedMotion.matches?0:500;
   fade=message.animate({opacity:[1,0]},{delay,duration,easing:'ease-in-out',fill:'forwards'});
   timer=setTimeout(()=>{message.textContent=''},delay+duration);
   complete();
  };
  return;
 }
 case 'drawer':case 'sheet':case 'fab':{
  show((id==='fab'?'<div class="mock-lines"></div><button class="floating" aria-label="글쓰기">+</button>':push(id==='sheet'?'공유하기':'메뉴 열기'))+`<div class="mini-overlay" hidden><div class="panel-${id}"><b>${id==='drawer'?'홈　설정':id==='sheet'?'링크 공유　메일 전송':'새 글 작성'}</b><button aria-label="닫기">${icon('close',18)}</button></div></div>`);
  const layer=q('.mini-overlay'),open=q('button'),closeButton=q('.mini-overlay button');
  const close=()=>{layer.hidden=true;open.focus({preventScroll:true})};
  open.onclick=()=>{layer.hidden=false;closeButton.focus({preventScroll:true});complete()};
  closeButton.onclick=close;
  layer.tabIndex=-1;
  layer.onclick=e=>{if(e.target===layer)close()};
  layer.onkeydown=e=>{if(e.key==='Escape')close()};
  let y;
  layer.onpointerdown=e=>y=e.clientY;layer.onpointerup=e=>{if(e.clientY-y>20)close()};return;
 }
 case 'skeleton':show(`<button class="skeleton-box" aria-label="로딩 전후 전환"><i></i><span><b>용어블록</b><br>불러오기 완료</span></button>`);break;
 case 'badge':show('<button class="bell" aria-label="알림 읽기 전환"><svg width="58" height="58" viewBox="0 0 60 60"><path d="M9 44Q14 39 14 28A16 16 0 0 1 46 28Q46 39 51 44ZM24 49Q30 59 36 49" stroke="#191a19" stroke-width="3" fill="#fff" stroke-linejoin="round"/></svg><b>3</b></button>');break;
 case 'crumb':{
  const shop={옷:{셔츠:['린넨 셔츠','데님 셔츠'],바지:['청바지','면바지']},신발:{운동화:['러닝화','테니스화'],부츠:['앵클부츠','레인부츠']}};
  show('<div class="shop-demo"><div role="navigation" aria-label="쇼핑몰 예시 경로"><ol class="crumbs"></ol></div><div class="shop-list" aria-live="polite" aria-atomic="true"></div></div>');
  const trail=q('.crumbs'),list=q('.shop-list');
  function visit(path,initial=false){
   const titles=['홈',...path];
   const contents=path.reduce((node,key)=>node[key],shop);
   const leaf=Array.isArray(contents);
   trail.innerHTML=titles.map((name,index)=>{
    const element=index===path.length
     ? `<span aria-current="page" tabindex="-1">${name}</span>`
     : `<button type="button">${name}</button>`;
    return `<li>${index?'<span aria-hidden="true">/</span>':''}${element}</li>`;
   }).join('');
   all('.crumbs button').forEach((b,index)=>b.onclick=()=>visit(path.slice(0,index)));
   const items=leaf?contents:Object.keys(contents);
   list.innerHTML=`<strong>${leaf?path.at(-1)+' 상품':'하위 카테고리'}</strong><ul>${items.map(name=>
    leaf?`<li>${name}</li>`:`<li><button type="button">${name}</button></li>`
   ).join('')}</ul>`;
   all('.shop-list button').forEach((b,index)=>b.onclick=()=>visit([...path,items[index]]));
   if(!initial){
    complete();
    q('[aria-current="page"]').focus({preventScroll:true});
   }
  }
  visit(['옷','셔츠'],true);
  return;
 }
 case 'stepper':show('<div class="num"><button aria-label="수량 빼기" disabled>−</button><output>1</output><button aria-label="수량 더하기">+</button></div>');all('button').forEach((b,i)=>b.onclick=()=>{let n=+q('output').textContent+(i?1:-1);q('output').textContent=n;all('button')[0].disabled=n===1;complete()});return;
 case 'pagination':set('<output>첫 번째 페이지</output><div class="seg"><button aria-pressed="true">1</button><button>2</button><button>3</button></div>');
 all('button').forEach((b,i)=>b.onclick=()=>{q('output').textContent=['첫','두','세'][i]+' 번째 페이지';all('button').forEach(a=>a.setAttribute('aria-pressed',a===b));complete()});return;
 case 'auto':show('<label>과일 <input class="field" placeholder="사과를 입력해 보세요" list="fruit-list" autocomplete="off"></label><datalist id="fruit-list"><option>사과</option><option>사과 주스</option><option>사과 파이</option><option>바나나</option><option>딸기</option></datalist>');q('input').oninput=complete;return;
 case 'chip':show('<div class="chips"><button>여행</button><button>음악</button><button>운동</button></div>');break;
 }
 all('button').forEach(b=>{
  b.setAttribute('aria-pressed','false');
  b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');complete()};
 });
}


const gameDemo = (()=>{

'use strict';
const W=800,H=400,N=W*H,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=x=>x*x*(3-2*x);
function rng(seed){
 let n=seed;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
// A repeatable lattice with smooth interpolation, combined at several scales.
function field(seed){
 const random=rng(seed),a=Float32Array.from({length:65536},()=>random()*2-1);
 return (x,y)=>{
  const u=Math.floor(x),v=Math.floor(y),s=ease(x-u),t=ease(y-v);
  const p=(v&255)*256,q=((v+1)&255)*256,l=u&255,r=(u+1)&255;
  return (a[p+l]*(1-s)+a[p+r]*s)*(1-t)+(a[q+l]*(1-s)+a[q+r]*s)*t;
 };
}
function fractal(f,x,y,count=6){
 let h=0,k=.58;
 for(let i=0;i<count;i++){
  h+=k*f(x,y);
  const next=1.65*x-1.24*y+17;
  y=1.24*x+1.65*y+6;x=next;k*=.545;
 }
 return h;
}
function circle(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
}
function path(c,points,color){
 c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill();
}
function grad(c,colors,y1=0,y2=H){
 const g=c.createLinearGradient(0,y1,0,y2);
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
}
function fill(c,color){
 c.fillStyle=color;c.fillRect(0,0,W,H);
}
// Carved tiles. Differentiate a height field once and store normalized surface normals.
// Both panels use exactly the same albedo and light. Only the normal changes.
let tiles;
function makeTiles(){
 const f=field(216),height=new Float32Array(N),albedo=new Uint8ClampedArray(N*3),normals=new Float32Array(N*3);
 const rand=rng(321);
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  const coarse=fractal(f,x/84,y/84,4),chip=fractal(f,x/13,y/13,4);
  const u=Math.abs(((x+100)%200)-100),v=Math.abs(((y+100)%200)-100);
  const r=Math.sqrt(u*u+v*v), diagonal=(u+v)*.707;
  const edge=Math.min(99-u,99-v,132-diagonal)+chip*2;
  let z=8*ease(clamp(edge/10))+2*coarse;
  let gold=false,dark=edge<1;
  const outer=Math.max(u,v,diagonal);
  const peak=Math.max(u+v*.44,v+u*.44,diagonal+Math.abs(u-v)*.31);
  const star=Math.min(u+2.48*v,v+2.48*u,diagonal+1.75*Math.abs(u-v));
  // Octagonal trim, concentric brass inlay, and a faceted compass rose.
  const trim=Math.abs(outer-82);
  if(trim<6){z+=5*(1-trim/6);gold=trim<3}
  if(outer<74)z-=4*ease(clamp((74-outer)/5));
  if(r<70)z+=3*ease(clamp((70-r)/5));
  if(Math.abs(r-58)<4){z+=4-Math.abs(r-58);gold=true}
  if(star<72){z+=Math.min(13,(72-star)*.36);gold=true}
  if(peak<30){gold=false;z+=6*(1-peak/30)}
  if(r<15){gold=true;z+=Math.min(9,15-r)}
  if(Math.min(u,v)>72&&Math.hypot(u-82,v-82)<6){gold=true;z+=4}
  const grain=(rand()-.5);
  height[i]=z+(chip*2.25+grain*.52)*(gold?.3:1);
  const k=(1+coarse*.22+chip*.13+grain*.09)*(dark?.52:1);
  const rgb=gold?[224,169,83]:peak<25?[44,186,167]:[70,122,128];
  for(let j=0;j<3;j++)albedo[3*i+j]=rgb[j]*k;
 }
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  const dx=(height[x?i-1:i]-height[x<W-1?i+1:i])*.68;
  const dy=(height[y?i-W:i]-height[y<H-1?i+W:i])*.68;
  const length=Math.sqrt(dx*dx+dy*dy+1);
  normals[3*i]=dx/length;normals[3*i+1]=dy/length;normals[3*i+2]=1/length;
 }
 return {albedo,normals};
}
function normal(a,b,map){
 tiles??=makeTiles();
 const {albedo:rgb,normals:n}=tiles;
 const flat=a.createImageData(W,H),lit=b.createImageData(W,H);
 for(let i=0;i<N;i++){
  for(let j=0;j<3;j++)flat.data[4*i+j]=rgb[3*i+j]*.94;
  flat.data[4*i+3]=lit.data[4*i+3]=255;
 }
 a.putImageData(flat,0,0);
 const encoded=map.createImageData(W,H);
 for(let i=0;i<N;i++){
  encoded.data[i*4]=(n[i*3]+1)*127.5;
  encoded.data[i*4+1]=(1-n[i*3+1])*127.5;
  encoded.data[i*4+2]=(1+n[i*3+2])*127.5;
  encoded.data[i*4+3]=255;
 }
 map.putImageData(encoded,0,0);
 return angle=>{
  const lx=Math.cos(angle*TAU/360)*.866,ly=Math.sin(angle*TAU/360)*.866;
  for(let i=0,p=0,q=0;i<N;i++,p+=3,q+=4){
   const d=lx*n[p]+ly*n[p+1]+.5*n[p+2];
   const diffuse=.24+1.4*Math.max(0,d);
   const h=(d+n[p+2])*.57735;
   const spec=h>.8?Math.pow(h,32)*105:0;
   lit.data[q]=rgb[p]*diffuse+spec;
   lit.data[q+1]=rgb[p+1]*diffuse+spec*.92;
   lit.data[q+2]=rgb[p+2]*diffuse+spec*.75;
  }
  b.putImageData(lit,0,0);
 };
}
function island(a,b,map){
 const baseline=new Float32Array(N),variation=new Float32Array(N),h=new Float32Array(N);
 const img=a.createImageData(W,H),data=img.data;
 const colors=[[24,79,147],[30,123,182],[41,180,199],[116,224,213],[232,254,225],[252,226,151],[183,213,100],[100,177,85],[43,131,88],[38,92,74],[110,114,93],[171,157,126],[247,245,213]];
 const palette=Array.from({length:1025},(_,i)=>{
  const t=i/1024*2-1;
  return colors[[-.64,-.38,-.16,-.023,0,.076,.19,.32,.48,.6,.71,.81].filter(v=>t>v).length];
 });
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  const u=(x-400)/290,v=(y-200)/143;
  baseline[i]=.88-Math.sqrt(u*u+v*v);
 }
 function paint(c,scale){
  for(let i=0;i<N;i++)h[i]=baseline[i]+variation[i]*scale;
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   const t=h[i],color=palette[clamp(Math.round((t+1)*512),0,1024)];
   const slope=(x&&y?h[i-1]+h[i-W]-2*t:0);
   const k=t>.06?clamp(1-7*slope,.54,1.28):1+Math.cos(t*33)*.025;
   for(let j=0;j<3;j++)data[4*i+j]=color[j]*k;
   data[4*i+3]=255;
  }
  c.putImageData(img,0,0);
 }
 paint(a,0);
 let last;
 return (amount,seed)=>{
  if(last!==seed){
   const f=field(seed);
   for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++)
    variation[i]=fractal(f,x/96+.35,y/85+.42,7);
   for(let i=0;i<N;i++){
    data[i*4]=data[i*4+1]=data[i*4+2]=128+variation[i]*156;
   }
   map.putImageData(img,0,0);
   last=seed;
  }
  paint(b,amount*.012);
 };
}


function toon(a,b){
 // Shade a little round creature with smooth or quantized diffuse lighting.
 const sprite=a.createImageData(312,286);
 function render(c,steps){
  fill(c,grad(c,['#82c7fc','#dbf9ff','#fff7c0']));
  for(const [x,y] of [[80,117],[590,86],[755,156]]){
   for(let i=0;i<4;i++)circle(c,x+i*32,y+Math.sin(i*2)*9,32,'#fff');
   c.fillStyle='#fff';c.fillRect(x,y,100,31);
  }
  circle(c,75,700,505,'#78b998');circle(c,705,686,500,'#8ed097');
  circle(c,400,1600,1346,'#c8e586');
  const rand=rng(12);
  for(let i=0;i<105;i++){
   const x=rand()*800,y=285+rand()*130;
   path(c,[x,y,x-5,y-10,x+2,y-4,x+6,y-12,x+4,y],i%7?'#99c76b':'#fff9d6');
  }
  c.fillStyle='#70a957';c.beginPath();c.ellipse(402,345,160,19,0,0,TAU);c.fill();
  const p=sprite.data;
  for(let y=0,i=0;y<286;y++)for(let x=0;x<312;x++,i+=4){
   const u=(x-156)/155,v=(y-143)/142,r=u*u+v*v;
   if(r>1)continue;
   const z=Math.sqrt(1-r);
   let t=clamp((-.46*u-.69*v+.56*z+.45)/1.45);
   if(steps)t=Math.min(steps-1,Math.floor(t*steps))/(steps-1);
   const glow=clamp((z*.92-u*.23-v*.32-.955)*22);
   const k=steps?+(glow>.68):glow;
   p[i]=191+65*t+60*k;p[i+1]=47+118*t+90*k;p[i+2]=94+67*t+80*k;p[i+3]=255;
  }
  const off=document.createElement('canvas');off.width=312;off.height=286;
  off.getContext('2d').putImageData(sprite,0,0);c.drawImage(off,244,64);
  for(const x of [344,456]){
   c.fillStyle='#351c38';c.beginPath();c.ellipse(x,218,12,21,0,0,TAU);c.fill();circle(c,x-3,210,4,'white');
   c.fillStyle='#ec5774';c.beginPath();c.ellipse(x+(x>400?32:-32),246,19,8,0,0,TAU);c.fill();
  }
  c.beginPath();c.arc(400,225,23,.15*Math.PI,.85*Math.PI);c.strokeStyle='#351c38';c.lineWidth=6;c.lineCap='round';c.stroke();
  c.fillStyle='#388460';c.fillRect(396,39,8,36);
  for(const dir of [-1,1]){
   c.fillStyle=dir>0?'#65ad42':'#8ac742';c.beginPath();c.ellipse(400+dir*32,38,39,16,-dir*.5,0,TAU);c.fill();
  }
 }
 render(a,0);return steps=>render(b,steps);
}
function city(a,b){
 fill(a,grad(a,['#121330','#4e2966','#f96f94']));
 const rand=rng(182);
 for(let i=0;i<95;i++)circle(a,rand()*W,rand()*215,rand()*1.5,'#fccfff');
 circle(a,400,223,115,grad(a,['#ffe490','#ff65aa'],105,309));
 for(let y=202;y<330;y+=17){a.fillStyle='#b55083';a.fillRect(285,y,230,2+(y-202)/19)}
 for(let band=0;band<3;band++){
  for(let x=-5;x<W;){
   const width=35+Math.floor(rand()*54),y=105+rand()*102+band*48+Math.max(0,140-Math.abs(x-380)*.55);
   a.fillStyle=['#512862','#271e50','#121536'][band];a.fillRect(x,y,width,H);
   a.fillRect(x+12,y-11,width/3,12);a.fillRect(x+15,y-40,3,40);
   circle(a,x+16,y-40,2,'#ff88af');
   for(let yy=y+9;yy<H;yy+=14)for(let xx=x+6;xx<x+width-8;xx+=11){
    if(rand()>.48)continue;
    a.fillStyle=rand()>.6?'#72faff':'#ffa6cb';a.fillRect(xx,yy,5,7);
   }
   x+=width-1;
  }
 }
 for(const x of [128,672]){
  a.fillStyle='#171434';a.fillRect(x-51,149,102,251);
  a.fillRect(x-38,128,76,24);
  a.fillStyle='#52faff';a.fillRect(x-44,160,5,200);a.fillRect(x+39,160,5,200);
  for(let i=0;i<3;i++){
   a.strokeStyle='#ff72bf';a.lineWidth=6;a.beginPath();
   a.moveTo(x-23,182+i*58);a.lineTo(x,207+i*58);a.lineTo(x+23,182+i*58);a.stroke();
  }
 }
 path(a,[0,340,800,340,800,400,0,400],'#11112b');
 a.fillStyle='#ff8fdd';a.fillRect(0,341,800,4);
 for(let x=0;x<W;x+=60){a.fillStyle='#605392';a.fillRect(x,351,37,2)}
 const highlights=a.getImageData(0,0,W,H);
 const p=highlights.data;
 for(let i=0;i<p.length;i+=4){
  const value=Math.max(p[i],p[i+1],p[i+2]);
  const weight=clamp((value-231)/24);
  for(let j=0;j<3;j++)p[i+j]*=weight;
 }
 const mask=document.createElement('canvas');mask.width=W;mask.height=H;
 mask.getContext('2d').putImageData(highlights,0,0);
 const layers=[4,16,36].map(radius=>{
  const layer=mask.cloneNode();const ctx=layer.getContext('2d');
  if('filter' in ctx){
   ctx.filter='blur('+radius+'px)';ctx.drawImage(mask,0,0);
  }else{
   const small=document.createElement('canvas');
   small.width=Math.ceil(W/(radius*2));small.height=Math.ceil(H/(radius*2));
   const s=small.getContext('2d');s.imageSmoothingQuality='high';
   s.drawImage(mask,0,0,small.width,small.height);ctx.drawImage(small,0,0,W,H);
  }
  return layer;
 });
 return strength=>{
  b.save();b.drawImage(a.canvas,0,0);b.globalCompositeOperation='lighter';
  b.globalAlpha=strength/100;for(const layer of layers)b.drawImage(layer,0,0);
  b.restore();
 };
}
function pine(c,x,y,h,color){
 c.fillStyle=color;c.fillRect(x-h*.043,y-h*.63,h*.086,h*.63);
 for(let k=0;k<3;k++){
  const r=h*(.125+.052*k),top=y-h*(1-.19*k);
  path(c,[x,top,x-r,top+h*.49,x+r,top+h*.49],color);
 }
}
function scatter(a,b){
 function render(c,amount,seed){
  const rand=rng(seed),ground=rng(54);
  fill(c,grad(c,['#9fdc89','#cce781']));
  for(let i=0;i<440;i++){
   const x=ground()*W,y=ground()*H;
   circle(c,x,y,ground()*3+1,i%5?'#8bc076':'#ffeaaa');
  }
  const trees=[];
  for(let row=0;row<5;row++)for(let col=0;col<10;col++){
   const x=40+col*80+(rand()-.5)*amount*.6;
   const y=76+row*75+(rand()-.5)*amount*.55;
   trees.push([x,y,rand()*30+57,rand()]);
  }
  trees.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,height,t] of trees){
   c.fillStyle='#486c4c50';c.beginPath();c.ellipse(x+9,y-4,32,9,-.1,0,TAU);c.fill();
   pine(c,x,y,height,t>.5?'#126658':'#277450');
   pine(c,x-4,y-7,height*.94,t>.5?'#2a9471':'#58a946');
   path(c,[x-4,y-height-4,x-11,y-height*.68,x-4,y-height*.72],'#b4df7b');
  }
 }
 return (v,seed)=>{render(a,0,seed);render(b,v,seed)};
}
function fog(a,b){
 function render(c,amount){
  fill(c,grad(c,['#f39688','#ffdda1','#f3b394']));
  circle(c,511,99,54,'#fff7ca');
  for(let i=0;i<6;i++){
   const f=field(i*377+4),rand=rng(59+i);
   const yAt=x=>110+53*i+Math.sin(x*.008+i*3.5)*40+fractal(f,x/135,4,6)*68;
   const color=['#554567','#4c4162','#3a3858','#303351','#282746','#171931'][i];
   const ridge=[];
   for(let x=0;x<=W;x+=2)ridge.push(x,yAt(x));
   path(c,[...ridge,W,H,0,H],color);
   if(i>1)for(let x=0;x<W;x+=2+i*rand()*1.5)pine(c,x,yAt(x)+6,(.25+rand())*(i-1)**2*4,color);
   if(i===5)for(const x of [48,100,686,735,779])pine(c,x,405,110+rand()*131,color);
   if(i<5){
    c.fillStyle='rgba(255,204,169,'+amount*.0038+')';c.fillRect(0,0,W,H);
   }
  }
 }
 render(a,0);return amount=>render(b,amount);
}


const effects={
 normal:[normal,'조명 방향',0,360,225,'°','청록색 석벽 위의 금빛 별무늬가 입체적으로 보여요.'],
 noise:[island,'굴곡 강도',0,100,78,'%','둥근 섬의 가장자리에 크고 작은 굴곡이 생겨요.',41],
 toon:[toon,'명암 단계',2,12,3,'단계','분홍색 캐릭터의 매끈한 명암이 여러 색 면으로 구분돼요.'],
 bloom:[city,'빛 번짐',0,100,75,'%','밤하늘 아래 도시의 간판과 창문 주변이 밝아져요.'],
 scatter:[scatter,'흩어짐',0,100,95,'%','일렬로 늘어선 나무들이 앞뒤와 좌우로 흩어져요.',77],
 fog:[fog,'안개 농도',0,100,80,'%','노을 아래 먼 산이 흐려지고 앞쪽 나무는 또렷하게 남아요.']
};
return function mount(box,t,complete){
 const [renderer,name,min,max,initial,unit,alt,startSeed]=effects[t.id];
 const control='control-'+t.id;
 box.innerHTML=`<div class="compare">
 <canvas width="${W}" height="${H}" aria-hidden="true"></canvas><canvas width="${W}" height="${H}" aria-hidden="true"></canvas>
 <div role="slider" class="wipe" tabindex="0" aria-label="${t.ko} 적용 전후 비교선" aria-description="${alt}" aria-valuemin="0" aria-valuemax="100">
 <span class="seam"><i><svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 6 3 12 9 18ZM15 6 21 12 15 18Z" fill="currentColor"/></svg></i></span>
 </div>
 <button aria-label="${t.ko} 적용 전">적용 전</button><button aria-label="${t.ko} 적용 후">적용 후</button>
 </div><div class="adjust"><label for="${control}">${name}</label>
 <input id="${control}" type="range" min="${min}" max="${max}" value="${initial}"><output for="${control}"></output>
 ${startSeed?`<button aria-label="${t.ko} 새로 생성">${icon('reset',16)}새로 생성</button>`:''}</div>`;
 const mapInfo={
  normal:['노멀 맵','색으로 표면의 방향을 기록한 그림이에요. 보라색은 정면을 가리켜요. 조명을 돌려도 이 그림은 그대로이고 벽의 밝은 부분만 움직여요.'],
  noise:['노이즈 무늬','밝은 곳은 지형이 높아지고 어두운 곳은 낮아져요. 굴곡 강도는 이 무늬가 높이에 미치는 영향을 바꿔요. 새로 생성하면 무늬 자체가 바뀌어요.']
 }[t.id];
 let map;
 if(mapInfo){
  const details=document.createElement('details');
  details.className='map-info';
  details.innerHTML=`<summary>${mapInfo[0]} 보기</summary><canvas width="${W}" height="${H}" role="img" aria-label="${mapInfo[0]}"></canvas><p>${mapInfo[1]}</p>`;
  box.closest('article').querySelector('.copy').append(details);
  map=details.querySelector('canvas').getContext('2d');
  details.ontoggle=()=>{if(details.open)complete()};
 }
 const wipe=box.querySelector('.wipe'),adjust=box.querySelector('input'),readout=box.querySelector('output');
 const [before,after]=box.querySelectorAll('.compare button');
 let split=50,seed=startSeed,frame=0;
 function move(value){
  split=clamp(Math.round(value),0,100);
  wipe.parentNode.style.setProperty('--split',split+'%');
  wipe.toggleAttribute('data-end',split===100||split===0);
  wipe.setAttribute('aria-valuenow',split);
  wipe.setAttribute('aria-valuetext',`적용 전 ${split}%, 적용 후 ${100-split}%`);
  restore.hidden=split>0&&split<100;
  for(const [button,end,title] of [[before,100,'적용 전'],[after,0,'적용 후']]){
   button.setAttribute('aria-pressed',split===end);
   button.title=split===end?'다시 비교하기':title+' 화면만 보기';

  }
 }
 const restore=document.createElement('button');
 restore.textContent='비교하기';restore.className='restore';
 restore.setAttribute('aria-label',t.ko+' 비교하기');
 after.before(restore);
 restore.onclick=()=>{move(50);wipe.focus({preventScroll:true})};
 move(split);
 const compare=value=>{move(value);complete()};
 before.onclick=()=>compare(split===100?50:100);
 after.onclick=()=>compare(split===0?50:0);
 function drag(e){
  const r=wipe.getBoundingClientRect();
  compare((e.clientX-r.left)*100/r.width);
 }
 wipe.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  wipe.setPointerCapture(e.pointerId);drag(e);
 };
 wipe.onpointermove=e=>{if(wipe.hasPointerCapture(e.pointerId))drag(e)};
 wipe.onkeydown=e=>{
  const positions={ArrowLeft:split-5,ArrowRight:split+5,ArrowUp:split+5,ArrowDown:split-5,Home:0,End:100,Enter:50,' ':50};
  if(Object.hasOwn(positions,e.key)){e.preventDefault();compare(positions[e.key])}
 };
 let render;
 function refresh(){
  const value=+adjust.value;
  readout.textContent=value+unit;
  adjust.setAttribute('aria-valuetext',value+unit);
  adjust.style.setProperty('--val',(value-min)/(max-min)*100+'%');
  if(!frame)frame=requestAnimationFrame(()=>{
   frame=0;
   if(!box.isConnected)return;
   render??=renderer(...Array.from(box.querySelectorAll('canvas'),c=>c.getContext('2d')),map);
   render(+adjust.value,seed);
  });
 }
 function change(){
  if(split===100)move(50);
  refresh();complete();
 }
 adjust.oninput=change;
 if(startSeed)box.querySelector('.adjust button').onclick=()=>{seed++;change()};
 refresh();
};

})();

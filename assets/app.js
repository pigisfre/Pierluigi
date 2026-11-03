'use strict';
const detail=document.querySelector('#detail'),menu=document.querySelector('#menu'),panel=document.querySelector('#panel-content'),menuButton=document.querySelector('.menu-button');
// Contenuti: letti dalle sezioni statiche dell'HTML (indicizzabili e leggibili anche senza JavaScript).
const data={};
for(const section of document.querySelectorAll('.routes .route')){
 data[section.id]={number:section.dataset.number,label:section.dataset.label,next:section.dataset.next,title:section.querySelector('h2').innerHTML,body:section.querySelector('.route-body').innerHTML};
}
document.querySelector('.routes')?.remove();
const aliases={sport:"fuori-schermo",ascolti:"fuori-schermo",progetti:"lavoro"};
// Memory: pure state, shared by the UI and the checks.
function createMemoryGame(deck){
 if(!Array.isArray(deck)||deck.length<2||deck.length%2)throw new Error('Il mazzo deve contenere coppie.');
 const counts=new Map();for(const key of deck)counts.set(key,(counts.get(key)||0)+1);
 if([...counts.values()].some(count=>count!==2))throw new Error('Ogni carta deve avere una sola coppia.');
 const state={deck:[...deck],open:[],matched:new Set(),moves:0};
 return {state,select(index){
  if(!Number.isInteger(index)||index<0||index>=state.deck.length||state.open.includes(index)||state.matched.has(index)||state.open.length===2)return 'ignored';
  state.open.push(index);if(state.open.length===1)return 'open';state.moves++;
  const [first,second]=state.open;
  if(state.deck[first]===state.deck[second]){state.matched.add(first);state.matched.add(second);state.open=[];return state.matched.size===state.deck.length?'complete':'match';}
  return 'mismatch';
 },closeMismatch(){if(state.open.length===2)state.open=[];}};
}
// Memory: presentation and lifecycle.
const icon=name=>`<svg class="ui-icon ui-icon--${name}" aria-hidden="true" focusable="false"><use href="#ic-${name}"/></svg>`;
const memoryCatalog={
 music:{label:'Musica',rank:'A',suit:icon('spade'),copy:'Drake, The Weeknd, Sade e A$AP Rocky. Poi si va a ballare.'},
 anime:{label:'Anime',rank:'K',suit:icon('heart'),copy:'Jujutsu Kaisen, Bleach e Attack on Titan: la top 3.'},
 sport:{label:'Sport',rank:'Q',suit:icon('club'),copy:'Palestra, padel e beach volley. La corsa? Ne parliamo.'},
 screen:{label:'Cinema',rank:'J',suit:icon('diamond'),copy:'Guy Ritchie, Nolan e Marvel. Poi Suits e White Collar.'}
};
let memorySession=null;
function disposeMemory(){if(memorySession){memorySession.destroy();memorySession=null;}}
function setupMemory(container){
 const root=container.querySelector('[data-memory]');if(!root)return;
 const board=root.querySelector('[data-memory-board]'),status=root.querySelector('[data-memory-status]'),feedback=root.querySelector('[data-memory-feedback]'),replay=root.querySelector('[data-memory-replay]');
 let game,timer=0,round=0;
 function paint(){
  const state=game.state;
  for(const button of board.querySelectorAll('[data-memory-card]')){
   const index=Number(button.dataset.memoryCard),revealed=state.open.includes(index)||state.matched.has(index),matched=state.matched.has(index);
   button.classList.toggle('is-revealed',revealed);button.classList.toggle('is-matched',matched);
   button.setAttribute('aria-label',revealed?memoryCatalog[state.deck[index]].label+(matched?', coppia trovata':', carta scoperta'):'Carta coperta '+(index+1));
   button.setAttribute('aria-pressed',String(revealed));button.setAttribute('aria-disabled',String(matched));
  }
  const text=state.matched.size/2+' / 4 coppie · '+state.moves+' mosse';if(status.textContent!==text)status.textContent=text;
  root.classList.toggle('is-complete',state.matched.size===state.deck.length);
 }
 function newGame(){
  clearTimeout(timer);round++;
  const deck=Object.keys(memoryCatalog).flatMap(key=>[key,key]);
  for(let index=deck.length-1;index>0;index--){const other=Math.floor(Math.random()*(index+1));[deck[index],deck[other]]=[deck[other],deck[index]];}
  game=createMemoryGame(deck);
  const sparkle=icon('sparkle');
  const cards=deck.map((key,index)=>{
   const card=memoryCatalog[key],button=document.createElement('button');button.type='button';button.className='memory-card';button.dataset.memoryCard=String(index);
   button.innerHTML='<span class="memory-card-turn"><span class="memory-card-side memory-card-side--back" aria-hidden="true"><span class="memory-back-print"><span class="memory-back-flourish">'+sparkle+'</span><span class="memory-medallion"><span class="memory-monogram">PS</span><span class="memory-back-star">'+sparkle+'</span><span class="memory-monogram is-inverted">PS</span></span><span class="memory-back-flourish is-inverted">'+sparkle+'</span></span></span><span class="memory-card-side memory-card-side--face" aria-hidden="true"><span class="memory-corner"><span>'+card.rank+'</span><span>'+card.suit+'</span></span><svg class="memory-art" viewBox="0 0 64 64" aria-hidden="true"><use href="#i-'+key+'"/></svg><span class="memory-category">'+card.label+'</span><span class="memory-corner memory-corner--bottom"><span>'+card.rank+'</span><span>'+card.suit+'</span></span><span class="memory-matched-mark">'+icon('check')+'</span></span></span>';
   return button;
  });
  board.replaceChildren(...cards);feedback.textContent='Gira due carte e trova le coppie. Nessun timer.';paint();
 }
 function onCard(event){
  const button=event.target.closest('[data-memory-card]');if(!button||!board.contains(button))return;
  const index=Number(button.dataset.memoryCard),result=game.select(index);if(result==='ignored')return;paint();
  if(result==='match')feedback.textContent=memoryCatalog[game.state.deck[index]].copy;
  if(result==='complete')feedback.textContent='Quattro coppie. Zero bluff. Ti va un’altra mano?';
  if(result==='mismatch'){
   const currentRound=round;
   timer=setTimeout(()=>{if(currentRound!==round||!root.isConnected)return;game.closeMismatch();paint();},1100);
  }
 }
 board.addEventListener('click',onCard);replay.addEventListener('click',newGame);newGame();
 memorySession={destroy(){round++;clearTimeout(timer);board.removeEventListener('click',onCard);replay.removeEventListener('click',newGame);}};
}

function createTransitionGate(schedule=setTimeout,unschedule=clearTimeout){
 let timer=null,revision=0;
 function cancel(){revision++;if(timer!==null){unschedule(timer);timer=null;}}
 function run(callback,delay=0){cancel();const expected=revision;if(delay<=0){callback();return;}timer=schedule(()=>{if(expected!==revision)return;timer=null;callback();},delay);}
 return {run,cancel};
}
// Scroll lens: geometry. Positive offsets sample lower pixels at the top edge.
function sectionLensShift(position,bandRatio){
 if(!Number.isFinite(position)||!Number.isFinite(bandRatio)||bandRatio<=0)return 0;
 const y=Math.min(1,Math.max(0,position)),band=Math.min(.25,bandRatio);
 const edge=y<band?1-y/band:y>1-band?1-(1-y)/band:0;
 if(edge<=0)return 0;
 const profile=1-Math.sqrt(Math.max(0,1-edge*edge));
 return y<.5?profile:-profile;
}
function sectionLensView(bounds,headerBounds,coarse){
 const top=Math.max(bounds.top,Math.min(bounds.bottom-1,headerBounds.bottom)),height=Math.max(1,bounds.bottom-top);
 const band=Math.min(64,Math.max(22,height*.08)),strength=coarse?.55:.8;
 return {top,bottom:bounds.bottom,height,band,ratio:Math.min(.25,band/height),scale:band*strength*255/127,margin:Math.ceil(band*strength)+2};
}
function sectionLensTouchesEdge(rect,view){
 return rect.width>0&&rect.height>0&&rect.bottom>=view.top-view.margin&&rect.top<=view.bottom+view.margin&&(rect.top<view.top+view.band||rect.bottom>view.bottom-view.band);
}
function sectionLensGreen(position,bandRatio){return 128+Math.round(127*sectionLensShift(position,bandRatio));}
// Scroll lens: desktop controller. Touch/phone layouts use the native CSS scrollport.
function createSectionScrollLens({scroller,content,header,motion,compact}){
 const noop={refresh(){},resume(){},pause(){},destroy(){}};
 if(!window.CSS?.supports('filter','url("#ps-lens-probe")'))return noop;
 const ns='http://www.w3.org/2000/svg',xlink='http://www.w3.org/1999/xlink';
 const svg=document.createElementNS(ns,'svg'),defs=document.createElementNS(ns,'defs');
 svg.setAttribute('class','section-lens-definitions');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.append(defs);document.body.append(svg);
 const skip='a,button,input,textarea,select,summary,svg,canvas,[role="group"],[data-memory],.memory-game,.memory-board,.memory-card';
 let records=[],frame=0,dirty=true,active=false,printing=false,serial=0,mapKey='',mapUrl='',destroyed=false;
 function clearRecords(){for(const record of records){record.element.classList.remove('has-section-lens');record.element.style.removeProperty('--section-lens-filter');}records=[];defs.replaceChildren();}
 function schedule(){if(!frame&&active&&!destroyed&&!motion.matches&&!compact.matches&&!printing)frame=requestAnimationFrame(draw);}
 function invalidate(){dirty=true;schedule();}
 function makeMap(ratio){
  const key=ratio.toFixed(6);if(key===mapKey)return mapUrl;
  const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1024;
  const context=canvas.getContext('2d');if(!context)return '';
  const pixels=context.createImageData(1,1024);
  for(let row=0;row<1024;row++){const index=row*4;pixels.data[index]=128;pixels.data[index+1]=sectionLensGreen(row/1023,ratio);pixels.data[index+2]=128;pixels.data[index+3]=255;}
  context.putImageData(pixels,0,0);mapUrl=canvas.toDataURL('image/png');mapKey=key;return mapUrl;
 }
 function collect(view){
  clearRecords();
  function walk(element){
   if(element.matches(skip)||element.closest('[data-memory]'))return;
   const rect=element.getBoundingClientRect();if(!rect.width||!rect.height)return;
   const controls=element.querySelector(skip),display=getComputedStyle(element).display;
   const breakUp=element.matches('.ink-hobbies,.offscreen-intro,.weekend-top')||rect.height>Math.max(260,view.height*.88);
   if(!controls&&!breakUp&&display!=='inline')records.push({element,filter:null,image:null,displacement:null,signature:''});
   else for(const child of element.children)walk(child);
  }
  for(const child of content.children)walk(child);
 }
 function createFilter(record,url){
  const id='ps-section-lens-'+(++serial),filter=document.createElementNS(ns,'filter');
  filter.id=id;filter.setAttribute('filterUnits','userSpaceOnUse');filter.setAttribute('primitiveUnits','userSpaceOnUse');filter.setAttribute('color-interpolation-filters','sRGB');
  const neutral=document.createElementNS(ns,'feFlood');neutral.setAttribute('flood-color','rgb(128,128,128)');neutral.setAttribute('result','neutral');
  const image=document.createElementNS(ns,'feImage');image.setAttribute('href',url);image.setAttributeNS(xlink,'xlink:href',url);image.setAttribute('preserveAspectRatio','none');image.setAttribute('result','edge-map');
  const composite=document.createElementNS(ns,'feComposite');composite.setAttribute('in','edge-map');composite.setAttribute('in2','neutral');composite.setAttribute('operator','over');composite.setAttribute('result','covered-map');
  const channels=document.createElementNS(ns,'feComponentTransfer');channels.setAttribute('in','covered-map');channels.setAttribute('result','lens-map');
  for(const [name,slope,intercept] of [['feFuncR',0,.5],['feFuncG',1,-1/510],['feFuncB',0,.5],['feFuncA',0,1]]){const channel=document.createElementNS(ns,name);channel.setAttribute('type','linear');channel.setAttribute('slope',String(slope));channel.setAttribute('intercept',String(intercept));channels.append(channel);}
  const displacement=document.createElementNS(ns,'feDisplacementMap');displacement.setAttribute('in','SourceGraphic');displacement.setAttribute('in2','lens-map');displacement.setAttribute('xChannelSelector','R');displacement.setAttribute('yChannelSelector','G');
  filter.append(neutral,image,composite,channels,displacement);defs.append(filter);
  record.filter=filter;record.image=image;record.displacement=displacement;record.element.style.setProperty('--section-lens-filter','url("#'+id+'")');
 }
 function draw(){
  frame=0;if(!active||!scroller.open||motion.matches||compact.matches||printing||destroyed)return;
  const bounds=scroller.getBoundingClientRect();if(bounds.height<=1)return;
  const view=sectionLensView(bounds,header.getBoundingClientRect(),bounds.width<=600);
  if(dirty){collect(view);dirty=false;}
  const measurements=records.map(record=>({record,rect:record.element.getBoundingClientRect()}));
  let url;try{url=makeMap(view.ratio);}catch{pause();return;}if(!url){pause();return;}
  for(const {record,rect} of measurements){
   if(!sectionLensTouchesEdge(rect,view)){record.element.classList.remove('has-section-lens');continue;}
   if(!record.filter)createFilter(record,url);
   const signature=[Math.round(rect.width*10),Math.round(rect.height*10),Math.round((view.top-rect.top)*10),Math.round(view.height*10),view.scale.toFixed(2),url].join('|');
   if(signature!==record.signature){
    record.filter.setAttribute('x','-2');record.filter.setAttribute('y',String(-view.margin));record.filter.setAttribute('width',String(rect.width+4));record.filter.setAttribute('height',String(rect.height+2*view.margin));
    record.image.setAttribute('x','-2');record.image.setAttribute('y',String(view.top-rect.top));record.image.setAttribute('width',String(rect.width+4));record.image.setAttribute('height',String(view.height));
    record.image.setAttribute('href',url);record.image.setAttributeNS(xlink,'xlink:href',url);record.displacement.setAttribute('scale',String(view.scale));record.signature=signature;
   }
   record.element.classList.add('has-section-lens');
  }
 }
 function pause(){active=false;if(frame)cancelAnimationFrame(frame);frame=0;clearRecords();dirty=true;}
 function resume(){if(destroyed)return;active=true;dirty=true;if(motion.matches||compact.matches){clearRecords();return;}schedule();}
 function refresh(){dirty=true;if(scroller.open)resume();}
 const onMotion=()=>motion.matches?pause():scroller.open&&resume();
 const onMode=()=>compact.matches?pause():scroller.open&&resume();
 const onChange=mutations=>{if(mutations.some(mutation=>!(mutation.target.nodeType===1?mutation.target:mutation.target.parentElement)?.closest('[data-memory]')))invalidate();};
 const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(invalidate):null;
 observer?.observe(content);observer?.observe(scroller);observer?.observe(header);
 const mutation=typeof MutationObserver!=='undefined'?new MutationObserver(onChange):null;mutation?.observe(content,{childList:true,subtree:true});
 const beforePrint=()=>{printing=true;pause();},afterPrint=()=>{printing=false;if(scroller.open)resume();};
 const onVisibility=()=>{if(document.hidden)pause();else if(scroller.open)resume();};
 scroller.addEventListener('scroll',schedule,{passive:true});content.addEventListener('load',invalidate,true);content.addEventListener('toggle',invalidate,true);
 window.addEventListener('resize',invalidate);window.visualViewport?.addEventListener('resize',invalidate);motion.addEventListener('change',onMotion);compact.addEventListener('change',onMode);
 window.addEventListener('beforeprint',beforePrint);window.addEventListener('afterprint',afterPrint);document.addEventListener('visibilitychange',onVisibility);document.fonts?.ready.then(()=>{if(!destroyed)invalidate();});
 return {refresh,resume,pause,destroy(){pause();destroyed=true;observer?.disconnect();mutation?.disconnect();svg.remove();scroller.removeEventListener('scroll',schedule);content.removeEventListener('load',invalidate,true);content.removeEventListener('toggle',invalidate,true);window.removeEventListener('resize',invalidate);window.visualViewport?.removeEventListener('resize',invalidate);motion.removeEventListener('change',onMotion);compact.removeEventListener('change',onMode);window.removeEventListener('beforeprint',beforePrint);window.removeEventListener('afterprint',afterPrint);document.removeEventListener('visibilitychange',onVisibility);}};
}

const navigationGate=createTransitionGate();
const scene=document.querySelector('.scene'),camera=document.querySelector('.scene-camera');
const scenePieces=[...document.querySelectorAll('.scene-piece')],sceneLinks=[...document.querySelectorAll('.hotspot')];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)'),finePointer=matchMedia('(pointer: fine)');
const sceneFocus={profilo:[50,45],lavoro:[23,51],contatti:[82,31],'fuori-schermo':[82,75]};
const sceneDepth={profilo:8,lavoro:20,contatti:26,'fuori-schermo':18};
let previousFocus=null,active='',toastTimer,openingKey='',pointerFrame=0,lastPointer=null;
const sectionLens=createSectionScrollLens({scroller:detail,content:panel,header:detail.querySelector('.panel-top'),motion:reducedMotion,compact:matchMedia('(pointer: coarse), (max-width: 600px)')});
function clearPointerMotion(){
 if(pointerFrame){cancelAnimationFrame(pointerFrame);pointerFrame=0;}
 lastPointer=null;
 for(const piece of scenePieces){piece.style.setProperty('--pointer-x','0px');piece.style.setProperty('--pointer-y','0px');piece.style.setProperty('--pointer-turn','0deg');}
}
function highlightScene(key,kind='hover'){
 for(const piece of scenePieces)piece.classList.toggle(kind==='selected'?'is-selected':'is-hovered',piece.dataset.piece===key);
}
function resetSceneView(){
 clearPointerMotion();scene.classList.remove('is-travelling','is-focused');scene.removeAttribute('aria-busy');
 for(const piece of scenePieces)piece.classList.remove('is-selected','is-hovered');
 camera.style.transform='scale(1)';
}
function restorePreviousFocus(){if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}
function leaveSection({immediate=false,restoreFocus=true}={}){
 navigationGate.cancel();sectionLens.pause();disposeMemory();openingKey='';active='';resetSceneView();
 if(menu.open)menu.close();menuButton.setAttribute('aria-expanded','false');
 const finish=()=>{if(detail.open)detail.close();detail.classList.remove('is-closing');if(restoreFocus)restorePreviousFocus();};
 if(detail.open&&!immediate&&!reducedMotion.matches){detail.classList.add('is-closing');navigationGate.run(finish,190);}else finish();
}
function renderSection(key){
 detail.dataset.section=key;
 if(active!==key){
  disposeMemory();
  panel.innerHTML=`<span class="section-eyebrow">${data[key].number} / ${data[key].label}</span><h2 id="panel-title">${data[key].title}</h2>${data[key].body}`;
  document.querySelector('#next-section').href='#'+data[key].next;active=key;detail.scrollTop=0;panel.scrollTop=0;
  if(key==='memory')setupMemory(panel);
  sectionLens.refresh();
 }
 const printButton=document.querySelector('#print-cv'),copyButton=document.querySelector('#copy-link');
 if(printButton)printButton.onclick=()=>window.print();if(copyButton)copyButton.onclick=copyLink;
}
function finishOpening(key){
 if(active!==key)return;
 openingKey='';scene.classList.remove('is-travelling');scene.removeAttribute('aria-busy');detail.classList.remove('is-closing');
 if(!detail.open)detail.showModal();
 sectionLens.resume();
}
function route({fromScene=false}={}){
 const requestedKey=location.hash.slice(1),key=aliases[requestedKey]||requestedKey;
 if(aliases[requestedKey])history.replaceState(null,'','#'+key);
 if(!data[key]){leaveSection();return;}
 navigationGate.cancel();openingKey='';
 if(menu.open)menu.close();menuButton.setAttribute('aria-expanded','false');detail.classList.remove('is-closing');
 const alreadyOpen=detail.open;
 if(!alreadyOpen)previousFocus=document.activeElement;
 renderSection(key);
 if(alreadyOpen){scene.classList.remove('is-travelling');scene.removeAttribute('aria-busy');sectionLens.resume();return;}
 if(fromScene&&!reducedMotion.matches&&sceneFocus[key]){
  clearPointerMotion();highlightScene('', 'hover');highlightScene(key,'selected');
  const [x,y]=sceneFocus[key];camera.style.transformOrigin=`${x}% ${y}%`;camera.style.transform='scale(1.14)';
  scene.classList.add('is-focused','is-travelling');scene.setAttribute('aria-busy','true');openingKey=key;
  navigationGate.run(()=>finishOpening(key),230);
 }else{resetSceneView();finishOpening(key);}
}
function goHome(){history.pushState(null,'',location.pathname+location.search);leaveSection();}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2800);}
async function copyLink(){
 const base=document.querySelector('link[rel="canonical"]')?.href||location.origin+location.pathname;
 try{await navigator.clipboard.writeText(base+'#curriculum');toast('Link del curriculum copiato.');}catch{toast('Puoi copiare il link dalla barra degli indirizzi.');}
}
for(const link of sceneLinks){
 const key=link.getAttribute('href').slice(1);
 link.addEventListener('click',event=>{
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!data[key])return;
  event.preventDefault();history.pushState(null,'','#'+key);route({fromScene:true});
 });
 link.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'&&!detail.open&&!openingKey)highlightScene(key);});
 link.addEventListener('pointerleave',()=>{if(!detail.open&&!openingKey)highlightScene('');});
 link.addEventListener('focus',()=>{if(!detail.open&&!openingKey)highlightScene(key);});
 link.addEventListener('blur',()=>{if(!detail.open&&!openingKey)highlightScene('');});
}
scene.addEventListener('pointermove',event=>{
 if(event.pointerType==='touch'||!finePointer.matches||reducedMotion.matches||detail.open||menu.open||openingKey)return;
 lastPointer={x:event.clientX,y:event.clientY};
 if(pointerFrame)return;
 pointerFrame=requestAnimationFrame(()=>{
  pointerFrame=0;if(!lastPointer)return;
  const r=scene.getBoundingClientRect(),x=Math.max(-.5,Math.min(.5,(lastPointer.x-r.left)/r.width-.5)),y=Math.max(-.5,Math.min(.5,(lastPointer.y-r.top)/r.height-.5));
  for(const piece of scenePieces){const depth=sceneDepth[piece.dataset.piece]||8;piece.style.setProperty('--pointer-x',`${x*depth}px`);piece.style.setProperty('--pointer-y',`${y*depth*.7}px`);piece.style.setProperty('--pointer-turn',`${x*depth*.07}deg`);}
 });
});
scene.addEventListener('pointerleave',clearPointerMotion);
finePointer.addEventListener('change',clearPointerMotion);
reducedMotion.addEventListener('change',()=>{
 if(!reducedMotion.matches)return;
 const pending=openingKey;resetSceneView();if(pending){navigationGate.cancel();finishOpening(pending);}
});
menuButton.addEventListener('click',()=>{
 if(openingKey){history.replaceState(null,'',location.pathname+location.search);leaveSection({immediate:true,restoreFocus:false});}
 if(menu.open){menu.close();menuButton.setAttribute('aria-expanded','false');}else{menu.showModal();menuButton.setAttribute('aria-expanded','true');}
});
document.querySelector('.close-menu').addEventListener('click',()=>{menu.close();menuButton.setAttribute('aria-expanded','false');menuButton.focus();});
document.querySelector('.close-panel').addEventListener('click',goHome);
document.querySelector('.back-link').addEventListener('click',event=>{event.preventDefault();goHome();});
detail.addEventListener('cancel',event=>{event.preventDefault();goHome();});
menu.addEventListener('cancel',()=>menuButton.setAttribute('aria-expanded','false'));
detail.addEventListener('click',event=>{if(event.target===detail){const r=detail.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right)goHome();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&openingKey){event.preventDefault();goHome();}});
window.addEventListener('hashchange',()=>route());window.addEventListener('popstate',()=>route());route();

const hobbyModes={
 music:{headphones:{tags:['Drake','The Weeknd','Sade','A$AP Rocky'],caption:'R&B americano e rap. Volume su.'},dance:{tags:['Tech house','ANOTR','PAWSA'],caption:'Il cardio che prenoto volentieri.'}},
 sport:{gym:{tags:['Funzionale','Sala attrezzi'],caption:'La costanza c’è. La corsa, meno.'},court:{tags:['Padel','Beach volley'],caption:'Cambio campo. La voglia di giocare resta.'},run:{tags:['Ogni tanto','Poco entusiasmo'],caption:'C’è anche la corsa. Ma non roviniamo il momento.'}},
 screen:{cinema:{tags:['Guy Ritchie','Christopher Nolan','Marvel'],caption:'Colpi di scena: sì. Spiegazioni: dopo.'},series:{tags:['Suits','White Collar'],caption:'Un altro episodio. Con un certo stile.'}},
 weekend:{routine:{title:'Mi alleno.<br><em>Anche a tavola ci provo.</em>',caption:'Funzionale, pesi e un occhio all’alimentazione.'},party:{title:'Weekend.<br><em>Plot twist.</em>',caption:'La scheda cambia: spazio alle uscite e alla festa.'}}
};
panel.addEventListener('click',event=>{
 const button=event.target.closest('[data-hobby-choice]');if(!button||!panel.contains(button))return;
 const [kind,mode]=button.dataset.hobbyChoice.split(':'),choice=hobbyModes[kind]?.[mode];if(!choice)return;
 const group=button.closest('[role="group"]');for(const item of group.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===button));
 const target=panel.querySelector('#'+kind+'-choices');if(!target)return;target.replaceChildren();
 if(choice.title){const title=document.createElement('h3');title.innerHTML=choice.title;target.append(title);}
 const caption=document.createElement('p');caption.textContent=choice.caption;target.append(caption);
 if(choice.tags){const tags=document.createElement('div');tags.className='ink-tags';for(const text of choice.tags){const tag=document.createElement('span');tag.textContent=text;tags.append(tag);}target.append(tags);}
 const scene=button.closest('.ink-hobby, .weekend-switchboard');if(scene)scene.dataset.mode=mode;
});

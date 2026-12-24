/* A quiet, standalone-only pull-to-refresh, with native-style touch feedback. */
(function(){
  const TRIGGER=112, START_SLOP=7;
  function gesture(){
    let start=null, distance=0, committed=false;
    return {
      begin(x,y,allowed){start=allowed?{x,y}:null;distance=0;committed=false;return !!start;},
      move(x,y,allowed){
        if(!start)return null;
        const dx=x-start.x,dy=y-start.y;
        if(!allowed||dy<0||Math.abs(dx)>Math.max(START_SLOP,dy*0.9)){
          start=null;distance=0;committed=false;return null;
        }
        if(dy<START_SLOP&&!committed)return 0;
        distance=Math.max(0,dy);committed=true;
        return Math.min(distance/TRIGGER,1);
      },
      end(){const refresh=!!start&&committed&&distance>=TRIGGER;start=null;distance=0;committed=false;return refresh;},
      cancel(){start=null;distance=0;committed=false;},
    };
  }
  if(typeof module==='object'&&module.exports){module.exports={gesture,TRIGGER};return;}
  const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(!standalone||!('ontouchstart' in window||navigator.maxTouchPoints>0))return;
  const root=document.documentElement, masthead=document.querySelector('.masthead');
  const chinese=root.lang.toLowerCase().startsWith('zh');
  root.classList.add('fogpaper-ptr-enabled');
  const indicator=document.createElement('div');indicator.className='fogpaper-ptr';indicator.setAttribute('aria-hidden','true');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.5');svg.setAttribute('stroke-linecap','round');
  const spokes=[];
  for(let i=0;i<12;i++){
    const line=document.createElementNS(svg.namespaceURI,'line');line.setAttribute('x1','16');line.setAttribute('y1','4');line.setAttribute('x2','16');line.setAttribute('y2','9');line.setAttribute('transform','rotate('+i*30+' 16 16)');line.style.setProperty('--spoke',String(i));svg.appendChild(line);spokes.push(line);
  }
  indicator.appendChild(svg);document.body.appendChild(indicator);
  const status=document.createElement('span');status.className='sr-only';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.body.appendChild(status);
  let active=false,loading=false,ready=false,origin=null;
  const g=gesture();
  const blocked=t=>{
    if(!(t instanceof Element))return true;
    const openDialog=[...document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"]')].some(x=>!x.hidden&&x.getAttribute('aria-hidden')!=='true'&&x.getClientRects().length>0);
    if(openDialog||document.body.style.overflow==='hidden'||t.closest('input,textarea,select,button,[contenteditable],pre,dialog,[role="dialog"],[data-ptr-ignore],.wl-editor,.wl-panel'))return true;
    // Generic third-party widgets may have opaque drafts or in-flight writes.
    // Once the visitor opens comments, never reload them via a custom gesture.
    const comments=document.querySelector('#fogpaper-comments');
    if(comments&&(comments.dataset.ptrBusy==='1'||comments.querySelector('.comment-load:disabled')||comments.querySelector('.comment-mount')?.childElementCount))return true;
    for(let el=t;el&&el!==document.body&&el!==root;el=el.parentElement){
      const s=getComputedStyle(el);if(/auto|scroll/.test(s.overflowY)&&el.scrollHeight>el.clientHeight+2)return true;
    }
    return false;
  };
  function reset(){
    g.cancel();active=false;ready=false;origin=null;
    indicator.classList.remove('is-ready','is-loading','is-active');
    status.textContent='';
  }
  function paint(p){
    indicator.classList.toggle('is-active',p>0);
    indicator.style.setProperty('--progress',p);
    const visible=Math.min(12,Math.floor(p*12));
    spokes.forEach((s,i)=>s.style.opacity=i<visible?String(.25+.75*(i+1)/12):'0');
    if((p>=1)!==ready){ready=p>=1;indicator.classList.toggle('is-ready',ready);status.textContent=ready?(chinese?'松手刷新':'Release to refresh'):'';}
  }
  window.addEventListener('touchstart',e=>{
    if(loading)return;
    if(active||e.touches.length!==1||scrollY>1||blocked(e.target)){reset();return;}
    origin=e.target;
    const p=e.touches[0];active=g.begin(p.clientX,p.clientY,true);
    if(masthead)indicator.style.top=Math.max(12,masthead.getBoundingClientRect().bottom+12)+'px';
  },{passive:true});
  window.addEventListener('touchmove',e=>{
    if(!active||loading)return;
    if(e.touches.length!==1){reset();return;}
    const p=e.touches[0];const progress=g.move(p.clientX,p.clientY,scrollY<=1&&!blocked(origin));
    if(progress===null){reset();return;}
    paint(progress);
  },{passive:true});
  window.addEventListener('touchend',()=>{
    if(!active||loading)return;
    const refresh=g.end();active=false;
    if(refresh&&!blocked(origin)&&scrollY<=1){loading=true;paint(1);indicator.classList.add('is-loading');status.textContent=chinese?'正在刷新':'Refreshing';window.location.reload();}
    else reset();
  },{passive:true});
  window.addEventListener('touchcancel',()=>{if(!loading)reset();},{passive:true});
  window.addEventListener('pageshow',e=>{if(e.persisted){loading=false;reset();}});
})();

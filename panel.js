(async()=>{
 const feed=globalThis.slowFeed
 if(feed.closePanel){feed.closePanel();return}
 const host=document.createElement('div')
 host.style.cssText='all:initial!important;position:fixed!important;display:block!important;width:min(304px,100vw)!important;z-index:2147483647!important;direction:ltr!important;visibility:hidden!important'
 const shadow=host.attachShadow({mode:'closed'})
 shadow.innerHTML=`<style>
.box{width:100%;box-sizing:border-box;border:1px solid #bcd6cd;border-radius:16px;box-shadow:0 6px 28px #102f2733;padding:18px;max-height:100vh;overflow:auto;overscroll-behavior:contain;background:#f5f8f6;color:#193d35;font:14px system-ui}
header,section,nav{display:flex;justify-content:space-between;align-items:center}
header{font-size:21px;font-weight:700}small{font:12px system-ui;background:#dcece6;padding:5px 10px;border-radius:20px}
section{margin-top:14px}b{font-size:23px;font-variant-numeric:tabular-nums}
input{width:100%;accent-color:#087863;margin:14px 0}
button{cursor:pointer;border:1px solid #c9dcd6;border-radius:10px;padding:7px min(16px,3vw);background:white;color:inherit;font:inherit}
nav button[aria-pressed=true]{background:#086955;color:white;border-color:#086955;font-weight:600}button:hover{filter:brightness(.94)}#toggle{background:#086955;color:white;width:100%;padding:12px;margin-top:20px;font-weight:bold}
footer{text-align:center;color:#526961;margin-top:12px;font-size:12px}
header{background:#daeee6;border-bottom:1px solid #c3dfd4;margin:-18px -18px 0;padding:15px 18px;cursor:grab;touch-action:none;user-select:none}
header:active{cursor:grabbing;background:#cde7dc}
small{margin-left:auto;background:#f5fbf8}
#close{font:22px/1 system-ui;padding:3px 6px;border:0;background:none;margin-left:6px}
#close:hover{background:#c2e0d4}
.adjust{display:flex;align-items:center;gap:9px;margin:10px 0 14px}
.adjust input{flex:1;min-width:0;margin:0;cursor:pointer}
.adjust button{flex:none;width:30px;height:30px;border-radius:50%;padding:0;display:grid;place-items:center;font:500 21px/1 system-ui;color:#086955;touch-action:manipulation}
.adjust button:active{background:#daeee6}
.adjust button:disabled{opacity:.4;cursor:default}
</style><div class="box" role="region" aria-label="慢刷">
<header title="按住拖动面板"><span style="display:flex;align-items:center;gap:8px"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="26" height="26">
 <defs><linearGradient id="sea" x2="0.4" y2="1"><stop stop-color="#09947b"/><stop offset="1" stop-color="#045449"/></linearGradient></defs>
 <rect x="2" y="2" width="124" height="124" rx="34" fill="url(#sea)"/>
 <g fill="none" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">
  <path d="M32 36 Q64 69 96 36" stroke="#8ff4c3"/>
  <path d="M32 68 L64 96 96 68" stroke="#fff"/>
 </g>
</svg>
慢刷</span><small>连接中</small><button id="close" title="关闭面板（保留滚动状态）" aria-label="关闭面板">×</button></header>
<section><label for="speed">滚动速度</label><span><b>160</b> 像素 / 秒</span></section>
<div class="adjust">
<button id="minus" aria-label="减速 5 像素每秒" title="减速 5 像素/秒">−</button>
<input id="speed" type="range" min="5" max="400" value="160" step="5" disabled>
<button id="plus" aria-label="加速 5 像素每秒" title="加速 5 像素/秒">+</button>
</div>
<nav><button data-v="20">慢读</button><button data-v="60">浏览</button><button data-v="160">快刷</button></nav>
<button id="toggle" disabled>开始滚动</button>
<footer>向上回看即暂停 · 切走暂停，切回继续</footer>
</div>`
 const $=s=>shadow.querySelector(s)
 const slider=$('input'), header=$('header'),toggle=$('#toggle')
 let drag,timer
 function position(x,y){
  const w=Math.min(innerWidth,document.documentElement.clientWidth),h=innerHeight
  host.style.setProperty('left',Math.max(0,Math.min(x,w-host.offsetWidth))+'px','important')
  host.style.setProperty('top',Math.max(0,Math.min(y,h-host.offsetHeight))+'px','important')
 }
 function resize(){
  const r=host.getBoundingClientRect()
  position(r.left,r.top)
 }
 function close(){
  clearInterval(timer)
  removeEventListener('resize',resize)
  host.remove()
  delete feed.closePanel
 }
 feed.closePanel=close
 $('#close').onclick=close
 header.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('button'))return
  const r=host.getBoundingClientRect()
  drag={x:e.clientX-r.left,y:e.clientY-r.top}
  header.setPointerCapture(e.pointerId)
  e.preventDefault()
 }
 header.onpointermove=e=>{if(drag)position(e.clientX-drag.x,e.clientY-drag.y)}
 header.onlostpointercapture=()=>{drag=null}
 for(const type of ['click','pointerdown','keydown','mousedown'])shadow.addEventListener(type,e=>e.stopPropagation())
 function display(value){
  slider.value=value
  $('#minus').disabled=value<=+slider.min
  $('#plus').disabled=value>=+slider.max
  $('b').textContent=value
  shadow.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===value)))
 }
 function status(){
  const {running,phase}=feed.state()
  if($('small').textContent!==phase)$('small').textContent=phase
  const label=running?'暂停滚动':'开始滚动'
  if(toggle.textContent!==label)toggle.textContent=label
 }
 const {speedV2}=await chrome.storage.local.get({speedV2:160})
 if(feed.closePanel!==close)return
 feed.setSpeed(feed.state().speed??speedV2)
 display(feed.state().speed)
 slider.disabled=toggle.disabled=false
 slider.oninput=()=>{
  const v=+slider.value
  display(v)
  feed.setSpeed(v)
  chrome.storage.local.set({speedV2:v})
 }
 $('#minus').onclick=()=>{slider.stepDown();slider.oninput()}
 $('#plus').onclick=()=>{slider.stepUp();slider.oninput()}
 shadow.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{slider.value=b.dataset.v;slider.oninput()})
 toggle.onclick=()=>{feed.state().running?feed.stop():feed.start();status()}
 status()
 document.documentElement.append(host)
 position(Math.min(innerWidth,document.documentElement.clientWidth)-host.offsetWidth-8,12)
 host.style.setProperty('visibility','visible','important')
 addEventListener('resize',resize)
 timer=setInterval(status,250)
})()

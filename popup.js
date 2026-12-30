const $=s=>document.querySelector(s), slider=$('input'), toggle=$('#toggle')
let tabId, running=false
function display(v){slider.value=v;$('b').textContent=v
 document.querySelectorAll('nav button').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.v===+v)))
}
function status({running:on,phase}){
 running=on
 $('small').textContent=phase
 toggle.textContent=on?'暂停滚动':'开始滚动'
}
function fail(){
 $('small').textContent='不可用'
 $('footer').textContent='请打开普通网页，加载完成后再试'
 document.querySelectorAll('input,button').forEach(el=>el.disabled=true)
}
async function send(action){
 try{
 const res=await chrome.tabs.sendMessage(tabId,{action,speed:+slider.value},{frameId:0})
 status(res)
 }catch{fail()}
}
async function init(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 tabId=tab.id
 const {speedV2:speed}=await chrome.storage.local.get({speedV2:160})
 const [{result}]=await chrome.scripting.executeScript({target:{tabId},files:['scroll.js']})
 const port=chrome.tabs.connect(tabId,{name:'flow-panel',frameId:0})
 const syncFocus=()=>port.postMessage(document.hasFocus())
 window.addEventListener('focus',syncFocus)
 window.addEventListener('blur',syncFocus)
 window.addEventListener('pagehide',()=>port.disconnect())
 syncFocus()
 display(result.speed??speed)
 status(result)
 setInterval(()=>send('status'),350)
 slider.disabled=toggle.disabled=false
 slider.oninput=()=>{
 display(+slider.value)
 chrome.storage.local.set({speedV2:+slider.value})
 send('speed')
 }
 document.querySelectorAll('nav button').forEach(btn=>btn.onclick=()=>{slider.value=btn.dataset.v;slider.oninput()})
 toggle.onclick=()=>send(running?'stop':'start')
 document.onkeydown=e=>{if(e.key==='Escape'&&running)send('stop')}
}
init().catch(fail)

const $=s=>document.querySelector(s), slider=$('input'), toggle=$('#toggle')
let tabId, running=false
function display(v){slider.value=v;$('b').textContent=v}
function status(on){
 running=on
 $('small').textContent=on?'滚动中':'已暂停'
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
 status(res.running)
 }catch{fail()}
}
async function init(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 tabId=tab.id
 const {speed}=await chrome.storage.local.get({speed:40})
 const [{result}]=await chrome.scripting.executeScript({target:{tabId},files:['scroll.js']})
 display(result.speed??speed)
 status(result.running)
 slider.disabled=toggle.disabled=false
 slider.oninput=()=>{
 display(+slider.value)
 chrome.storage.local.set({speed:+slider.value})
 send('speed')
 }
 document.querySelectorAll('nav button').forEach(btn=>btn.onclick=()=>{slider.value=btn.dataset.v;slider.oninput()})
 toggle.onclick=()=>send(running?'stop':'start')
 document.onkeydown=e=>{if(e.key==='Escape'&&running)send('stop')}
}
init().catch(fail)

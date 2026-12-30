(()=>{
 if(globalThis.slowFeed)return slowFeed.state()
 let running=false,speed=null,target,frame,last,carry,stall
 const root=()=>document.scrollingElement
 function choose(){
 const seen=new Set()
 for(const x of [.5,.38,.62,.75,.25]){
 for(const hit of document.elementsFromPoint(innerWidth*x,innerHeight*.5)){
 for(let el=hit;el&&!seen.has(el);el=el.parentElement){
 seen.add(el)
 if(el===root()||el.clientHeight<innerHeight*.35||el.clientWidth<innerWidth*.2)continue
 if(el.scrollHeight>el.clientHeight+1&&/auto|scroll|overlay/.test(getComputedStyle(el).overflowY))return el
 }
 }
 }
 return root()
 }
 const onX=['x.com','www.x.com','mobile.x.com'].includes(location.hostname)
 const expanded=new WeakSet()
 let nextScan=0
 function expandPosts(now){
 if(!onX||now<nextScan||document.hidden)return
 nextScan=now+350
 const posts=document.querySelectorAll('main article[data-testid="tweet"]')
 for(const post of posts){
 const rect=post.getBoundingClientRect()
 if(rect.bottom<=0||rect.top>innerHeight+160||!rect.width)continue
 const body=post.querySelector('[data-testid="tweetText"]')
 if(!body||body.closest('[role="link"],a'))continue
 for(const el of post.querySelectorAll('button,[role="button"]')){
 if(expanded.has(el)||el.closest('a,[href],[role="link"],[target],[aria-disabled="true"],[inert],form')||
    el.matches(':disabled,[aria-expanded="true"]')||el.querySelector('a,[href],[role="link"]'))continue
 if(!/^(显示更多|顯示更多|Show more)$/i.test(el.textContent.trim()))continue
 if(el.dataset.testid!=='tweet-text-show-more-link'&&!body.contains(el)&&
    !body.nextElementSibling?.contains(el))continue
 const box=el.getBoundingClientRect()
 if(!box.width||!box.height||box.bottom<=0||box.top>innerHeight+160||!el.checkVisibility?.({visibilityProperty:true}))continue
 expanded.add(el)
 // Block synchronous same-tab routing while invoking X's inline control.
 const block=e=>{if(e.cancelable)e.preventDefault()}
 window.navigation?.addEventListener('navigate',block)
 try{el.click()}finally{window.navigation?.removeEventListener('navigate',block)}
 break
 }
 }
 }
 let generation=0, foreground=false
 function suspend(){
 generation++
 foreground=false
 cancelAnimationFrame(frame)
 }
 async function refreshFocus(){
 if(!running)return
 suspend()
 if(document.hidden)return
 const request=generation
 try{
 const active=await chrome.runtime.sendMessage({action:'checkFocus'})
 if(request!==generation||!active||document.hidden||!running)return
 foreground=true
 last=performance.now()
 stall=0
 frame=requestAnimationFrame(tick)
 }catch{stop()}
 }
 document.addEventListener('visibilitychange',refreshFocus)
 addEventListener('focus',refreshFocus)
 addEventListener('blur',refreshFocus)
 function stop(){
 running=false
 suspend()
 removeEventListener('keydown',key,true)
 target=null
 }
 function key(e){if(e.key==='Escape')stop()}
 function tick(now){
 if(!running||!foreground||document.hidden)return
 expandPosts(now)
 const dt=Math.min(100,Math.max(0,now-last))
 last=now
 if(!target?.isConnected){target=choose();stall=0}
 carry+=dt*speed/1000
 const step=Math.floor(carry)
 if(step){
 carry-=step
 const before=target.scrollTop
 target.scrollBy({top:step,behavior:'instant'})
 if(target.scrollTop>before)stall=0
 else if(!stall)stall=now
 else if(now-stall>5000){stop();return}
 else if(now-stall>1000)target=choose()
 }
 frame=requestAnimationFrame(tick)
 }
 function start(){
 if(running)return
 target=null
 nextScan=carry=stall=0
 running=true
 addEventListener('keydown',key,true)
 refreshFocus()
 }
 const state=()=>({running,speed})
 globalThis.slowFeed={state}
 chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(msg.action==='refreshFocus'){refreshFocus();reply(true);return}
 speed=msg.speed
 if(msg.action==='start')start()
 if(msg.action==='stop')stop()
 reply(state())
 })
 addEventListener('pagehide',stop)
 return state()
})()

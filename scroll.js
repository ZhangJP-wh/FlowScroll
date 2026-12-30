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
 function stop(){
 running=false
 cancelAnimationFrame(frame)
 removeEventListener('keydown',key,true)
 target=null
 }
 function key(e){if(e.key==='Escape')stop()}
 function tick(now){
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
 target=choose()
 last=performance.now()
 carry=stall=0
 running=true
 addEventListener('keydown',key,true)
 frame=requestAnimationFrame(tick)
 }
 const state=()=>({running,speed})
 globalThis.slowFeed={state}
 chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 speed=msg.speed
 if(msg.action==='start')start()
 if(msg.action==='stop')stop()
 reply(state())
 })
 addEventListener('pagehide',stop)
 return state()
})()

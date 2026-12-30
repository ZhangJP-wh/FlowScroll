// Only the selected tab of each window can be running. Hidden tabs
// recheck their own window when selected, including after a tab move.
async function refresh(){
 const tabs=await chrome.tabs.query({active:true})
 for(const tab of tabs){
  chrome.tabs.sendMessage(tab.id,{action:'refreshFocus'},{frameId:0}).catch(()=>{})
 }
}
chrome.windows.onFocusChanged.addListener(refresh)
chrome.tabs.onActivated.addListener(refresh)
chrome.tabs.onAttached.addListener(refresh)
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(msg.action!=='checkFocus'||!sender.tab)return
 chrome.windows.get(sender.tab.windowId,{populate:true}).then(win=>{
  reply(win.focused&&win.state!=='minimized'&&win.tabs.some(t=>t.id===sender.tab.id&&t.active))
 }).catch(()=>reply(false))
 return true
})

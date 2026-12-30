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
 chrome.windows.get(sender.tab.windowId).then(win=>{
  reply(win.focused&&win.state!=='minimized'&&sender.tab.active)
 }).catch(()=>reply(false))
 return true
})

chrome.action.onClicked.addListener(async tab=>{
 try{
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['scroll.js','panel.js']})
  await chrome.action.setBadgeText({tabId:tab.id,text:''})
 }catch{
  await chrome.action.setBadgeText({tabId:tab.id,text:'!'})
  await chrome.action.setTitle({tabId:tab.id,title:'请在加载完成的普通网页上打开慢刷'})
 }
})

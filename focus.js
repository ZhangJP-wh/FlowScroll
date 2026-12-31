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

// Chrome shares the menu title across windows. Read the selected tab's
// live state, including after the service worker has gone to sleep.
const menuId='flow-toggle'
let revision=0
async function syncMenu(){
 const current=++revision
 const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true})
 if(!tab)return
 const state=await chrome.tabs.sendMessage(tab.id,{action:'status'},{frameId:0}).catch(()=>null)
 if(current!==revision)return
 chrome.contextMenus.update(menuId,{title:state?.running?'停止慢刷':'开启慢刷'},()=>void chrome.runtime.lastError)
}
chrome.runtime.onInstalled.addListener(()=>{
 chrome.contextMenus.removeAll(()=>{
  chrome.contextMenus.create({
   id:menuId,title:'开启慢刷',contexts:['page','selection','link','image','video','audio','frame'],
   documentUrlPatterns:['https://*/*','http://*/*','file:///*']
  },syncMenu)
 })
})
chrome.tabs.onActivated.addListener(syncMenu)
chrome.windows.onFocusChanged.addListener(syncMenu)
chrome.tabs.onUpdated.addListener((id,change,tab)=>{
 if(tab.active&&change.status)syncMenu()
})
chrome.runtime.onMessage.addListener(msg=>{
 if(msg.action==='flowChanged')syncMenu()
})
chrome.contextMenus.onClicked.addListener(async(info,tab)=>{
 if(info.menuItemId!==menuId||!tab)return
 try{
  const target={tabId:tab.id}
  await chrome.scripting.executeScript({target,files:['scroll.js']})
  await chrome.scripting.executeScript({target,func:async()=>{
   const feed=globalThis.slowFeed
   if(feed.state().running){feed.stop();return}
   const {speedV2}=await chrome.storage.local.get({speedV2:160})
   feed.setSpeed(feed.state().speed??speedV2)
   feed.start()
  }})
  await chrome.action.setBadgeText({tabId:tab.id,text:''})
 }catch{
  await chrome.action.setBadgeText({tabId:tab.id,text:'!'})
 }
 syncMenu()
})

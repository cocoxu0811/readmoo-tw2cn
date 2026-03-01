const READMOO_PATTERN = '*://*.readmoo.com/*';

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ enabled: true });
});

async function injectIntoTab(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['lib/opencc-t2cn.js']
    });
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['content.js']
    });
  } catch (e) {
    // 页面可能还未就绪或无权限，忽略
  }
}

async function sendMessageToTab(tabId, message) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch (e) {
    // content script 未就绪，忽略
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!tab.url || !tab.url.includes('readmoo.com')) return;

  if (changeInfo.status === 'complete') {
    chrome.storage.local.get('enabled', async (data) => {
      if (data.enabled !== false) {
        await injectIntoTab(tabId);
        await sendMessageToTab(tabId, {
          action: 'toggleConversion',
          enabled: true
        });
      }
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getState') {
    chrome.storage.local.get('enabled', (data) => {
      sendResponse({ enabled: data.enabled !== false });
    });
    return true;
  }

  if (message.action === 'setState') {
    chrome.storage.local.set({ enabled: message.enabled }, async () => {
      const tabs = await chrome.tabs.query({ url: READMOO_PATTERN });
      for (const tab of tabs) {
        if (message.enabled) {
          await injectIntoTab(tab.id);
        }
        await sendMessageToTab(tab.id, {
          action: 'toggleConversion',
          enabled: message.enabled
        });
      }
      sendResponse({ enabled: message.enabled });
    });
    return true;
  }

  if (message.action === 'injectAllFrames' && sender.tab) {
    injectIntoTab(sender.tab.id).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }
});

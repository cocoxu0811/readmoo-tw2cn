(() => {
  // 防止重复注入
  if (window._tw2cnInjected) return;
  window._tw2cnInjected = true;

  const CONVERTED_ATTR = 'data-tw2cn-original';
  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'IFRAME'
  ]);

  let converter = null;
  let observer = null;
  let enabled = false;
  let rescanTimer = null;

  function initConverter() {
    if (!converter && typeof OpenCC !== 'undefined') {
      converter = OpenCC.Converter({ from: 'twp', to: 'cn' });
    }
    return converter;
  }

  function shouldSkip(node) {
    if (!node || !node.parentElement) return true;
    const parent = node.parentElement;
    if (SKIP_TAGS.has(parent.tagName)) return true;
    if (parent.closest('.ignore-opencc')) return true;
    if (parent.isContentEditable) return true;
    return false;
  }

  function getTextNodes(root) {
    const nodes = [];
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (shouldSkip(node)) return NodeFilter.FILTER_REJECT;
          if (!node.textContent.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }
    return nodes;
  }

  function convertTextNodes(root) {
    const conv = initConverter();
    if (!conv) return;

    const textNodes = getTextNodes(root);
    for (const node of textNodes) {
      const original = node.textContent;
      const converted = conv(original);
      if (converted !== original) {
        if (!node[CONVERTED_ATTR]) {
          node[CONVERTED_ATTR] = original;
        }
        node.textContent = converted;
      }
    }
  }

  function restoreTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (node[CONVERTED_ATTR]) {
        node.textContent = node[CONVERTED_ATTR];
        delete node[CONVERTED_ATTR];
      }
    }
  }

  function convertTitle() {
    if (window !== window.top) return;
    const conv = initConverter();
    if (!conv) return;

    const original = document.title;
    const converted = conv(original);
    if (converted !== original) {
      document._tw2cnOriginalTitle = original;
      document.title = converted;
    }
  }

  function restoreTitle() {
    if (window !== window.top) return;
    if (document._tw2cnOriginalTitle) {
      document.title = document._tw2cnOriginalTitle;
      delete document._tw2cnOriginalTitle;
    }
  }

  // --- Shadow DOM 遍历 ---

  function convertShadowRoots(root) {
    const conv = initConverter();
    if (!conv) return;

    const elements = root.querySelectorAll('*');
    for (const el of elements) {
      if (el.shadowRoot) {
        convertTextNodes(el.shadowRoot);
        convertShadowRoots(el.shadowRoot);
        observeShadowRoot(el.shadowRoot);
      }
    }
  }

  function observeShadowRoot(shadowRoot) {
    const obs = new MutationObserver((mutations) => {
      if (!enabled) return;
      handleMutations(mutations);
    });
    obs.observe(shadowRoot, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  // --- 主动扫描同源 iframe ---

  function scanIframes() {
    const iframes = document.querySelectorAll('iframe');
    for (const iframe of iframes) {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (doc && doc.body) {
          convertTextNodes(doc.body);
          convertShadowRoots(doc.body);
          observeDoc(doc);
        }
      } catch (e) {
        // 跨域无法访问，依赖程序化注入
      }
    }
  }

  const observedDocs = new WeakSet();

  function observeDoc(doc) {
    if (observedDocs.has(doc) || !doc.body) return;
    observedDocs.add(doc);

    const obs = new MutationObserver((mutations) => {
      if (!enabled) return;
      handleMutations(mutations);
    });
    obs.observe(doc.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  // --- MutationObserver ---

  function handleMutations(mutations) {
    const conv = initConverter();
    if (!conv) return;

    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            if (!shouldSkip(node) && node.textContent.trim()) {
              const original = node.textContent;
              const converted = conv(original);
              if (converted !== original) {
                node[CONVERTED_ATTR] = original;
                node.textContent = converted;
              }
            }
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            convertTextNodes(node);
            convertShadowRoots(node);

            if (node.tagName === 'IFRAME') {
              // 新 iframe 出现，请求 background 重新注入
              try {
                chrome.runtime.sendMessage({ action: 'injectAllFrames' });
              } catch (e) {}
              // 同时尝试直接访问同源 iframe
              setTimeout(() => {
                try {
                  const doc = node.contentDocument || node.contentWindow?.document;
                  if (doc && doc.body) {
                    convertTextNodes(doc.body);
                    observeDoc(doc);
                  }
                } catch (e) {}
              }, 500);
            }

            const iframes = node.querySelectorAll?.('iframe');
            if (iframes && iframes.length) {
              try {
                chrome.runtime.sendMessage({ action: 'injectAllFrames' });
              } catch (e) {}
            }
          }
        }
      } else if (mutation.type === 'characterData') {
        const node = mutation.target;
        if (!shouldSkip(node) && node.textContent.trim()) {
          const original = node.textContent;
          if (original !== node[CONVERTED_ATTR]) {
            const converted = conv(original);
            if (converted !== original) {
              node[CONVERTED_ATTR] = original;
              node.textContent = converted;
            }
          }
        }
      }
    }
  }

  function startObserver() {
    if (observer) return;

    observer = new MutationObserver((mutations) => {
      if (!enabled) return;
      handleMutations(mutations);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  // --- 定时重扫描（兜底：处理延迟加载的阅读器内容）---

  function startRescan() {
    stopRescan();
    let count = 0;
    rescanTimer = setInterval(() => {
      if (!enabled) return;
      convertTextNodes(document.body);
      convertShadowRoots(document.body);
      scanIframes();
      count++;
      // 前 30 秒每 2 秒扫一次，之后每 5 秒扫一次，60 次后停止
      if (count > 15) {
        stopRescan();
        rescanTimer = setInterval(() => {
          if (!enabled) return;
          convertTextNodes(document.body);
          scanIframes();
        }, 5000);
      }
    }, 2000);
  }

  function stopRescan() {
    if (rescanTimer) {
      clearInterval(rescanTimer);
      rescanTimer = null;
    }
  }

  // --- 开启 / 关闭 ---

  function enableConversion() {
    if (enabled) {
      // 已开启则仅做一次重扫描
      convertTextNodes(document.body);
      convertShadowRoots(document.body);
      scanIframes();
      return;
    }
    enabled = true;
    convertTextNodes(document.body);
    convertShadowRoots(document.body);
    convertTitle();
    startObserver();
    scanIframes();
    startRescan();
  }

  function disableConversion() {
    enabled = false;
    stopObserver();
    stopRescan();
    restoreTextNodes(document.body);
    restoreTitle();
  }

  // --- 消息通信 ---

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggleConversion') {
      if (message.enabled) {
        enableConversion();
      } else {
        disableConversion();
      }
      sendResponse({ ok: true });
    }
    return true;
  });

  chrome.runtime.sendMessage({ action: 'getState' }, (response) => {
    if (chrome.runtime.lastError) return;
    if (response && response.enabled) {
      enableConversion();
    }
  });
})();

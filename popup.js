const toggle = document.getElementById('toggle');
const statusEl = document.getElementById('status');

function updateStatus(on) {
  if (on) {
    statusEl.innerHTML = '当前状态：<span class="on">已开启</span>';
  } else {
    statusEl.innerHTML = '当前状态：<span class="off">已关闭</span>';
  }
}

chrome.runtime.sendMessage({ action: 'getState' }, (response) => {
  if (chrome.runtime.lastError) return;
  const on = response && response.enabled !== false;
  toggle.checked = on;
  updateStatus(on);
});

toggle.addEventListener('change', () => {
  const on = toggle.checked;
  chrome.runtime.sendMessage({ action: 'setState', enabled: on }, () => {
    updateStatus(on);
  });
});

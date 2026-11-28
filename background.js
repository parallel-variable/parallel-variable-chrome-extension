const MENU_ID = "pv-test-selected-text";
const PENDING_SELECTION_KEY = "pv_pending_selection";

function registerContextMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: "用平行变量数字居民测一下",
      contexts: ["selection"],
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  registerContextMenu();
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
});

chrome.runtime.onStartup.addListener(() => {
  registerContextMenu();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const selectedText = (info.selectionText || "").trim();

  if (tab && typeof tab.windowId === "number" && chrome.sidePanel && chrome.sidePanel.open) {
    chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  }

  if (selectedText) {
    const payload = { text: selectedText, updatedAt: Date.now() };
    chrome.storage.local.set({ [PENDING_SELECTION_KEY]: payload }, () => {
      chrome.runtime.sendMessage({ type: "PV_SELECTION_UPDATED", payload }).catch(() => {});
    });
  }
});

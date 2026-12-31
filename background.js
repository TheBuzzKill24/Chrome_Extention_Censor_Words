chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.set({ censorCharacter: '*' });
    chrome.storage.local.set({ censorType: 'none' });
});
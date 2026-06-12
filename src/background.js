/* global chrome */

// Listen for keyboard shortcuts defined in manifest.json
chrome.commands.onCommand.addListener(async (command) => {
  
  if (command === "start_typing") {
    // 1. Grab the latest items and the speed setting from Storage
    const result = await chrome.storage.local.get(['savedItems', 'savedSpeed']);
    
    if (!result.savedItems || result.savedItems.length === 0) {
      console.log("Copy2Type: Nothing to type!");
      return;
    }

    // Always type the most recent item (index 0)
    const textToType = result.savedItems[0];
    const delay = result.savedSpeed || 10;

    // 2. Find the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    // 3. Inject the robot
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: simulateBackgroundTyping,
      args: [textToType, delay]
    });
  }
});

// We have to copy our robot function here because background scripts 
// run in total isolation and cannot see the code inside App.jsx!
async function simulateBackgroundTyping(text, delay) {
  const el = document.activeElement;
  if (!el || (!['INPUT', 'TEXTAREA'].includes(el.tagName) && !el.isContentEditable)) {
    console.log("Copy2Type: Please click inside a text box first!");
    return;
  }
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (el.isContentEditable) {
      document.execCommand('insertText', false, char);
    } else {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const textBefore = el.value.substring(0, start);
      const textAfter = el.value.substring(end, el.value.length);
      
      const nativeSetter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
      if (nativeSetter) nativeSetter.call(el, textBefore + char + textAfter);
      else el.value = textBefore + char + textAfter;
      
      el.selectionStart = el.selectionEnd = start + char.length;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}
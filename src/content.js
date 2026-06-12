/* global chrome */

// Listen for any 'copy' action on the webpage (Ctrl+C or Right Click -> Copy)
document.addEventListener('copy', () => {
  // Grab the exact text the user currently has highlighted on the screen
  const selectedText = window.getSelection().toString();
  
  // If they copied a blank space or an image, ignore it
  if (!selectedText || selectedText.trim() === "") return;

  // Fetch our existing saved list from Chrome storage
  chrome.storage.local.get(['savedItems']).then((result) => {
    const currentItems = result.savedItems || [];
    
    // Check for duplicates! If the exact same text is already at the top of the list, do nothing
    if (currentItems.length > 0 && currentItems[0] === selectedText) return;

    // Add the new text to the top of the list
    const newItems = [selectedText, ...currentItems];
    
    // Save it permanently
    chrome.storage.local.set({ savedItems: newItems });

    // Show a tiny success message on the screen so the user knows it worked!
    showSuccessToast();
  });
});

// A helper function to create a beautiful, temporary "Saved" popup on the webpage
function showSuccessToast() {
  const toast = document.createElement('div');
  toast.textContent = "✅ Saved to Copy2Type";
  
  // CSS styling for the toast
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    background-color: #10b981;
    color: white;
    padding: 10px 16px;
    border-radius: 8px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    font-size: 14px;
    font-weight: 500;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    z-index: 2147483647; /* Maximum possible z-index to stay on top */
    transition: opacity 0.3s ease-in-out;
    pointer-events: none;
  `;
  
  document.body.appendChild(toast);
  
  // Fade it out and remove it after 2 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [clipboardItems, setClipboardItems] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editText, setEditText] = useState("");
  
  // NEW: States for our settings
  const [showSettings, setShowSettings] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(10); // Default to 10ms

  useEffect(() => {
    if (window.chrome && window.chrome.storage) {
      window.chrome.storage.local.get(['savedItems', 'savedSpeed']).then((result) => {
        if (result.savedItems) setClipboardItems(result.savedItems);
        // Load the saved speed if it exists, otherwise it stays at 10
        if (result.savedSpeed) setTypingSpeed(result.savedSpeed);
      });
    }
  }, []);

  const updateStorage = (newItems) => {
    setClipboardItems(newItems);
    if (window.chrome && window.chrome.storage) {
      window.chrome.storage.local.set({ savedItems: newItems });
    }
  };

  // NEW: Save speed whenever the slider moves
  const handleSpeedChange = (e) => {
    const newSpeed = parseInt(e.target.value, 10);
    setTypingSpeed(newSpeed);
    if (window.chrome && window.chrome.storage) {
      window.chrome.storage.local.set({ savedSpeed: newSpeed });
    }
  };

  const handleOffloadClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || text.trim() === "") {
        alert("Your clipboard is empty!");
        return;
      }
      if (clipboardItems.includes(text)) {
        if (!window.confirm("This text is already in your list. Do you want to add it anyway?")) return; 
      }
      updateStorage([text, ...clipboardItems]);
    } catch (error) {
      console.error("Failed to read clipboard:", error);
      alert("Make sure you granted clipboard permissions!");
    }
  };

  const handleDeleteSingle = (indexToRemove) => {
    if (window.confirm("Are you sure you want to delete this item?")) {
      updateStorage(clipboardItems.filter((_, index) => index !== indexToRemove));
    }
  };

  const handleClearAll = () => {
    if (clipboardItems.length === 0) return;
    const userInput = window.prompt("WARNING: This deletes everything! Type 'DELETE' to confirm:");
    if (userInput === "DELETE") updateStorage([]); 
    else if (userInput !== null) alert("Confirmation word did not match. Action canceled.");
  };

  const startEditing = (index, currentText) => {
    setEditingIndex(index);
    setEditText(currentText);
  };

  const cancelEditing = () => {
    setEditingIndex(null);
    setEditText("");
  };

  const saveEditing = (index) => {
    const newItems = [...clipboardItems];
    newItems[index] = editText;
    updateStorage(newItems);
    setEditingIndex(null);
    setEditText("");
  };

  // NEW: Pass the current typingSpeed into the robot
  const handleTypeIt = async (textToType) => {
    if (!window.chrome || !window.chrome.tabs) return;

    const [tab] = await window.chrome.tabs.query({ active: true, currentWindow: true });
    
    window.chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: simulateTyping,
      args: [textToType, typingSpeed] // Passing two arguments now!
    });
  };

  // NEW: Accept delay as a second parameter
  const simulateTyping = async (text, delay) => {
    const el = document.activeElement;
    if (!el || (!['INPUT', 'TEXTAREA'].includes(el.tagName) && !el.isContentEditable)) {
      alert("Copy2Type: Please click inside a text box on the page first!");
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
      // Uses the slider delay!
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  };

  return (
    <div className="app-container">
      <header>
        <div className="header-top">
          <h1>Copy2Type</h1>
          {/* Toggle Settings Button */}
          <button className="settings-toggle-btn" onClick={() => setShowSettings(!showSettings)}>
            {showSettings ? '🔙 Back' : '⚙️ Settings'}
          </button>
        </div>
        <p>Clipboard Manager</p>
      </header>

      
      
      <main>
        {/* Conditional Rendering: Show Settings OR Main List */}
        {showSettings ? (
          <div className="settings-panel">
            <h2>Configuration</h2>
            <div className="setting-item">
              <label>Typing Speed: <strong>{typingSpeed}ms</strong> per character</label>
              <input 
                type="range" 
                min="1" 
                max="100" 
                value={typingSpeed} 
                onChange={handleSpeedChange} 
                className="speed-slider"
              />
              <div className="slider-labels">
                <span>Fast Robot</span>
                <span>Slow Human</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="action-bar">
              <button className="primary-btn" onClick={handleOffloadClipboard}>+ Offload</button>
              <button className="danger-btn" onClick={handleClearAll}>Clear All</button>
            </div>

            <ul className="item-list">
              {clipboardItems.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', fontSize: '14px' }}>No items yet. Copy some text and click Offload!</p>
              ) : (
                 clipboardItems.map((item, index) => (
                  <li key={index} className="item">
                    {editingIndex === index ? (
                      <div className="edit-mode">
                        <textarea className="edit-textarea" value={editText} onChange={(e) => setEditText(e.target.value)} autoFocus />
                        <div className="item-actions">
                          <button className="type-btn" onClick={() => saveEditing(index)}>Save</button>
                          <button onClick={cancelEditing}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p>{item}</p>
                        <div className="item-actions">
                          <button onClick={() => startEditing(index, item)}>Edit</button>
                          <button className="type-btn" onClick={() => handleTypeIt(item)}>Type It</button>
                          <button className="delete-btn" onClick={() => handleDeleteSingle(index)}>Delete</button>
                        </div>
                      </>
                    )}
                  </li>
                ))
              )}
            </ul>
          </>
        )}
      </main>
    </div>
  )
}

export default App
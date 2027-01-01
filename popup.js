// popup.js - the small menu that opens from the toolbar icon
(async () => {
  const message = document.getElementById("message");
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  document.getElementById("side").addEventListener("click", async () => {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
      window.close();
    } catch {
      message.textContent = "The side panel could not open. Try the full tab.";
    }
  });

  document.getElementById("strip").addEventListener("click", async () => {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["animals.js", "forest.js", "strip.js"] });
      window.close();
    } catch {
      message.textContent = "Chrome does not allow animals on this page. Use \u201COpen beside my PDF\u201D.";
    }
  });

  document.getElementById("tab").addEventListener("click", () => chrome.tabs.create({ url: "forest.html" }));

  const settings = await chrome.storage.local.get({ time: "auto", energy: "calm" });
  const peek = new LittleForest(document.getElementById("peek"), { mode: "strip", settings });
  for (const input of document.querySelectorAll("input")) {
    input.checked = settings[input.name] === input.value;
    input.addEventListener("change", () => {
      chrome.storage.local.set({ [input.name]: input.value });
      peek.change({ [input.name]: input.value });
    });
  }
})();

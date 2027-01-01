// page.js - runs the forest in the side panel and in its own tab
(async () => {
  const canvas = document.getElementById("forest");
  const hint = document.getElementById("hint");
  const settings = await chrome.storage.local.get({ time: "auto", energy: "calm", hintSeen: false });
  const forest = new LittleForest(canvas, { settings });

  new ResizeObserver(() => forest.resize()).observe(canvas);

  const hideHint = () => {
    hint.classList.add("gone");
    chrome.storage.local.set({ hintSeen: true });
  };
  if (settings.hintSeen) hint.remove();
  else setTimeout(hideHint, 9000);

  canvas.addEventListener("click", (event) => {
    if (forest.click(event.offsetX, event.offsetY)) hideHint();
  });

  // the popup saves a choice, and the forest changes at once
  chrome.storage.onChanged.addListener((changes) => {
    const fresh = {};
    for (const key of ["time", "energy"]) if (changes[key]) fresh[key] = changes[key].newValue;
    if (Object.keys(fresh).length) forest.change(fresh);
  });
})();

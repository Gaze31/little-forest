// strip.js - puts a row of animals along the bottom of the page you are reading.
// Running it a second time takes the animals away again.
(async () => {
  const ID = "little-forest-strip";
  const old = document.getElementById(ID);
  if (old) {
    old.dispatchEvent(new Event("leave"));
    return;
  }

  const host = document.createElement("div");
  host.id = ID;
  // pointer-events: none lets you click and scroll the page through the animals
  host.style.cssText = "all:initial;position:fixed;left:0;right:0;bottom:0;height:150px;z-index:2147483647;pointer-events:none;";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
      button { position: absolute; right: 8px; bottom: 8px; width: 28px; height: 28px; border: 0; border-radius: 50%;
               background: #2f5d43; color: #fff; font: 700 16px/28px system-ui, sans-serif; padding: 0; cursor: pointer; pointer-events: auto; }
      button:focus-visible { outline: 3px solid #ffd76e; }
    </style>
    <canvas></canvas><button title="Send the animals home" aria-label="Send the animals home">&times;</button>`;
  (document.body || document.documentElement).append(host);

  const settings = await chrome.storage.local.get({ time: "auto", energy: "calm" });
  const forest = new LittleForest(root.querySelector("canvas"), { mode: "strip", settings });
  const resize = () => forest.resize();
  const change = (changes) => {
    for (const key of ["time", "energy"]) if (changes[key]) forest.change({ [key]: changes[key].newValue });
  };
  const leave = () => {
    forest.destroy();
    removeEventListener("resize", resize);
    chrome.storage?.onChanged.removeListener(change);
    host.remove();
  };
  addEventListener("resize", resize);
  chrome.storage.onChanged.addListener(change);
  host.addEventListener("leave", leave);
  root.querySelector("button").addEventListener("click", leave);
})();

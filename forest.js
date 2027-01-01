// forest.js - the living forest: the scene, and what every animal decides to do.
(() => {
  if (globalThis.LittleForest) return;
  const { draw, plant, use, dot, oval, line, mix, TAU } = globalThis.LittleForestArt;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // the same seed gives the same plants every time the scene is redrawn
  const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

  const SPEED = { fox: 46, rabbit: 62, deer: 30, bear: 24, squirrel: 74, hedgehog: 13, mouse: 30 };
  const HEIGHT = { fox: 74, rabbit: 66, deer: 118, bear: 96, squirrel: 52, hedgehog: 30 };
  const TINTS = {
    day: null,
    sunset: "#ffdcc0",
    night: "#93a2e0",
  };
  const SKY = {
    day: ["#a9dcf0", "#e6f5e6"],
    sunset: ["#ffb9a0", "#fff0c4"],
    night: ["#4a61b8", "#94a8e6"],
  };

  class LittleForest {
    // mode "scene" fills a whole panel; mode "strip" is a see-through row of animals
    constructor(canvas, { mode = "scene", settings = {} } = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.strip = mode === "strip";
      this.settings = { time: "auto", energy: "calm", ...settings };
      this.t = rand(0, 50);
      this.berries = [];
      this.hearts = [];
      this.signs = [];
      this.leaves = [];
      this.resize();
      this.fillWithLife();
      this.loop = this.loop.bind(this);
      this.onVisible = () => this.start();
      document.addEventListener("visibilitychange", this.onVisible);
      this.start();
    }

    // ---------- running ----------
    start() {
      if (this.running || document.hidden || this.dead) return;
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame(this.loop);
    }
    destroy() {
      this.dead = true;
      document.removeEventListener("visibilitychange", this.onVisible);
    }
    loop(now) {
      if (document.hidden || this.dead) return (this.running = false);
      requestAnimationFrame(this.loop);
      if (now - this.last < 30) return; // about 30 pictures a second, easy on the battery
      const dt = Math.min(0.05, (now - this.last) / 1000) * (this.settings.energy === "playful" ? 1.45 : 1);
      this.last = now;
      this.update(dt);
      this.paint();
    }
    change(settings) {
      Object.assign(this.settings, settings);
      this.background = null;
    }
    get time() {
      if (this.settings.time !== "auto") return this.settings.time;
      const h = new Date().getHours();
      return h >= 19 || h < 6 ? "night" : h >= 17 ? "sunset" : "day";
    }

    // ---------- the map of the forest ----------
    resize() {
      const box = this.canvas.getBoundingClientRect();
      const W = Math.max(200, box.width), H = Math.max(110, box.height);
      const old = this.W ? { W: this.W, H: this.H } : null;
      this.W = W;
      this.H = H;
      this.dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      this.canvas.width = Math.round(W * this.dpr);
      this.canvas.height = Math.round(H * this.dpr);
      this.background = null;
      if (this.strip) {
        this.U = 0.62;
        this.horizon = H - 30;
        this.top = H - 20;
        this.bottom = H - 7;
        this.pond = { x: W * 0.8, y: H - 13, rx: clamp(W * 0.09, 60, 130), ry: 9 };
        this.home = { x: clamp(W * 0.1, 70, 180), y: H - 22, s: 0.44 };
        this.hole = { x: W * 0.42, y: H - 20 };
      } else {
        this.U = clamp(Math.sqrt(W * H) / 590, 0.62, 1.7);
        this.horizon = H * 0.42;
        const ground = H - this.horizon;
        this.top = this.horizon + ground * 0.2;
        this.bottom = H - ground * 0.05;
        this.pond = { x: W * 0.7, y: this.horizon + ground * 0.6, rx: Math.min(W * 0.27, ground * 0.6), ry: ground * 0.1 };
        this.home = { x: W * 0.2, y: this.horizon + ground * 0.14, s: this.U * 0.82 };
        this.hole = { x: W * 0.86, y: this.horizon + ground * 0.27 };
      }
      if (old && this.animals) {
        const fx = W / old.W, fy = H / old.H;
        for (const a of [...this.animals, ...this.butterflies, ...this.fireflies, ...this.birds]) {
          a.x *= fx;
          a.y *= fy;
          if (a.goal) a.goal = null;
          if (a.speed) this.idle(a);
        }
        this.berries = [];
        this.placeFixed();
      }
    }
    size(y) {
      if (this.strip) return this.U;
      return mix(0.56, 1.02, clamp((y - this.horizon) / (this.H - this.horizon), 0, 1)) * this.U;
    }
    inPond(x, y, room = 1.18) {
      const p = this.pond;
      return ((x - p.x) / (p.rx * room)) ** 2 + ((y - p.y) / (p.ry * room + 5)) ** 2 < 1;
    }
    spot() {
      for (let i = 0; i < 40; i++) {
        const x = rand(this.W * 0.06, this.W * 0.94), y = rand(this.top, this.bottom);
        if (!this.inPond(x, y, 1.3)) return { x, y };
      }
      return { x: this.W * 0.2, y: this.bottom };
    }

    // ---------- who lives here ----------
    fillWithLife() {
      const make = (kind, extra) => ({
        kind, ...this.spot(), dir: pick([-1, 1]), speed: SPEED[kind], state: "idle", wait: rand(0, 3),
        step: 0, age: 0, seed: rand(0, 9), nextBlink: rand(1, 5), air: 0, ...extra,
      });
      this.animals = [
        make("fox"),
        make("deer"),
        make("bear"),
        make("squirrel"),
        make("hedgehog", { hasApple: true }),
        make("rabbit"),
        make("rabbit", { tint: "#d8b48e", tint2: "#c49b72", small: 0.82 }),
      ];
      const wide = this.W > 760;
      if (wide) this.animals.push(make("rabbit", { tint: "#fdfaf5", tint2: "#e8dfd3" }), make("deer", { small: 0.72 }), make("squirrel"));
      this.mouse = null;
      this.huntIn = rand(6, 12);
      this.ducks = [0, 1, 2, 3].map((i) => ({ baby: i > 0, seed: i * 1.7, i }));
      this.owl = { seed: 1, nextBlink: 2 };
      this.butterflies = ["#f6a5c0", "#ffd166", "#b9a5f0", "#8fd3e8"].map((color) => ({ color, seed: rand(0, 9), x: rand(0, this.W), y: rand(this.horizon, this.bottom) }));
      this.fireflies = Array.from({ length: wide ? 26 : 16 }, () => ({ seed: rand(0, 99), x: rand(0, this.W), y: rand(this.strip ? this.H * 0.3 : this.horizon * 0.8, this.bottom) }));
      this.birds = [0, 1, 2].map((i) => ({ seed: i * 2, x: -60 - i * 34, y: 0, i }));
      this.birdsIn = rand(3, 9);
      this.placeFixed();
    }
    placeFixed() {
      const s = this.home.s;
      this.owl.x = this.home.x + 46 * s;
      this.owl.y = this.home.y - 131 * s;
      this.owl.s = s * 0.92;
      this.hollow = { x: this.home.x, y: this.home.y - 96 * s };
    }

    // ---------- choosing what to do ----------
    idle(a, min = 1, max = 4) {
      Object.assign(a, { state: "idle", wait: rand(min, max), goal: null, next: null, meal: null, crouch: false, eating: false, fishing: false, moving: false, climbing: 0, air: 0, curled: false, lying: false, sleeping: false });
    }
    go(a, x, y, next, fast = 1) {
      Object.assign(a, { state: "walk", goal: { x, y }, next, fast, eating: false, lying: false, sleeping: false, curled: false });
    }
    decide(a) {
      const night = this.time === "night";
      const r = Math.random();
      if (night && r < 0.5 && ["rabbit", "deer", "bear"].includes(a.kind)) {
        this.idle(a, 12, 24);
        a.lying = a.sleeping = true;
        return;
      }
      if (a.kind === "squirrel") return r < 0.7 ? this.gather(a) : this.wander(a);
      if (a.kind === "bear" && r < 0.6) {
        const p = this.pond;
        return this.go(a, p.x - p.rx - 30 * this.size(p.y), clamp(p.y, this.top, this.bottom), () => this.fish(a));
      }
      if (a.kind === "deer" && r < 0.45) return this.idle(a, 5, 9), (a.state = "graze");
      if (a.kind === "rabbit" && r < 0.45) return this.idle(a, 3, 6), (a.eating = true);
      if (a.kind === "fox" && !night && r < 0.3) return this.idle(a, 7, 13), (a.lying = a.sleeping = true);
      this.wander(a);
    }
    wander(a) {
      const s = this.spot();
      this.go(a, s.x, s.y, () => this.idle(a));
    }

    // squirrel: find an acorn, carry it home, climb up and hide it
    gather(a) {
      const s = this.spot();
      a.acorn = s;
      this.go(a, s.x, s.y, () => {
        a.acorn = null;
        a.hasAcorn = true;
        this.go(a, this.home.x, this.home.y + 2, () => {
          Object.assign(a, { state: "climb", climbing: 0.001, up: true, moving: true });
        }, 1.15);
      });
    }
    // bear: lean over the water, wait, and catch a fish
    fish(a) {
      this.idle(a, 4, 8);
      Object.assign(a, { state: "fishing", fishing: true, dir: 1 });
    }
    // fox: creep up on a mouse, jump, and (nearly) always miss
    hunt(fox) {
      // pick a place that the fox and the mouse can both reach without swimming
      let s = null;
      for (let i = 0; i < 30 && !s; i++) {
        const place = this.spot();
        if (Math.hypot(place.x - fox.x, place.y - fox.y) > 100 * this.size(fox.y) && this.dryPath(fox, place) && this.dryPath(this.hole, place)) s = place;
      }
      if (!s) return (this.huntIn = 4);
      this.mouse = { kind: "mouse", x: this.hole.x, y: this.hole.y + 4, speed: SPEED.mouse, goal: s, state: "out", dir: -1, step: 0 };
      fox.hunting = true;
      this.idle(fox, 1.5, 2.5);
      fox.state = "listen";
    }

    dryPath(a, b) {
      for (let k = 0; k <= 1; k += 0.05) if (this.inPond(mix(a.x, b.x, k), mix(a.y, b.y, k), 1.22)) return false;
      return true;
    }

    // ---------- time passes ----------
    update(dt) {
      this.t += dt;
      const night = this.time === "night";
      const fox = this.animals[0];

      for (const a of [...this.animals, this.owl]) {
        a.age = (a.age || 0) + dt;
        a.nextBlink -= dt;
        a.blink = a.nextBlink < 0;
        if (a.nextBlink < -0.13) a.nextBlink = rand(2, 6);
      }
      this.owl.sleeping = !night;
      for (const a of this.animals) this.live(a, dt);

      // the hunt
      this.huntIn -= dt;
      if (this.huntIn < 0 && !this.mouse && !fox.hunting && !fox.meal && !fox.sleeping && ["idle", "walk"].includes(fox.state)) this.hunt(fox);
      for (const b of this.berries) if (!this.animals.some((a) => a.meal === b)) this.invite(b);
      if (this.mouse) this.runMouse(this.mouse, fox, dt);

      // ducks go around the pond in a row
      const p = this.pond;
      for (const d of this.ducks) {
        const k = this.t * 0.16 - d.i * (this.strip ? 0.42 : 0.5);
        const x = p.x + Math.cos(k) * p.rx * 0.62;
        d.dir = x >= (d.x ?? x) ? 1 : -1;
        d.x = x;
        d.y = p.y + Math.sin(k) * p.ry * 0.5;
      }

      for (const b of this.butterflies) {
        b.x += Math.cos(this.t * 0.5 + b.seed * 3) * 22 * dt + Math.sin(this.t * 2 + b.seed) * 12 * dt;
        b.y += Math.sin(this.t * 0.8 + b.seed * 5) * 20 * dt;
        b.x = clamp(b.x, 10, this.W - 10);
        b.y = clamp(b.y, this.strip ? this.H * 0.35 : this.horizon * 1.02, this.bottom - 12);
      }

      if (!night && (this.birdsIn -= dt) < 0) {
        const base = this.strip ? 26 : this.horizon * 0.3;
        for (const b of this.birds) {
          b.x += 62 * this.U * dt;
          b.y = base + b.i * 15 + Math.sin(this.t * 1.5 + b.i) * 7;
        }
        if (this.birds[2].x > this.W + 60) {
          this.birdsIn = rand(12, 26);
          this.birds.forEach((b) => (b.x = -60 - b.i * 34));
        }
      }

      if (Math.random() < dt * 0.35 && this.leaves.length < 7)
        this.leaves.push({ x: this.home.x + rand(-70, 90) * this.home.s, y: this.home.y - rand(150, 200) * this.home.s, seed: rand(0, 9), end: rand(this.home.y, this.bottom), color: pick(["#e8b04f", "#7dbb62", "#e28a55"]) });
      for (const l of this.leaves) {
        l.y += 24 * dt;
        l.x += Math.sin(this.t * 2 + l.seed) * 20 * dt + 5 * dt;
      }
      this.leaves = this.leaves.filter((l) => l.y < l.end);
      for (const h of this.hearts) h.age += dt;
      this.hearts = this.hearts.filter((h) => h.age < 1.6);
      for (const s of this.signs) s.age += dt;
      this.signs = this.signs.filter((s) => s.age < 1.7);
    }

    live(a, dt) {
      if (a.state === "walk") return this.walk(a, dt);
      if (a.state === "climb") return this.climb(a, dt);
      if (a.state === "pounce") return this.pounce(a, dt);

      a.graze = clamp((a.graze || 0) + (a.state === "graze" ? dt : -dt) * 1.4, 0, 1);
      if (a.joy > 0) {
        a.joy -= dt;
        a.air = Math.abs(Math.sin(a.joy * 7)) * 13;
        if (a.joy <= 0) a.air = 0;
      }
      a.wait -= dt;
      if (a.wait > 0) return;

      if (a.state === "fishing") {
        a.fishing = false;
        this.splash = 1;
        if (Math.random() < 0.75) {
          a.hasFish = true;
          this.idle(a, 3, 4);
          a.state = "dinner";
        } else {
          this.sign(a, "?");
          this.idle(a);
        }
      } else if (a.state === "dinner") {
        a.hasFish = false;
        this.love(a);
        this.idle(a, 2, 4);
      } else if (a.state === "listen") {
        a.state = "stalk";
        a.crouch = true;
      } else if (a.state === "stalk") {
        if (this.mouse) this.stalk(a, dt);
        else this.idle(a), (a.hunting = false);
      } else if (a.state === "wiggle") {
        const m = this.mouse || a;
        Object.assign(a, { state: "pounce", from: { x: a.x, y: a.y }, to: { x: m.x, y: m.y }, fly: 0, crouch: false });
        if (this.mouse) Object.assign(this.mouse, { state: "flee", goal: { ...this.hole } });
      } else this.decide(a);
    }

    walk(a, dt) {
      const size = this.size(a.y);
      const dx = a.goal.x - a.x, dy = a.goal.y - a.y, far = Math.hypot(dx, dy);
      const hop = a.kind === "rabbit" || a.kind === "squirrel";
      a.moving = true;
      a.graze = Math.max(0, (a.graze || 0) - dt * 2);
      a.step += dt * (hop ? 9 : 8.5) * (a.fast || 1) * (a.kind === "bear" ? 0.75 : 1);
      a.air = hop ? Math.abs(Math.sin(a.step * 0.8)) * (a.kind === "rabbit" ? 13 : 7) : 0;
      if (Math.abs(dx) > 3) a.dir = Math.sign(dx);
      const move = a.speed * size * (a.fast || 1) * dt;
      if (far <= move + 1.5) {
        a.moving = false;
        a.air = 0;
        const next = a.next;
        a.goal = a.next = null;
        a.state = "idle";
        a.wait = 1;
        return next && next();
      }
      a.x += (dx / far) * move;
      a.y += (dy / far) * move;
      // walk around the pond, not through it
      if (this.inPond(a.x, a.y)) {
        const p = this.pond, k = Math.atan2((a.y - p.y) / (p.ry * 1.18 + 5), (a.x - p.x) / (p.rx * 1.18));
        const aim = Math.atan2((a.goal.y - p.y) / p.ry, (a.goal.x - p.x) / p.rx);
        const turn = Math.sin(aim - k) >= 0 ? 1 : -1;
        const k2 = k + turn * (move / p.rx) * 1.6;
        a.x = p.x + Math.cos(k2) * p.rx * 1.185;
        a.y = clamp(p.y + Math.sin(k2) * (p.ry * 1.185 + 5), this.top - 4, this.bottom + 4);
        if ((a.stuck = (a.stuck || 0) + dt) > 9) this.idle(a);
      } else a.stuck = 0;

      // the shy hedgehog rolls up when the fox comes close
      if (a.kind === "hedgehog") {
        const f = this.animals[0];
        if (f.moving && Math.hypot(f.x - a.x, (f.y - a.y) * 2) < 70 * size) {
          this.idle(a, 3, 5);
          a.curled = true;
        }
      }
    }

    climb(a, dt) {
      const high = this.home.y - this.hollow.y;
      a.step += dt * 12;
      a.x = this.home.x;
      a.climbing += (a.up ? 1 : -1) * dt * 55 * this.home.s * 1.6;
      if (a.up && a.climbing >= high) {
        a.hasAcorn = false;
        a.up = false;
        this.hearts.push({ x: this.hollow.x, y: this.hollow.y - 12, age: 0 });
      }
      if (!a.up && a.climbing <= 0) {
        a.climbing = 0;
        a.y = this.top;
        this.idle(a);
      }
    }

    stalk(a, dt) {
      const m = this.mouse, size = this.size(a.y);
      const dx = m.x - a.x, dy = m.y - a.y, far = Math.hypot(dx, dy);
      a.dir = Math.sign(dx) || 1;
      if (far < 88 * size) {
        a.moving = false;
        a.state = "wiggle";
        a.wait = 1.1;
        return;
      }
      a.moving = true;
      a.step += dt * 5;
      const nx = a.x + (dx / far) * 27 * size * dt, ny = a.y + (dy / far) * 27 * size * dt;
      if (this.inPond(nx, ny)) {
        a.moving = false; // water in the way, so the mouse is safe today
        Object.assign(m, { state: "flee", goal: { ...this.hole } });
        this.sign(a, "...");
        this.idle(a);
        a.hunting = false;
        this.huntIn = rand(8, 16);
        return;
      }
      a.x = nx;
      a.y = ny;
    }
    pounce(a, dt) {
      a.fly = Math.min(1, a.fly + dt / 0.62);
      a.moving = false;
      a.x = mix(a.from.x, a.to.x, a.fly);
      a.y = mix(a.from.y, a.to.y, a.fly);
      a.air = Math.sin(a.fly * Math.PI) * 46;
      a.tilt = mix(-0.5, 0.55, a.fly);
      if (a.fly < 1) return;
      a.tilt = 0;
      a.hunting = false;
      this.sign(a, "?");
      this.idle(a, 2.5, 4);
      this.huntIn = rand(14, 28);
    }
    runMouse(m, fox, dt) {
      const size = this.size(m.y), fleeing = m.state === "flee";
      const goal = m.goal;
      const dx = goal.x - m.x, dy = goal.y - m.y, far = Math.hypot(dx, dy);
      const move = m.speed * size * (fleeing ? 6.5 : 1) * dt;
      if (Math.abs(dx) > 2) m.dir = Math.sign(dx);
      if (far <= move + 1) {
        if (fleeing) {
          this.mouse = null;
          this.hearts.push({ x: this.hole.x, y: this.hole.y - 16, age: 0 });
          if (fox.state === "stalk" || fox.state === "listen") this.idle(fox), (fox.hunting = false);
        }
        return;
      }
      m.x += (dx / far) * move;
      m.y += (dy / far) * move;
      if (!fleeing && this.inPond(m.x, m.y, 1.1)) m.goal = { x: m.x - (dx / far) * 12, y: m.y - (dy / far) * 12 };
    }

    // ---------- you and the animals ----------
    love(a) {
      const size = this.size(a.y) * (a.small || 1);
      for (let i = 0; i < 3; i++) this.hearts.push({ x: a.x + rand(-14, 14), y: a.y - HEIGHT[a.kind] * size - 4, age: -i * 0.18 });
    }
    sign(a, text) {
      this.signs.push({ x: a.x, y: a.y - HEIGHT[a.kind] * this.size(a.y) - 12, text, age: 0 });
    }
    click(x, y) {
      // on an animal: say hello. on the grass: leave berries for the nearest one
      const hit = [...this.animals].sort((a, b) => b.y - a.y).find((a) => {
        const s = this.size(a.y) * (a.small || 1);
        return !a.climbing && Math.abs(x - a.x) < 36 * s && y < a.y + 6 && y > a.y - HEIGHT[a.kind] * s;
      });
      if (hit) {
        if (["idle", "graze", "walk"].includes(hit.state) && !hit.hunting) {
          this.idle(hit, 1.4, 1.8);
          hit.joy = 0.9;
        }
        this.love(hit);
        return "hello";
      }
      if (y < this.top || this.inPond(x, y)) return null;
      if (this.berries.length > 5) this.berries.shift();
      const berry = { x, y: Math.min(y, this.bottom) };
      this.berries.push(berry);
      this.invite(berry);
      return "berry";
    }
    // call the nearest free animal to the berries
    invite(berry) {
      const far = (a) => Math.hypot(a.x - berry.x, a.y - berry.y);
      const guest = this.animals
        .filter((a) => !a.hunting && !a.climbing && !a.hasAcorn && !a.hasFish && !a.meal && !a.curled)
        .sort((a, b) => far(a) - far(b))[0];
      if (!guest) return;
      this.idle(guest);
      guest.acorn = null;
      const side = guest.x < berry.x ? -1 : 1;
      let x = clamp(berry.x + side * 26 * this.size(berry.y), 10, this.W - 10);
      if (this.inPond(x, berry.y)) x = berry.x - side * 26 * this.size(berry.y);
      this.go(guest, x, berry.y, () => {
        guest.dir = Math.sign(berry.x - guest.x) || 1;
        this.berries = this.berries.filter((b) => b !== berry);
        this.love(guest);
        this.idle(guest, 2, 3);
        guest.joy = 0.9;
      }, 1.7);
      guest.meal = berry;
    }

    // ---------- painting ----------
    paintBackground() {
      const { W, H, dpr } = this;
      const bg = document.createElement("canvas");
      bg.width = this.canvas.width;
      bg.height = this.canvas.height;
      const c = bg.getContext("2d");
      c.scale(dpr, dpr);
      use(c);
      const r = seeded(77);
      const greens = [["#3c8553", "#4f9f62", "#77bf78"], ["#4b9157", "#62aa66", "#8fcd83"], ["#37805b", "#4a9a6b", "#74bd8a"]];

      if (this.strip) {
        for (let x = W * 0.2; x < W; x += 90 + r() * 120) {
          if (Math.abs(x - this.pond.x) < this.pond.rx + 30) continue;
          if (r() < 0.5) plant.pine(x, H - 20, 0.5 + r() * 0.3, ["#4a8a63", "#5f9f74"]);
          else if (r() < 0.6) plant.roundTree(x, H - 20, 0.42 + r() * 0.24, greens[Math.floor(r() * 3)]);
          else plant.bush(x, H - 18, 0.8, greens[0], true);
        }
        c.fillStyle = "#7cc06a";
        c.beginPath();
        c.moveTo(0, H);
        for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, H - 23 + Math.sin(x * 0.02) * 3);
        c.lineTo(W, H);
        c.fill();
        c.fillStyle = "#69b15b";
        c.fillRect(0, H - 6, W, 6);
      } else {
        const hz = this.horizon, U = this.U;
        const sky = c.createLinearGradient(0, 0, 0, hz);
        SKY[this.time].forEach((color, i) => sky.addColorStop(i, color));
        c.fillStyle = sky;
        c.fillRect(0, 0, W, hz + 20);
        if (this.time !== "night") {
          dot(W * 0.8, hz * 0.24, 46 * U, "rgba(255,244,190,.35)");
          dot(W * 0.8, hz * 0.24, 27 * U, "#ffe69a");
        }
        const hill = (base, tall, wave, color, shift) => {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(0, hz + 30);
          for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, hz - base - Math.sin(x / (wave * U) + shift) * tall - Math.sin(x / (wave * 0.43 * U) + shift * 2) * tall * 0.3);
          c.lineTo(W + 8, hz + 30);
          c.fill();
        };
        hill(hz * 0.27, hz * 0.09, 74, "#bfe0cf", 1.2);
        hill(hz * 0.15, hz * 0.07, 55, "#9fd0ae", 3.4);
        for (let x = -10; x < W + 20; x += 15 * U + r() * 15 * U) plant.pine(x, hz + 6, (0.3 + r() * 0.24) * U, ["#6fae8a", "#82bf9a"]);
        const ground = c.createLinearGradient(0, hz, 0, H);
        ground.addColorStop(0, "#a5d77f");
        ground.addColorStop(0.45, "#86c76c");
        ground.addColorStop(1, "#5fa957");
        c.fillStyle = ground;
        c.beginPath();
        c.moveTo(0, H);
        for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, hz + Math.sin(x / (90 * U)) * 4 * U);
        c.lineTo(W + 8, H);
        c.fill();
        for (let i = 0; i < 9; i++) oval(r() * W, mix(this.top, H, r()), (60 + r() * 80) * U, (9 + r() * 10) * U, "rgba(190,232,140,.28)");
        // middle trees along the back of the meadow
        for (let x = W * 0.4; x < W + 30; x += (62 + r() * 34) * U) {
          const y = hz + (10 + r() * 16) * U;
          r() < 0.42 ? plant.pine(x, y, (0.72 + r() * 0.28) * U, ["#3f8a66", "#549f79"]) : plant.roundTree(x, y, (0.6 + r() * 0.24) * U, greens[Math.floor(r() * 3)]);
        }
        plant.pine(W * 0.01, hz + 12 * U, 0.9 * U, ["#3f8a66", "#549f79"]);
      }

      // the pond
      const p = this.pond;
      oval(p.x, p.y + 2, p.rx * 1.07, p.ry * 1.13 + 2, "#d9c48f");
      oval(p.x, p.y, p.rx, p.ry, "#77c5dd");
      oval(p.x, p.y + p.ry * 0.16, p.rx * 0.9, p.ry * 0.76, "#8fd4e6");

      oval(this.home.x, this.home.y + 2, 46 * this.home.s, 7 * this.home.s, "rgba(50,90,50,.25)");
      plant.homeTree(this.home.x, this.home.y, this.home.s);
      plant.burrow(this.hole.x, this.hole.y, this.size(this.hole.y));

      // things growing on the ground
      const many = this.strip ? Math.round(W / 50) : Math.round((W * (H - this.horizon)) / (3900 * this.U));
      this.tufts = [];
      const colors = ["#fff8ef", "#f7a8c4", "#ffd76e", "#c3aef2", "#ff9d8a"];
      for (let i = 0; i < many; i++) {
        const x = r() * W, y = mix(this.top - (this.strip ? 0 : 12), H - 2, r());
        if (this.inPond(x, y, 1.15)) continue;
        const s = this.size(y) * 0.95, kind = r();
        if (!this.strip && kind > 0.9) this.tufts.push({ x, y, s: s * (0.9 + r() * 0.5), kind: "bush", color: greens[Math.floor(r() * 3)], k: r() });
        else if (kind < 0.07) plant.rock(x, y, s);
        else if (kind < 0.15) plant.mushroom(x, y, s);
        else this.tufts.push({ x, y, s, kind: kind < 0.52 ? "flower" : "grass", color: colors[Math.floor(r() * 5)], k: r() * 9 });
      }
      if (!this.strip) {
        // leafy corners in front, so it feels like peeking into the forest
        for (const [fx, fy, k] of [[0, 1.01, 2.1], [0.13, 1.03, 1.5], [1, 1.01, 2.2], [0.87, 1.03, 1.6], [0, 0.7, 1.5], [1.01, 0.53, 1.3]])
          this.tufts.push({ x: fx * W, y: fy * H, s: k * this.U, kind: "bush", color: greens[Math.round(k * 10) % 3], k: fx + 0.1 });
      }
      this.reeds = [-0.98, -0.88, 0.9, 0.99].map((k, i) => ({ x: p.x + p.rx * k * 1.02, y: p.y + (i % 2 ? 0.45 : -0.2) * p.ry, k: i }));
      this.background = bg;
      this.paintedFor = this.time;
      use(this.ctx);
    }

    stand(a, art, s) {
      // put the pencil where the animal stands, facing the right way
      const c = this.ctx;
      if (!a.climbing) oval(a.x, a.y + 1, 25 * s * (a.kind === "bear" ? 1.5 : a.kind === "mouse" ? 0.45 : 1), 5 * s, `rgba(40,80,45,${a.air > 5 ? 0.14 : 0.24})`);
      c.save();
      c.translate(a.x, a.y - (a.air || 0) * s - (a.climbing || 0));
      if (a.climbing) c.rotate(a.up ? -Math.PI / 2 : Math.PI / 2);
      c.scale((a.climbing ? 1 : a.dir) * s, s);
      if (a.tilt) c.rotate(a.tilt);
      if (a.state === "wiggle") c.translate(Math.sin(this.t * 26) * 2, 0);
      if (a.sleeping) c.scale(1, 1 + Math.sin(this.t * 1.8 + a.seed) * 0.018);
      art(a, this.t);
      c.restore();
    }

    paint() {
      const c = this.ctx, { W, H, t, dpr } = this;
      if (!this.background || this.paintedFor !== this.time) this.paintBackground();
      use(c);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.canvas.width, this.canvas.height);
      c.drawImage(this.background, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);

      // clouds
      if (!this.strip) {
        for (let i = 0; i < 3; i++) {
          const x = ((t * (3 + i) + i * W * 0.42) % (W + 160)) - 80, y = this.horizon * (0.13 + i * 0.13), s = this.U * (0.9 - i * 0.16);
          const white = "rgba(255,255,255,.78)";
          c.fillStyle = white;
          c.beginPath();
          [[-20, 0, 13], [0, -7, 18], [20, 0, 14]].forEach(([a, b, r]) => (c.moveTo(x + (a + r) * s, y + b * s), c.arc(x + a * s, y + b * s, r * s, 0, TAU)));
          c.fill();
        }
      }

      // water
      const p = this.pond;
      c.strokeStyle = "rgba(255,255,255,.6)";
      c.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.25 + i / 4) % 1;
        c.globalAlpha = Math.sin(k * Math.PI) * 0.7;
        c.beginPath();
        c.ellipse(p.x + Math.sin(i * 4) * p.rx * 0.5, p.y + Math.cos(i * 3) * p.ry * 0.4, 8 + k * 20 * this.U, 2 + k * 4 * this.U, 0, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;

      // everything on the ground, far things first
      const size = (y) => this.size(y);
      const wind = (x) => Math.sin(t * 1.4 + x * 0.02);
      const list = [];
      for (const f of this.tufts) list.push([f.y, () => (f.kind === "bush" ? plant.bush(f.x, f.y, f.s, f.color, f.k > 0.45) : f.kind === "flower" ? plant.flower(f.x, f.y, f.s, f.color, wind(f.x)) : plant.grass(f.x, f.y, f.s, "#4f9f4f", wind(f.x)))]);
      for (const d of this.ducks) list.push([d.y, () => {
        const s = size(d.y) * 0.72;
        oval(d.x, d.y + 1, 20 * s * (d.baby ? 0.5 : 1), 4 * s, "rgba(255,255,255,.45)");
        c.save();
        c.translate(d.x, d.y);
        c.scale(d.dir * s, s);
        draw.duck(d, t);
        c.restore();
      }]);
      for (const k of this.reeds) list.push([k.y, () => plant.reed(k.x, k.y, size(k.y) * 0.8, wind(k.x + k.k * 40))]);
      for (const b of this.berries) list.push([b.y, () => draw.berry(b.x, b.y, size(b.y))]);
      for (const a of this.animals) {
        if (a.acorn) list.push([a.acorn.y, () => {
          c.save();
          c.translate(a.acorn.x, a.acorn.y - 5);
          c.scale(size(a.acorn.y), size(a.acorn.y));
          draw.acorn(0, 0);
          c.restore();
        }]);
        list.push([a.y, () => this.stand(a, draw[a.kind], a.climbing ? this.home.s * 1.1 : size(a.y) * 0.92 * (a.small || 1))]);
      }
      if (this.mouse) list.push([this.mouse.y, () => this.stand(this.mouse, draw.mouse, size(this.mouse.y) * 1.05)]);
      list.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());

      // up in the air
      c.save();
      c.translate(this.owl.x, this.owl.y);
      c.scale(this.owl.s, this.owl.s);
      draw.owl(this.owl, t);
      c.restore();
      const night = this.time === "night";
      if (!night) {
        for (const b of this.birds) {
          c.save();
          c.translate(b.x, b.y);
          c.scale(this.U * 0.85, this.U * 0.85);
          draw.bird(b, t);
          c.restore();
        }
        for (const b of this.butterflies) {
          c.save();
          c.translate(b.x, b.y);
          c.rotate(Math.sin(t + b.seed) * 0.4);
          c.scale(this.U * 0.9, this.U * 0.9);
          draw.butterfly(b, t);
          c.restore();
        }
      }
      for (const l of this.leaves) oval(l.x, l.y, 4.5 * this.U, 2.4 * this.U, l.color, Math.sin(t * 2 + l.seed) * 1.2);

      // the colour of the light
      const tint = TINTS[this.time];
      if (tint) {
        if (!this.strip) {
          c.globalCompositeOperation = "multiply";
          c.fillStyle = tint;
          c.fillRect(0, 0, W, H);
        } else if (night) {
          c.globalCompositeOperation = "source-atop";
          c.fillStyle = "rgba(40,52,120,.3)";
          c.fillRect(0, 0, W, H);
        }
        c.globalCompositeOperation = "source-over";
      }
      if (night) this.paintNight();

      // little signs of how they feel
      for (const h of this.hearts) if (h.age > 0) plant.heart(h.x + Math.sin(h.age * 5) * 4, h.y - h.age * 24, this.U * 1.05, clamp(1.6 - h.age, 0, 1));
      c.textAlign = "center";
      for (const s of this.signs) this.bubble(s.x, s.y - Math.min(8, s.age * 30), s.text, clamp((1.7 - s.age) * 3, 0, 1));
      for (const a of this.animals) if (a.sleeping) this.zzz(a.x + a.dir * 30 * size(a.y), a.y - HEIGHT[a.kind] * 0.7 * size(a.y), a.seed);
      if (this.owl.sleeping) this.zzz(this.owl.x + 14 * this.U, this.owl.y - 34 * this.owl.s, 3);
    }
    paintNight() {
      const c = this.ctx, { W, t, U } = this;
      if (!this.strip) {
        const r = seeded(31), hz = this.horizon;
        for (let i = 0; i < 42; i++) {
          const x = r() * W, y = r() * hz * 0.6;
          c.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 0.9 + i * 1.9));
          if (x > W * 0.42 || y < hz * 0.12) dot(x, y, (0.7 + r() * 1.1) * U, "#fffbe6");
        }
        c.globalAlpha = 1;
        dot(W * 0.8, hz * 0.22, 42 * U, "rgba(255,250,220,.14)");
        dot(W * 0.8, hz * 0.22, 24 * U, "#fff6d6");
        dot(W * 0.8 - 7 * U, hz * 0.22 - 5 * U, 4.5 * U, "#f0e3b8");
        dot(W * 0.8 + 8 * U, hz * 0.22 + 6 * U, 3.2 * U, "#f0e3b8");
      }
      for (const f of this.fireflies) {
        const x = f.x + Math.sin(t * 0.4 + f.seed) * 34, y = f.y + Math.cos(t * 0.55 + f.seed * 2) * 16;
        c.globalAlpha = clamp(Math.sin(t * 1.5 + f.seed * 3) * 0.7 + 0.35, 0, 1);
        dot(x, y, 7 * U, "rgba(255,236,120,.22)");
        dot(x, y, 2.1 * U, "#fff3a0");
      }
      c.globalAlpha = 1;
    }
    bubble(x, y, text, alpha) {
      const c = this.ctx, s = this.U;
      c.globalAlpha = alpha;
      oval(x, y - 8 * s, 15 * s, 12 * s, "#fffdf6");
      dot(x - 5 * s, y + 5 * s, 3 * s, "#fffdf6");
      c.fillStyle = "#6a4a3a";
      c.font = `700 ${15 * s}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
      c.fillText(text, x, y - 2.8 * s);
      c.globalAlpha = 1;
    }
    zzz(x, y, seed) {
      const c = this.ctx;
      for (let i = 0; i < 2; i++) {
        const k = (this.t * 0.4 + seed + i * 0.5) % 1;
        c.globalAlpha = Math.sin(k * Math.PI) * 0.9;
        c.fillStyle = this.time === "night" ? "#eef2ff" : "#5d7f8c";
        c.font = `700 ${(8 + k * 6) * this.U}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
        c.fillText("z", x + k * 11 * this.U, y - k * 18 * this.U);
      }
      c.globalAlpha = 1;
    }
  }

  globalThis.LittleForest = LittleForest;
})();

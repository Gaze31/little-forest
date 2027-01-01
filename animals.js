// animals.js - how every animal and plant is drawn.
// Each animal is drawn facing right, with its feet at (0, 0).
(() => {
  if (globalThis.LittleForestArt) return;

  const TAU = Math.PI * 2;
  let c; // the canvas context we are drawing on

  // ---------- small drawing helpers ----------
  const oval = (x, y, rx, ry, color, turn = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, TAU);
    c.fill();
  };
  const dot = (x, y, r, color) => oval(x, y, r, r, color);
  const line = (points, width, color) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  const shape = (points, color) => {
    c.fillStyle = c.strokeStyle = color;
    c.lineWidth = 3;
    c.lineJoin = "round";
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
    c.stroke();
  };
  const curve = (width, color, x0, y0, x1, y1, x2, y2) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(x1, y1, x2, y2);
    c.stroke();
  };
  const mix = (a, b, t) => a + (b - a) * t;

  const eye = (a, x, y, r) => {
    if (a.sleeping || a.blink) {
      c.strokeStyle = "#3a2a24";
      c.lineWidth = Math.max(1.4, r * 0.55);
      c.lineCap = "round";
      c.beginPath();
      c.arc(x, y - r * 0.3, r, 0.2, Math.PI - 0.2);
      c.stroke();
      return;
    }
    dot(x, y, r, "#2e211d");
    dot(x + r * 0.3, y - r * 0.38, r * 0.38, "#fff");
  };
  const blush = (x, y, r) => oval(x, y, r, r * 0.65, "rgba(240,120,120,.45)");

  // four legs that swing while walking, hidden when lying down
  const legs = (a, spots, top, width, color, sock) => {
    if (a.lying) return;
    spots.forEach((x, i) => {
      const swing = a.moving ? Math.sin(a.step + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * 6 : 0;
      const lift = a.moving ? Math.max(0, Math.cos(a.step + (i % 2 ? Math.PI : 0))) * 3 : 0;
      line([[x, top], [x + swing, -width / 2 - lift]], width, i % 2 ? color[0] : color[1]);
      if (sock) line([[x + swing * 0.8, -width - 3 - lift], [x + swing, -width / 2 - lift]], width, sock);
    });
  };

  // ---------- the animals ----------
  const draw = {
    fox(a, t) {
      const low = a.crouch ? 9 : 0;
      const wag = Math.sin(t * (a.crouch ? 9 : 2.2)) * 7;
      c.save();
      c.translate(0, a.lying ? 12 : low);
      c.fillStyle = "#e5742c";
      c.beginPath();
      c.moveTo(-18, -28);
      c.bezierCurveTo(-40, -18, -66, -30 + wag, -66, -52 + wag);
      c.bezierCurveTo(-48, -58 + wag, -32, -46, -16, -34);
      c.fill();
      oval(-61, -48 + wag, 8, 9, "#fff3e2", -0.5);
      c.restore();
      c.save();
      c.translate(0, a.lying ? 12 : 0);
      legs(a, [-18, -11, 14, 21], -20 + low, 7.5, ["#c9601f", "#e5742c"], "#4b2c22");
      c.translate(0, low);
      oval(0, -27, 28, 15.5, "#ee8038");
      oval(6, -20, 19, 8, "#fff0dc");
      shape([[16, -56], [17, -73], [29, -61]], "#e5742c");
      shape([[32, -61], [42, -74], [44, -57]], "#e5742c");
      shape([[19, -62], [19.5, -68], [25, -62]], "#4b2c22");
      shape([[37, -62], [41, -68], [42, -60]], "#4b2c22");
      oval(30, -47, 18.5, 16, "#ee8038");
      oval(36, -40, 14, 8.5, "#fff0dc", -0.1);
      oval(46, -41, 7, 5, "#fff0dc");
      oval(52, -43, 3.4, 2.7, "#2e211d");
      eye(a, 36, -49, 3.3);
      blush(29, -41, 4);
      c.restore();
    },

    rabbit(a) {
      const fur = a.tint || "#f2e3d2", shade = a.tint2 || "#dfc8b0";
      c.save();
      if (a.lying) c.translate(0, 3);
      const ear = a.sleeping ? -0.9 : a.eating ? Math.sin(a.age * 6) * 0.06 : 0;
      dot(-20, -15, 6.5, "#fffaf2");
      oval(-2, -16, 18, 14, fur);
      oval(-9, -12, 11.5, 10.5, shade);
      oval(-7, -2.8, 9, 3.4, fur);
      oval(11, -3, 4.5, 3.4, fur);
      c.save();
      c.translate(12, -38);
      c.rotate(-0.25 + ear);
      oval(-2, -13, 4.6, 14, shade);
      c.rotate(0.35);
      oval(3, -13, 4.8, 14, fur);
      oval(3.4, -12, 2.4, 9.5, "#f4b3ae");
      c.restore();
      dot(15, -30, 12.5, fur);
      oval(22, -26, 6, 4.8, "#fffaf2");
      oval(26.5, -28.5, 2, 1.6, "#e88b8b");
      eye(a, 19, -32, 2.7);
      blush(14, -25.5, 3.2);
      if (a.eating) {
        const wiggle = Math.sin(a.age * 14);
        curve(1.8, "#4f9a48", 26, -24, 31, -22 + wiggle, 35, -25 + wiggle);
        dot(35, -25 + wiggle, 2.6, "#7cc46a");
      }
      c.restore();
    },

    deer(a, t) {
      const g = a.graze || 0;
      const coat = "#cf9059", dark = "#b47546";
      c.save();
      if (a.lying) c.translate(0, 30);
      legs(a, [-19, -13, 14, 20], -46, 5.4, [dark, coat], "#5b3a2a");
      oval(-28, -58, 5, 7.5, "#fff6e8", 0.5);
      const hx = mix(40, 50, g), hy = mix(-90, -13, g);
      line([[17, -57], [mix(28, 38, g), mix(-74, -36, g)], [hx - 5, hy + 2]], 12.5, coat);
      oval(0, -53, 28, 14.5, coat);
      oval(2, -45, 20, 6.5, "#f6e2c8");
      [[-15, -60], [-6, -63], [4, -61], [-10, -54], [-1, -56], [12, -59]].forEach(([x, y]) => dot(x, y, 2, "#fff3df"));
      c.save();
      c.translate(hx, hy);
      c.rotate(mix(0, 0.75, g));
      curve(2.8, "#8a6244", -3, -8, -9, -18, -5, -28);
      curve(2.4, "#8a6244", -7, -18, -14, -20, -15, -27);
      curve(2.8, "#8a6244", 2, -8, 3, -18, 9, -25);
      const flick = Math.sin(t * 1.3 + a.seed) > 0.92 ? Math.sin(t * 24) * 0.25 : 0;
      oval(-12, -6, 9, 4.4, dark, 0.35 + flick);
      oval(-11.5, -5.6, 5.5, 2.4, "#f0b9a8", 0.35 + flick);
      oval(0, 0, 12.5, 9.5, coat);
      oval(10, 3, 7.5, 5.6, "#f6e2c8", 0.1);
      oval(16, 1.2, 2.8, 2.3, "#2e211d");
      eye(a, 3, -2, 3);
      blush(0, 4.5, 3);
      c.restore();
      c.restore();
    },

    bear(a, t) {
      const fur = "#a0714a", dark = "#855a38";
      const bow = a.fishing ? 1 : 0;
      c.save();
      if (a.lying) c.translate(0, 13);
      legs(a, [-22, -12, 15, 25], -26, 17, [dark, fur]);
      dot(-38, -46, 7, dark);
      oval(0, -44, 40, 28, fur);
      oval(6, -33, 26, 14, "#bd8d63");
      const hx = mix(36, 46, bow), hy = mix(-66, -40, bow) + (a.fishing ? Math.sin(t * 2) * 1.5 : 0);
      dot(hx - 14, hy - 17, 8, dark);
      dot(hx - 14, hy - 17, 4.2, "#d9a888");
      dot(hx + 7, hy - 20, 8, fur);
      dot(hx + 7, hy - 20, 4.2, "#d9a888");
      oval(hx, hy, 23, 20.5, fur);
      oval(hx + 13, hy + 6, 12, 9, "#efd3b0");
      oval(hx + 20, hy + 1, 4.5, 3.5, "#2e211d");
      eye(a, hx + 6, hy - 4, 3.3);
      blush(hx - 2, hy + 6, 5);
      if (a.hasFish) {
        c.save();
        c.translate(hx + 20, hy + 11);
        c.rotate(0.25 + Math.sin(t * 12) * 0.16);
        draw.fish();
        c.restore();
      }
      c.restore();
    },

    squirrel(a, t) {
      const fur = "#b9652f", dark = "#99501f";
      const sway = Math.sin(t * 3 + a.seed) * 2;
      c.fillStyle = dark;
      c.beginPath();
      c.moveTo(-8, -5);
      c.bezierCurveTo(-34, -6, -38 + sway, -38, -22 + sway, -47);
      c.bezierCurveTo(-8 + sway, -54, -3 + sway, -38, -13 + sway, -36);
      c.bezierCurveTo(-20, -30, -14, -20, -4, -16);
      c.fill();
      curve(4, "#d98a50", -14, -11, -30 + sway, -24, -21 + sway, -41);
      oval(0, -13, 12, 11, fur);
      oval(5, -11, 7, 7.5, "#fbe3c6");
      oval(-2, -2.4, 7.5, 2.8, dark);
      shape([[5, -33], [6, -40], [11, -34]], dark);
      dot(10, -27, 9.6, fur);
      oval(15, -24, 5, 4, "#fbe3c6");
      dot(19, -25.5, 1.5, "#2e211d");
      eye(a, 12.5, -29, 2.4);
      blush(9, -23, 2.6);
      if (a.hasAcorn) {
        draw.acorn(15, -13);
        line([[4, -15], [12, -12]], 3.6, dark);
      } else line([[4, -14], [9, -6]], 3.6, dark);
    },

    hedgehog(a, t) {
      const spikes = (x, y, rx, ry, from, to, n) => {
        c.fillStyle = "#765746";
        c.beginPath();
        for (let i = 0; i <= n * 2; i++) {
          const k = from + ((to - from) * i) / (n * 2);
          const out = i % 2 ? 1.2 : 0.96;
          c.lineTo(x + Math.cos(k) * rx * out, y + Math.sin(k) * ry * out);
        }
        c.closePath();
        c.fill();
      };
      if (a.curled) {
        spikes(0, -13, 14, 13.5, 0, TAU, 15);
        oval(5, -10, 6, 5, "#f3d9bb");
        eye({ blink: true }, 6, -11, 1.8);
        return;
      }
      [-9, 7].forEach((x, i) => oval(x + (a.moving ? Math.sin(a.step + i * Math.PI) * 3 : 0), -2, 4, 2.6, "#c99f7d"));
      oval(8, -10, 14, 9, "#f3d9bb");
      spikes(-3, -9, 17, 17, Math.PI * 0.95, TAU * 0.97, 10);
      oval(-3, -8, 15, 6, "#765746");
      oval(19, -9, 5, 3.6, "#f3d9bb");
      dot(24, -10, 2.2, "#2e211d");
      dot(5, -17, 3.4, "#e0b893");
      eye(a, 14, -12, 2.1);
      blush(11, -7, 2.6);
      if (a.hasApple) {
        dot(-5, -28 + Math.sin(t * 5) * 0.5, 5.6, "#e2574c");
        oval(-3, -34, 3.2, 1.6, "#6bb35a", -0.5);
      }
    },

    mouse(a, t) {
      curve(1.8, "#d9a0a0", -9, -5, -18, -2 + Math.sin(t * 9) * 3, -22, -9);
      oval(0, -6, 10, 6.5, "#a9a3a8");
      dot(4, -13, 4.4, "#a9a3a8");
      dot(4, -13, 2.6, "#f0b9b9");
      oval(10, -6.5, 5, 4, "#a9a3a8");
      dot(14.5, -6.5, 1.4, "#e88b8b");
      dot(9, -8, 1.4, "#2e211d");
    },

    fish() {
      shape([[-9, 0], [-16, -6], [-16, 6]], "#f0a04b");
      oval(0, 0, 11, 6, "#f5b35f");
      oval(1, 2.2, 8, 2.8, "#fbd9a2");
      dot(6, -1.3, 1.5, "#2e211d");
    },

    acorn(x, y) {
      oval(x, y + 2, 4, 5, "#d09a4f");
      oval(x, y - 2, 5, 3, "#7d5230");
      line([[x, y - 4], [x + 1, y - 7]], 1.6, "#7d5230");
    },

    berry(x, y, s = 1) {
      dot(x - 4 * s, y - 4 * s, 4.6 * s, "#d8435a");
      dot(x + 4 * s, y - 4 * s, 4.6 * s, "#e5566c");
      dot(x, y - 10 * s, 4.6 * s, "#ec6a7e");
      oval(x + 3 * s, y - 16 * s, 4 * s, 2 * s, "#5fae55", -0.5);
      dot(x - 1 * s, y - 11.5 * s, 1.2 * s, "#ffd5db");
    },

    owl(a, t) {
      const bob = Math.sin(t * 1.4) * 0.8;
      oval(0, -17 + bob, 13, 17, "#8b6a50");
      oval(0, -12 + bob, 8.5, 11, "#ead2b0");
      [[-3, -14], [3, -14], [0, -9], [-4, -6], [4, -6]].forEach(([x, y]) => curve(1.4, "#b58f6b", x - 2, y + bob, x, y + 2 + bob, x + 2, y + bob));
      oval(-12, -15 + bob, 4, 11, "#6f523d", 0.15);
      oval(12, -15 + bob, 4, 11, "#6f523d", -0.15);
      shape([[-11, -31 + bob], [-10, -38 + bob], [-4, -33 + bob]], "#8b6a50");
      shape([[11, -31 + bob], [10, -38 + bob], [4, -33 + bob]], "#8b6a50");
      dot(-5.5, -26 + bob, 6.6, "#f8ead2");
      dot(5.5, -26 + bob, 6.6, "#f8ead2");
      const e = { sleeping: a.sleeping, blink: a.blink };
      eye(e, -5, -26 + bob, a.sleeping ? 2.6 : 3.8);
      eye(e, 5, -26 + bob, a.sleeping ? 2.6 : 3.8);
      shape([[-1.5, -22 + bob], [1.5, -22 + bob], [0, -19 + bob]], "#eaa53c");
      line([[-4, 0], [-4, 2]], 3, "#eaa53c");
      line([[4, 0], [4, 2]], 3, "#eaa53c");
    },

    duck(a, t) {
      const s = a.baby ? 0.5 : 1;
      const main = a.baby ? "#f8d667" : "#fdfaf1", wing = a.baby ? "#eec24a" : "#e6ded0";
      c.save();
      c.scale(s, s);
      c.translate(0, Math.sin(t * 2.4 + a.seed) * 1.4);
      shape([[-16, -8], [-24, -15], [-13, -14]], main);
      oval(0, -7, 18, 9.5, main);
      oval(-3, -9, 10, 5.5, wing, -0.15);
      oval(13, -19, 4.5, 9, main, 0.2);
      dot(15, -26, 8, main);
      oval(24, -24.5, 5, 2.6, "#f09a3e", 0.1);
      eye(a, 17, -28, 1.9);
      blush(14, -23, 2.5);
      c.restore();
    },

    bird(a, t) {
      const flap = Math.sin(t * 15 + a.seed);
      shape([[-9, 0], [-18, -4], [-16, 3]], "#4c8fb8");
      oval(0, 0, 10, 7, "#68acd3");
      oval(3, 2.5, 6.5, 4, "#fbe7cc");
      dot(9, -4, 5.8, "#68acd3");
      shape([[14, -4.5], [18, -3], [14, -2]], "#f0a23e");
      dot(10.5, -5, 1.4, "#2e211d");
      c.save();
      c.translate(-1, -2);
      c.scale(1, flap);
      oval(-2, -7, 5, 10, "#4c8fb8", -0.35);
      c.restore();
    },

    butterfly(a, t) {
      const open = Math.abs(Math.sin(t * 9 + a.seed)) * 0.85 + 0.15;
      [1, -1].forEach((side) => {
        c.save();
        c.scale(side * open, 1);
        oval(5, -4, 5.5, 6, a.color, 0.5);
        oval(4, 4, 4, 4.5, a.color, -0.4);
        dot(5.5, -4, 2, "rgba(255,255,255,.75)");
        c.restore();
      });
      line([[0, -5], [0, 5]], 1.8, "#4a3a35");
    },
  };

  // ---------- plants and small things ----------
  const plant = {
    roundTree(x, y, s, [dark, mid, light], trunk = "#855b3e") {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      shape([[-9, 0], [-6, -62], [6, -62], [9, 0]], trunk);
      line([[2, -44], [19, -66]], 5, trunk);
      [[-27, -76, 27], [27, -78, 27], [0, -64, 27], [0, -106, 31]].forEach(([a, b, r]) => dot(a, b, r, dark));
      [[-24, -84, 22], [24, -87, 21], [0, -112, 25], [2, -80, 22]].forEach(([a, b, r]) => dot(a, b, r, mid));
      [[-27, -92, 9], [-5, -122, 11], [18, -96, 8]].forEach(([a, b, r]) => dot(a, b, r, light));
      c.restore();
    },
    pine(x, y, s, [dark, mid]) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      shape([[-5, 0], [-4, -26], [4, -26], [5, 0]], "#74503a");
      [[38, -18, 46], [31, -44, 42], [22, -70, 40]].forEach(([w, b, h]) => {
        shape([[-w, b], [0, b - h], [w, b]], dark);
        shape([[-w * 0.72, b - 3], [0, b - h], [w * 0.15, b - 3]], mid);
      });
      c.restore();
    },
    // the big home tree, with a hollow for acorns and a branch for the owl
    homeTree(x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = "#80573c";
      c.beginPath();
      c.moveTo(-34, 4);
      c.quadraticCurveTo(-19, -8, -17, -70);
      c.lineTo(-15, -165);
      c.lineTo(17, -165);
      c.quadraticCurveTo(15, -60, 20, -22);
      c.quadraticCurveTo(24, -5, 38, 4);
      c.fill();
      curve(3, "#6d4831", -6, -20, -9, -60, -5, -95);
      curve(2.5, "#98704f", 7, -12, 5, -40, 9, -62);
      line([[10, -118], [62, -130]], 9, "#80573c");
      oval(0, -106, 10, 13, "#4a2f22");
      oval(1.5, -104, 7, 10, "#33201a");
      dot(0, -196, 44, "#54a566");
      const puff = [[-48, -172, 38], [44, -178, 40], [0, -160, 34], [-26, -212, 42], [28, -216, 40], [0, -244, 34]];
      puff.forEach(([a, b, r]) => dot(a, b, r, "#3f8a55"));
      puff.forEach(([a, b, r]) => dot(a + 1, b - 8, r * 0.8, "#54a566"));
      puff.forEach(([a, b, r]) => dot(a - r * 0.25, b - r * 0.45, r * 0.34, "#68b66f"));
      dot(-4, -198, 24, "#54a566");
      c.restore();
    },
    bush(x, y, s, [dark, mid, light], berries) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      [[-16, -10, 13], [15, -10, 13], [0, -15, 17]].forEach(([a, b, r]) => dot(a, b, r, dark));
      [[-14, -14, 9], [13, -14, 9], [0, -20, 12]].forEach(([a, b, r]) => dot(a, b, r, mid));
      dot(-4, -25, 4, light);
      if (berries) [[-12, -9], [4, -13], [14, -8], [-3, -22]].forEach(([a, b]) => dot(a, b, 2.5, "#e5566c"));
      c.restore();
    },
    flower(x, y, s, color, bend = 0) {
      const tx = x + bend * 4 * s, ty = y - 14 * s;
      curve(1.7 * s, "#4b9149", x, y, x, y - 8 * s, tx, ty);
      for (let i = 0; i < 5; i++) dot(tx + Math.cos((i * TAU) / 5) * 3.3 * s, ty + Math.sin((i * TAU) / 5) * 3.3 * s, 2.5 * s, color);
      dot(tx, ty, 2.1 * s, "#f8cf55");
    },
    grass(x, y, s, color, bend = 0) {
      [-4, 0, 4].forEach((k, i) => curve(1.9 * s, color, x + k * s, y, x + k * 1.2 * s, y - 6 * s, x + (k * 1.9 + bend * 4) * s, y - (i === 1 ? 14 : 10) * s));
    },
    mushroom(x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      oval(0, -5, 4, 6, "#fbeedb");
      c.fillStyle = "#dc5a4e";
      c.beginPath();
      c.ellipse(0, -9, 11, 9, 0, Math.PI, 0);
      c.fill();
      dot(-4, -13, 1.9, "#fff5ea");
      dot(3, -14.5, 2.2, "#fff5ea");
      dot(7, -11, 1.4, "#fff5ea");
      c.restore();
    },
    rock(x, y, s) {
      oval(x, y - 5 * s, 13 * s, 8 * s, "#9aa59e");
      oval(x - 3 * s, y - 8 * s, 7 * s, 3.6 * s, "#b9c3ba");
    },
    burrow(x, y, s) {
      oval(x, y - 4 * s, 20 * s, 12 * s, "#a77d55");
      oval(x + 1 * s, y - 2 * s, 12 * s, 8.5 * s, "#4c3325");
    },
    reed(x, y, s, bend) {
      curve(2 * s, "#5b9a50", x, y, x, y - 18 * s, x + bend * 5 * s, y - 34 * s);
      oval(x + bend * 5 * s, y - 36 * s, 2.8 * s, 7 * s, "#8a5b3a");
    },
    heart(x, y, s, alpha) {
      c.save();
      c.globalAlpha = alpha;
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = "#f2729b";
      c.beginPath();
      c.moveTo(0, 5);
      c.bezierCurveTo(-11, -3, -6, -11, 0, -5);
      c.bezierCurveTo(6, -11, 11, -3, 0, 5);
      c.fill();
      c.restore();
    },
  };

  globalThis.LittleForestArt = { draw, plant, use: (context) => (c = context), oval, dot, line, curve, mix, TAU };
})();

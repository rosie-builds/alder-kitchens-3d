"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ============================================================
   Alder — 3D kitchen & pantry studio
   One canvas, three layouts, real cabinets you can open.
   ============================================================ */

const isMobile = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(max-width: 860px)").matches ||
    (navigator.maxTouchPoints > 0 && window.innerWidth < 1024));

let _seed = 20261221;
const rnd = () => {
  _seed = (_seed * 16807) % 2147483647;
  return (_seed - 1) / 2147483646;
};

function tex(w, h, draw, rx = 1, ry = 1, aniso = 8) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function oakPlanks() {
  return (g, w, h) => {
    const rows = 7,
      rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 140;
      while (x < w) {
        const len = 150 + rnd() * 190;
        const shade = ["#bd8f60", "#c4976a", "#b3855a", "#c09264", "#b8895c"][
          Math.floor(rnd() * 5)
        ];
        g.fillStyle = shade;
        g.fillRect(x, r * rh, len, rh);
        for (let i = 0; i < 9; i++) {
          g.strokeStyle =
            rnd() > 0.5 ? "rgba(112,72,38,.42)" : "rgba(222,184,132,.35)";
          g.lineWidth = 0.6 + rnd() * 1.1;
          const yy = r * rh + rnd() * rh;
          g.beginPath();
          g.moveTo(x + 3, yy);
          g.bezierCurveTo(
            x + len * 0.3,
            yy + rnd() * 5 - 2.5,
            x + len * 0.7,
            yy + rnd() * 5 - 2.5,
            x + len - 3,
            yy + rnd() * 3 - 1.5,
          );
          g.stroke();
        }
        g.strokeStyle = "rgba(96,62,32,.5)";
        g.lineWidth = 1.6;
        g.strokeRect(x, r * rh, len, rh);
        x += len;
      }
    }
  };
}

function marbleDraw(g, w, h) {
  g.fillStyle = "#f6f1e8";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = `rgba(150,145,136,${0.05 + rnd() * 0.16})`;
    g.lineWidth = 0.6 + rnd() * 2.2;
    g.beginPath();
    let x = rnd() * w,
      y = rnd() * h;
    g.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += rnd() * 140 - 45;
      y += rnd() * 70 - 35;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = `rgba(176,150,110,${0.06 + rnd() * 0.1})`;
    g.lineWidth = 2 + rnd() * 5;
    g.beginPath();
    let x = rnd() * w,
      y = rnd() * h;
    g.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += rnd() * 180 - 60;
      y += rnd() * 90 - 45;
      g.lineTo(x, y);
    }
    g.stroke();
  }
}

const plasterDraw = (g, w, h) => {
  g.fillStyle = "#e9dcc6";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle =
      rnd() > 0.5 ? "rgba(202,180,148,.2)" : "rgba(255,251,242,.28)";
    g.fillRect(rnd() * w, rnd() * h, 2, 2);
  }
};

const rattanDraw = (g, w, h) => {
  g.fillStyle = "#cbab79";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(138,102,58,.8)";
  g.lineWidth = 3;
  for (let i = -h; i < w; i += 12) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + h, h);
    g.stroke();
    g.beginPath();
    g.moveTo(i + h, 0);
    g.lineTo(i, h);
    g.stroke();
  }
};

const rugDraw = (g, w, h) => {
  g.fillStyle = "#cbb493";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#9c6b4a";
  g.lineWidth = 7;
  g.strokeRect(9, 9, w - 18, h - 18);
  g.strokeStyle = "rgba(156,107,74,.6)";
  g.lineWidth = 2;
  g.strokeRect(24, 24, w - 48, h - 48);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 4; j++) {
      g.save();
      g.translate(40 + i * 24, 38 + j * 26);
      g.rotate(Math.PI / 4);
      g.strokeRect(-6, -6, 12, 12);
      g.restore();
    }
};

const gardenDraw = (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#e7f0d9");
  grad.addColorStop(0.55, "#c3d9a8");
  grad.addColorStop(1, "#8fae74");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const greens = [
    "#5d7f43",
    "#6f9450",
    "#87ab5e",
    "#4c6c38",
    "#a8c184",
    "#3f5c30",
  ];
  for (let i = 0; i < 260; i++) {
    g.fillStyle = greens[Math.floor(rnd() * greens.length)];
    g.beginPath();
    g.arc(rnd() * w, rnd() * h, 10 + rnd() * 34, 0, 7);
    g.fill();
  }
  g.fillStyle = "rgba(255,250,225,.35)";
  g.beginPath();
  g.arc(w * 0.72, h * 0.2, w * 0.14, 0, 7);
  g.fill();
};

const artDraw = (g, w, h) => {
  g.fillStyle = "#f3e8d4";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#b45a38";
  g.beginPath();
  g.arc(w * 0.38, h * 0.36, w * 0.24, Math.PI, 0);
  g.lineTo(w * 0.62, h * 0.6);
  g.lineTo(w * 0.14, h * 0.6);
  g.fill();
  g.fillStyle = "#d29a35";
  g.beginPath();
  g.arc(w * 0.68, h * 0.3, w * 0.19, 0, 7);
  g.fill();
  g.fillStyle = "#6d7040";
  g.beginPath();
  g.arc(w * 0.4, h * 0.78, w * 0.18, 0, 7);
  g.fill();
  g.fillStyle = "#3f4a3a";
  g.fillRect(w * 0.62, h * 0.62, w * 0.24, h * 0.3);
};

const tileDraw = (g, w, h) => {
  g.fillStyle = "#e8d8c0";
  g.fillRect(0, 0, w, h);
  const tw = 64,
    th = 40,
    shades = ["#d9c6a8", "#e0cfb2", "#d3bf9f", "#e4d5ba"];
  for (let y = 0; y < h / th; y++)
    for (let x = -1; x < w / tw + 1; x++) {
      g.fillStyle = shades[Math.floor(rnd() * shades.length)];
      g.fillRect(
        x * tw + ((y % 2) * tw) / 2 + 1.5,
        y * th + 1.5,
        tw - 3,
        th - 3,
      );
    }
};

/* ---------- materials ---------- */
function makeMaterials() {
  const M = {
    oak: new THREE.MeshStandardMaterial({
      map: tex(
        256,
        256,
        (g, w, h) => {
          g.fillStyle = "#c39a6b";
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 90; i++) {
            const x = rnd() * w;
            g.strokeStyle =
              rnd() > 0.5 ? "rgba(126,84,44,.32)" : "rgba(226,190,140,.3)";
            g.lineWidth = 0.6 + rnd() * 2;
            g.beginPath();
            g.moveTo(x, 0);
            g.bezierCurveTo(
              x + rnd() * 8 - 4,
              h * 0.33,
              x + rnd() * 8 - 4,
              h * 0.66,
              x + rnd() * 6 - 3,
              h,
            );
            g.stroke();
          }
        },
        1,
        1,
      ),
      roughness: 0.62,
    }),
    oakDark: new THREE.MeshStandardMaterial({
      color: 0x8a6238,
      roughness: 0.68,
    }),
    oakDeep: new THREE.MeshStandardMaterial({
      color: 0x6d4a29,
      roughness: 0.66,
    }),
    walnut: new THREE.MeshStandardMaterial({ color: 0x6a4526, roughness: 0.6 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xf0e5d0, roughness: 0.6 }),
    creamDark: new THREE.MeshStandardMaterial({
      color: 0xdfd1b7,
      roughness: 0.66,
    }),
    sage: new THREE.MeshStandardMaterial({ color: 0x77815f, roughness: 0.62 }),
    plaster: new THREE.MeshStandardMaterial({
      map: tex(256, 256, plasterDraw, 3, 1.4),
      roughness: 0.95,
    }),
    stone: new THREE.MeshStandardMaterial({
      map: tex(512, 256, marbleDraw, 1.4, 1),
      roughness: 0.24,
      metalness: 0.02,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xb98f45,
      metalness: 0.92,
      roughness: 0.3,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xc9ccce,
      metalness: 0.9,
      roughness: 0.26,
    }),
    black: new THREE.MeshStandardMaterial({
      color: 0x2a2926,
      metalness: 0.5,
      roughness: 0.44,
    }),
    glassDark: new THREE.MeshStandardMaterial({
      color: 0x17191d,
      metalness: 0.4,
      roughness: 0.16,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xcfe0da,
      transparent: true,
      opacity: 0.3,
      roughness: 0.08,
      metalness: 0.1,
      side: THREE.DoubleSide,
    }),
    rattan: new THREE.MeshStandardMaterial({
      map: tex(128, 128, rattanDraw, 2, 2),
      roughness: 0.9,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: 0xb45a38,
      roughness: 0.8,
    }),
    clay: new THREE.MeshStandardMaterial({ color: 0xc9936a, roughness: 0.85 }),
    leaf: new THREE.MeshStandardMaterial({
      color: 0x3f6b36,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
    leafLight: new THREE.MeshStandardMaterial({
      color: 0x628c48,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
    white: new THREE.MeshStandardMaterial({ color: 0xfaf6ec, roughness: 0.45 }),
    ceramic: new THREE.MeshStandardMaterial({
      color: 0xe7dcc6,
      roughness: 0.32,
    }),
    cavity: new THREE.MeshStandardMaterial({
      color: 0x2a1a12,
      roughness: 0.95,
    }),
    rug: new THREE.MeshStandardMaterial({
      map: tex(256, 160, rugDraw),
      roughness: 0.95,
    }),
    tile: new THREE.MeshStandardMaterial({
      map: tex(512, 256, tileDraw, 4, 1.6),
      roughness: 0.38,
    }),
    lead: new THREE.MeshStandardMaterial({
      color: 0xffe6bd,
      emissive: 0xffc178,
      emissiveIntensity: 1.6,
      roughness: 0.6,
    }),
  };
  M.jarMats = [
    0xe9dcc2, 0xd8bd8f, 0xc9a86a, 0xf2ead8, 0xb98a5a, 0xe2d2ae, 0xa8785a,
  ].map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.3,
        metalness: 0.04,
      }),
  );
  return M;
}

/* ---------- geometry helpers ---------- */
function makeKit(M, root) {
  const add = (geo, mat, x, y, z, parent) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || root).add(m);
    return m;
  };
  const B = (w, h, d, mat, x, y, z, parent) =>
    add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const C = (rt, rb, h, mat, x, y, z, seg = 20, parent) =>
    add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, parent);
  const S = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent) => {
    const m = add(new THREE.SphereGeometry(r, 22, 16), mat, x, y, z, parent);
    m.scale.set(sx, sy, sz);
    return m;
  };
  const bowl = (r, mat, x, y, z, parent) => {
    const m = add(
      new THREE.SphereGeometry(
        r,
        24,
        12,
        0,
        Math.PI * 2,
        Math.PI / 2,
        Math.PI / 2,
      ),
      mat,
      x,
      y,
      z,
      parent,
    );
    return m;
  };
  const blade = (x, y, z, s, rx, ry, rz, mat, parent) => {
    const m = add(new THREE.SphereGeometry(0.24, 10, 8), mat, x, y, z, parent);
    m.scale.set(1.05 * s, 0.12 * s, 1.5 * s);
    m.rotation.set(rx, ry, rz);
    return m;
  };
  const plant = (x, yBase, z, s = 1, parent) => {
    C(0.21 * s, 0.16 * s, 0.34 * s, M.clay, x, yBase + 0.17 * s, z, 18, parent);
    C(
      0.215 * s,
      0.215 * s,
      0.03 * s,
      M.cream,
      x,
      yBase + 0.34 * s,
      z,
      18,
      parent,
    );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd() * 0.6;
      const rr = (0.16 + rnd() * 0.22) * s;
      blade(
        x + Math.cos(a) * rr,
        yBase + (0.52 + rnd() * 0.44) * s,
        z + Math.sin(a) * rr,
        s * (0.7 + rnd() * 0.5),
        0.45 + rnd() * 0.4,
        a,
        rnd() * 0.5 - 0.25,
        i % 3 ? M.leaf : M.leafLight,
        parent,
      );
    }
  };
  const jar = (x, yBase, z, s = 1, parent) => {
    const h = (0.26 + rnd() * 0.24) * s,
      r = (0.075 + rnd() * 0.04) * s;
    C(
      r,
      r,
      h,
      M.jarMats[Math.floor(rnd() * M.jarMats.length)],
      x,
      yBase + h / 2,
      z,
      14,
      parent,
    );
    C(r * 1.02, r * 1.02, h * 0.3, M.white, x, yBase + h * 0.44, z, 14, parent);
    C(
      r * 1.05,
      r * 1.05,
      0.035 * s,
      rnd() > 0.5 ? M.oakDeep : M.black,
      x,
      yBase + h + 0.018 * s,
      z,
      14,
      parent,
    );
  };
  const basket = (x, yBase, z, w = 0.42, parent) => {
    B(w, 0.24, 0.34, M.rattan, x, yBase + 0.12, z, parent);
    B(w + 0.03, 0.045, 0.37, M.oakDark, x, yBase + 0.25, z, parent);
  };
  return { add, B, C, S, bowl, blade, plant, jar, basket };
}

/* ---------- interactive cabinet parts ---------- */
function makeParts(M, root, interactives, tapTargets) {
  const kit = makeKit(M, root);
  const { B, C, S, bowl, plant, jar, basket, blade } = kit;

  function door({
    x,
    y,
    z,
    w,
    h,
    mat = M.cream,
    hingeSide = -1,
    open = 1.15,
    thick = 0.045,
    knob = true,
    trim = true,
    parent,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(x + (hingeSide * w) / 2, y, z);
    (parent || root).add(pivot);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick), mat);
    panel.position.set((-hingeSide * w) / 2, 0, 0);
    panel.castShadow = panel.receiveShadow = true;
    pivot.add(panel);
    if (trim) {
      const trimMat = mat === M.cream ? M.creamDark : M.oakDeep;
      const iw = w - 0.16,
        ih = h - 0.16;
      const t = 0.03;
      [
        [0, ih / 2],
        [0, -ih / 2],
      ].forEach(([tx, ty]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.03, t), trimMat);
        b.position.set((-hingeSide * w) / 2 + tx, ty, thick / 2 + t / 2);
        pivot.add(b);
      });
      [
        [-iw / 2, 0],
        [iw / 2, 0],
      ].forEach(([tx, ty]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, ih, t), trimMat);
        b.position.set((-hingeSide * w) / 2 + tx, ty, thick / 2 + t / 2);
        pivot.add(b);
      });
    }
    if (knob) {
      const k = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 14, 10),
        M.brass,
      );
      k.position.set(-hingeSide * (w / 2 - 0.1), 0, thick / 2 + 0.04);
      k.castShadow = true;
      pivot.add(k);
      tapTargets.push(k);
    }
    const rec = {
      pivot,
      axis: "y",
      open: hingeSide * open,
      cur: 0,
      target: 0,
      kind: "door",
    };
    panel.userData.rec = rec;
    tapTargets.push(panel);
    interactives.push(rec);
    return rec;
  }

  function drawer({ x, y, z, w, h, mat = M.cream, parent }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    (parent || root).add(g);
    const front = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.045), mat);
    front.castShadow = front.receiveShadow = true;
    g.add(front);
    const trimMat = mat === M.cream ? M.creamDark : M.oakDeep;
    const iw = w - 0.14,
      ih = Math.max(h - 0.14, 0.06);
    [
      [0, ih / 2],
      [0, -ih / 2],
    ].forEach(([tx, ty]) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(iw, 0.026, 0.024),
        trimMat,
      );
      b.position.set(tx, ty, 0.034);
      g.add(b);
    });
    [
      [-iw / 2, 0],
      [iw / 2, 0],
    ].forEach(([tx, ty]) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, ih, 0.024),
        trimMat,
      );
      b.position.set(tx, ty, 0.034);
      g.add(b);
    });
    const pull = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, Math.min(w * 0.4, 0.26), 12),
      M.brass,
    );
    pull.rotation.z = Math.PI / 2;
    pull.position.set(0, 0, 0.06);
    g.add(pull);
    // the tray that slides out with it
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.1, 0.05, 0.72),
      M.oakDeep,
    );
    tray.position.set(0, -h / 2 + 0.03, -0.4);
    tray.receiveShadow = true;
    g.add(tray);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.22, 0.11, 0.3),
        i % 2 ? M.white : M.ceramic,
      );
      p.position.set((i - 1) * w * 0.26, -h / 2 + 0.12, -0.42);
      p.castShadow = true;
      g.add(p);
    }
    const rec = {
      pivot: g,
      axis: "z",
      open: 0.34,
      cur: 0,
      target: 0,
      kind: "drawer",
      base: z,
    };
    front.userData.rec = rec;
    tapTargets.push(front);
    interactives.push(rec);
    return rec;
  }

  function shelfRow(x0, x1, y, z, parent, density = 1) {
    let x = x0;
    while (x < x1 - 0.12) {
      const pick = rnd();
      if (pick < 0.1 * density) {
        basket(x + 0.2, y, z, 0.4, parent);
        x += 0.5;
      } else if (pick < 0.2) {
        bowl(
          0.14,
          rnd() > 0.5 ? M.cream : M.terracotta,
          x + 0.16,
          y + 0.14,
          z,
          parent,
        );
        x += 0.36;
      } else if (pick < 0.27) {
        for (let i = 0; i < 4; i++)
          B(
            0.05,
            0.36,
            0.26,
            new THREE.MeshStandardMaterial({
              color: [0x8a4a38, 0x5c6636, 0xd8c6a4, 0x3f4a3a][i],
              roughness: 0.85,
            }),
            x + 0.05 + i * 0.07,
            y + 0.18,
            z,
            parent,
          );
        x += 0.4;
      } else {
        jar(x + 0.12, y, z, 0.9 + rnd() * 0.35, parent);
        x += 0.23 + rnd() * 0.07;
      }
    }
  }
  return { ...kit, door, drawer, shelfRow };
}

/* ---------- the room ---------- */
function buildRoom(M, layout, interactives, tapTargets, quality) {
  _seed = 20261221;
  const root = new THREE.Group();
  const K = makeParts(M, root, interactives, tapTargets);
  const { B, C, S, bowl, plant, jar, basket, door, drawer, shelfRow } = K;
  const pendants = [];
  const warmLights = [];

  /* floor */
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12.8, 6.7),
    new THREE.MeshStandardMaterial({
      map: tex(512, 512, oakPlanks(), 3.2, 2),
      roughness: 0.5,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  /* walls */
  B(12.8, 3.15, 0.22, M.plaster, 0, 1.57, -3.98);
  B(0.22, 3.15, 6.7, M.plaster, -6.48, 1.57, -0.6);
  B(0.22, 3.15, 3.2, M.plaster, 6.48, 1.57, -2.35);
  B(12.8, 0.09, 0.06, M.cream, 0, 0.06, -3.85);
  B(0.06, 0.09, 6.7, M.cream, -6.35, 0.06, -0.6);
  B(12.9, 0.14, 0.3, M.creamDark, 0, 3.16, -3.98);

  /* window onto the garden, left wall */
  const garden = tex(256, 384, gardenDraw);
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 1.55),
    new THREE.MeshStandardMaterial({
      map: garden,
      roughness: 0.35,
      emissive: 0xffffff,
      emissiveMap: garden,
      emissiveIntensity: 0.42,
    }),
  );
  win.rotation.y = Math.PI / 2;
  win.position.set(-6.36, 1.78, -0.35);
  win.name = "gardenView";
  root.add(win);
  const frameMat = M.cream;
  [
    [2.42, 0.08, 0.12, 0, 1.78 + 0.8, -0.35],
    [2.42, 0.08, 0.12, 0, 1.78 - 0.8, -0.35],
  ].forEach(([w, h, d, x, y, z]) => B(d, h, w, frameMat, -6.34, y, z));
  [0.79, -0.79].forEach((o) =>
    B(0.12, 1.6, 0.08, frameMat, -6.34, 1.78, -0.35 + o),
  );
  B(0.1, 1.6, 0.05, frameMat, -6.34, 1.78, -0.35);
  B(0.1, 0.05, 2.34, frameMat, -6.34, 1.78, -0.35);
  B(0.26, 0.07, 2.6, M.stone, -6.3, 0.94, -0.35);

  /* artwork */
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 1.16),
    new THREE.MeshStandardMaterial({
      map: tex(256, 320, artDraw),
      roughness: 0.9,
    }),
  );
  art.rotation.y = Math.PI / 2;
  art.position.set(-6.36, 2.0, 2.1);
  root.add(art);
  B(0.06, 1.26, 0.06, M.oakDeep, -6.35, 2.0, 1.62);
  B(0.06, 1.26, 0.06, M.oakDeep, -6.35, 2.0, 2.58);
  B(0.06, 0.06, 1.02, M.oakDeep, -6.35, 2.6, 2.1);
  B(0.06, 0.06, 1.02, M.oakDeep, -6.35, 1.4, 2.1);
  plant(-5.55, 0, 2.75, 1.35);

  /* ================= pantry (back wall, left) ================= */
  B(4.1, 2.8, 0.07, M.creamDark, -4.05, 1.4, -3.87);
  B(0.09, 2.8, 0.68, M.oak, -6.08, 1.4, -3.6);
  B(0.09, 2.8, 0.68, M.oak, -2.02, 1.4, -3.6);
  const shelfYs = [1.5, 1.98, 2.46, 2.72];
  shelfYs.forEach((y, i) => {
    B(4.0, 0.06, 0.6, M.oak, -4.05, y, -3.64);
    shelfRow(-5.85, -2.2, y + 0.03, -3.64, root, i === 3 ? 0.7 : 1);
    if (i < 3) {
      const led = B(3.9, 0.022, 0.03, M.lead, -4.05, y - 0.035, -3.4);
      led.castShadow = false;
    }
  });
  /* lower cabinets under the pantry bench */
  B(4.0, 1.1, 0.84, M.oakDark, -4.05, 0.55, -3.55);
  B(4.16, 0.09, 1.0, M.stone, -4.05, 1.15, -3.52);
  B(3.9, 0.1, 0.06, M.cavity, -4.05, 0.05, -3.1);
  [-5.52, -4.52, -3.52].forEach((x, i) => {
    B(0.92, 0.92, 0.5, M.cavity, x, 0.5, -3.72);
    B(0.88, 0.05, 0.46, M.oakDeep, x, 0.5, -3.72);
    for (let k = 0; k < 3; k++)
      jar(x - 0.26 + k * 0.26, 0.53, -3.72, 0.85, root);
    door({
      x,
      y: 0.52,
      z: -3.12,
      w: 0.94,
      h: 0.9,
      mat: M.oak,
      hingeSide: i % 2 ? 1 : -1,
    });
  });
  [0.94, 0.62, 0.3].forEach((y) =>
    drawer({ x: -2.45, y, z: -3.1, w: 0.86, h: 0.28, mat: M.oak }),
  );
  /* pantry bench dressing */
  bowl(0.24, M.cream, -4.9, 1.3, -3.45);
  for (let i = 0; i < 5; i++)
    S(
      0.075,
      new THREE.MeshStandardMaterial({ color: 0xd9c64a, roughness: 0.6 }),
      -4.98 + (i % 3) * 0.13,
      1.24,
      -3.45 + Math.floor(i / 3) * 0.1,
    );
  basket(-3.5, 1.2, -3.5, 0.46);
  plant(-2.65, 1.2, -3.5, 0.72);
  const board1 = B(0.44, 0.6, 0.04, M.oak, -5.72, 1.5, -3.62);
  board1.rotation.x = -0.12;
  const board2 = B(0.36, 0.5, 0.04, M.oakDark, -5.5, 1.45, -3.6);
  board2.rotation.x = -0.12;
  /* trailing plant on the top pantry shelf */
  C(0.15, 0.12, 0.24, M.cream, -2.4, 2.85, -3.6, 16);
  for (let sIdx = 0; sIdx < 5; sIdx++)
    for (let i = 0; i < 7; i++)
      K.blade(
        -2.52 + sIdx * 0.06 + Math.sin(i * 1.2 + sIdx) * 0.03,
        2.8 - i * 0.17,
        -3.36,
        0.3,
        0.55,
        sIdx,
        0.3,
        i % 2 ? M.leaf : M.leafLight,
      );

  /* partition + tall pantry cabinet */
  B(0.24, 3.15, 1.75, M.plaster, -1.72, 1.57, -3.1);
  const tallX = -0.66;
  B(1.72, 0.07, 0.7, M.cream, tallX, 2.72, -3.58);
  B(0.08, 2.72, 0.7, M.cream, tallX - 0.86, 1.36, -3.58);
  B(0.08, 2.72, 0.7, M.cream, tallX + 0.86, 1.36, -3.58);
  B(1.72, 2.72, 0.06, M.creamDark, tallX, 1.36, -3.9);
  [0.5, 1.02, 1.54, 2.1, 2.5].forEach((y) =>
    B(1.66, 0.05, 0.62, M.oak, tallX, y, -3.6),
  );
  shelfRow(tallX - 0.75, tallX + 0.75, 2.12, -3.6, root, 0.8);
  shelfRow(tallX - 0.75, tallX + 0.75, 2.52, -3.6, root, 0.7);
  jar(tallX - 0.4, 1.56, -3.6, 1, root);
  jar(tallX - 0.1, 1.56, -3.6, 1.1, root);
  jar(tallX + 0.25, 1.56, -3.6, 0.9, root);
  B(0.4, 0.09, 0.32, M.steel, tallX - 0.34, 1.08, -3.58);
  const mixHead = B(0.46, 0.18, 0.28, M.white, tallX - 0.3, 1.36, -3.58);
  mixHead.rotation.z = -0.1;
  bowl(0.19, M.steel, tallX - 0.12, 1.2, -3.58);
  B(0.44, 0.3, 0.3, M.steel, tallX + 0.42, 1.2, -3.58);
  [-0.86, 0.86].forEach((o, i) =>
    door({
      x: tallX + o,
      y: 1.6,
      z: -3.24,
      w: 0.84,
      h: 2.0,
      mat: M.cream,
      hingeSide: i ? 1 : -1,
      open: 1.9,
    }),
  );
  [0.82, 0.42].forEach((y) =>
    drawer({ x: tallX, y, z: -3.22, w: 1.66, h: 0.34, mat: M.cream }),
  );

  /* ================= main kitchen run (back wall, right) ================= */
  B(5.5, 1.06, 0.94, M.creamDark, 3.15, 0.53, -3.42);
  B(5.66, 0.1, 1.08, M.stone, 3.15, 1.11, -3.38);
  B(5.4, 0.1, 0.06, M.cavity, 3.15, 0.05, -2.92);
  B(5.5, 0.9, 0.05, M.tile, 3.15, 1.6, -3.89);
  /* drawer stacks */
  [0.85, 1.75].forEach((x) => {
    [0.92, 0.6, 0.28].forEach((y, i) =>
      drawer({ x, y, z: -2.9, w: 0.82, h: i === 0 ? 0.28 : 0.3, mat: M.cream }),
    );
  });
  /* range cooker */
  B(1.1, 1.06, 0.94, M.steel, 2.95, 0.53, -3.4);
  B(1.16, 0.06, 1.0, M.black, 2.95, 1.08, -3.38);
  [
    [-0.26, -0.2],
    [0.26, -0.2],
    [-0.26, 0.22],
    [0.26, 0.22],
  ].forEach(([dx, dz]) =>
    C(0.13, 0.13, 0.02, M.black, 2.95 + dx, 1.12, -3.38 + dz, 18),
  );
  B(0.94, 0.72, 0.06, M.glassDark, 2.95, 0.56, -2.9);
  const ovenGlowMat = new THREE.MeshStandardMaterial({
    color: 0x2a1508,
    emissive: 0xff8a2a,
    emissiveIntensity: 0.12,
    roughness: 0.85,
  });
  B(0.86, 0.66, 0.03, ovenGlowMat, 2.95, 0.56, -3.44);
  B(0.8, 0.03, 0.4, M.black, 2.95, 0.5, -3.4);
  B(0.9, 0.14, 0.05, M.steel, 2.95, 0.9, -2.89);
  for (let i = 0; i < 5; i++) S(0.028, M.brass, 2.6 + i * 0.17, 0.98, -2.88);
  const ovenPivot = new THREE.Group();
  ovenPivot.position.set(2.95, 0.2, -2.92);
  root.add(ovenPivot);
  const ovenDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.7, 0.05),
    M.steel,
  );
  ovenDoor.position.set(0, 0.35, 0);
  ovenDoor.castShadow = true;
  ovenPivot.add(ovenDoor);
  const ovenGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.42, 0.03),
    M.glassDark,
  );
  ovenGlass.position.set(0, 0.32, 0.045);
  ovenPivot.add(ovenGlass);
  const ovenBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.8, 12),
    M.steel,
  );
  ovenBar.rotation.z = Math.PI / 2;
  ovenBar.position.set(0, 0.62, 0.07);
  ovenPivot.add(ovenBar);
  const ovenRec = {
    pivot: ovenPivot,
    axis: "x",
    open: 1.35,
    cur: 0,
    target: 0,
    kind: "oven",
  };
  [ovenDoor, ovenGlass, ovenBar].forEach((m) => {
    m.userData.rec = ovenRec;
    tapTargets.push(m);
  });
  interactives.push(ovenRec);
  /* sink */
  B(0.94, 0.06, 0.6, M.steel, 4.85, 1.16, -3.4);
  B(0.8, 0.05, 0.48, M.glassDark, 4.85, 1.14, -3.4);
  C(0.042, 0.05, 0.46, M.brass, 4.85, 1.4, -3.72, 14);
  const spout = C(0.032, 0.032, 0.4, M.brass, 4.85, 1.6, -3.54, 12);
  spout.rotation.x = Math.PI / 2;
  C(0.026, 0.026, 0.14, M.brass, 4.85, 1.54, -3.36, 12);
  [4.45, 5.35].forEach((x, i) =>
    door({
      x,
      y: 0.5,
      z: -2.9,
      w: 0.86,
      h: 0.86,
      mat: M.cream,
      hingeSide: i ? 1 : -1,
    }),
  );
  /* hood */
  const hoodGeo = (() => {
    const bw = 0.62,
      bd = 0.42,
      tw = 0.36,
      td = 0.24,
      hh = 0.92;
    const v = [
      -bw,
      0,
      -bd,
      bw,
      0,
      -bd,
      bw,
      0,
      bd,
      -bw,
      0,
      bd,
      -tw,
      hh,
      -td,
      tw,
      hh,
      -td,
      tw,
      hh,
      td,
      -tw,
      hh,
      td,
    ];
    const idx = [
      0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4,
      5, 6, 4, 6, 7,
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();
  const hood = new THREE.Mesh(hoodGeo, M.plaster);
  hood.position.set(2.95, 1.92, -3.34);
  hood.castShadow = true;
  hood.receiveShadow = true;
  root.add(hood);
  B(1.3, 0.1, 0.9, M.oak, 2.95, 1.88, -3.34);
  const hoodGlow = B(1.1, 0.03, 0.62, M.lead, 2.95, 1.85, -3.34);
  hoodGlow.castShadow = false;
  /* open shelves over the sink */
  [1.95, 2.4].forEach((y) => {
    B(1.9, 0.055, 0.34, M.oak, 5.0, y, -3.62);
    let x = 4.2;
    while (x < 5.75) {
      const r = rnd();
      if (r < 0.45)
        C(
          0.09,
          0.07,
          0.16,
          rnd() > 0.5 ? M.cream : M.terracotta,
          x,
          y + 0.1,
          -3.6,
          16,
        );
      else if (r < 0.75) {
        C(0.11, 0.11, 0.03, M.cream, x, y + 0.03, -3.6, 18);
        C(0.09, 0.09, 0.03, M.cream, x, y + 0.06, -3.6, 18);
      } else jar(x, y + 0.03, -3.6, 0.7, root);
      x += 0.28;
    }
  });
  /* bench dressing */
  const cb = B(0.42, 0.62, 0.035, M.oak, 0.55, 1.45, -3.72);
  cb.rotation.x = -0.14;
  C(0.11, 0.13, 0.24, M.cream, 1.4, 1.27, -3.5, 18);
  B(0.2, 0.3, 0.16, M.steel, 1.75, 1.3, -3.55);
  bowl(0.26, M.oakDark, 3.85, 1.2, -3.35);
  [
    [0, 0],
    [-0.12, 0.06],
    [0.12, 0.05],
    [0, -0.11],
  ].forEach(([dx, dz]) =>
    S(
      0.085,
      new THREE.MeshStandardMaterial({ color: 0xd9b04a, roughness: 0.55 }),
      3.85 + dx,
      1.12,
      -3.35 + dz,
    ),
  );
  plant(0.4, 1.16, -3.55, 0.6);
  C(0.1, 0.11, 0.2, M.ceramic, 5.7, 1.26, -3.45, 16);
  for (let i = 0; i < 3; i++) {
    const u = C(0.015, 0.015, 0.34, M.oakDeep, 5.66 + i * 0.04, 1.5, -3.45, 8);
    u.rotation.z = (i - 1) * 0.12;
  }
  /* rug */
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.75), M.rug);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(2.0, 0.015, 1.95);
  rug.receiveShadow = true;
  root.add(rug);

  /* ================= island / galley / L-shape ================= */
  const island = new THREE.Group();
  root.add(island);
  const stool = (x, z, parent) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    (parent || root).add(g);
    const seat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.23, 0.07, 24),
      M.rattan,
    );
    seat.position.set(0, 0.68, 0);
    seat.castShadow = true;
    g.add(seat);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.018, 8, 24),
      M.oakDark,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.62, 0);
    g.add(ring);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.34, 0.05),
      M.rattan,
    );
    back.position.set(0, 0.9, 0.22);
    back.rotation.x = 0.14;
    back.castShadow = true;
    g.add(back);
    [
      [-0.18, -0.15],
      [0.18, -0.15],
      [-0.18, 0.17],
      [0.18, 0.17],
    ].forEach(([dx, dz]) => {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.018, 0.68, 10),
        M.oakDeep,
      );
      leg.position.set(dx, 0.34, dz);
      leg.castShadow = true;
      leg.rotation.z = dx > 0 ? -0.05 : 0.05;
      g.add(leg);
    });
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8),
      M.oakDeep,
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.22, -0.15);
    g.add(bar);
    return g;
  };
  const pendant = (x, z, y = 2.2) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    root.add(g);
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 3.1 - y, 8),
      M.black,
    );
    cord.position.set(0, (3.1 + y) / 2, 0);
    g.add(cord);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: 0xfff6e6,
        roughness: 0.4,
        metalness: 0.15,
        emissive: 0xffdca8,
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    dome.position.set(0, y, 0);
    dome.scale.y = 0.85;
    dome.castShadow = true;
    g.add(dome);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff0cf }),
    );
    bulb.position.set(0, y - 0.04, 0);
    g.add(bulb);
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.06, 14),
      M.brass,
    );
    collar.position.set(0, y + 0.19, 0);
    g.add(collar);
    const light = new THREE.PointLight(0xffd7a2, 2.4, 6.5, 1.7);
    light.position.set(0, y - 0.05, 0);
    g.add(light);
    dome.userData.pendant = true;
    tapTargets.push(dome);
    pendants.push({ dome, light, bulb });
    return g;
  };

  if (layout === 0) {
    B(4.0, 1.0, 1.5, M.walnut, 1.9, 0.5, 0.95, island);
    B(4.34, 0.11, 1.88, M.stone, 1.9, 1.05, 0.95, island);
    B(4.1, 0.09, 1.62, M.oakDeep, 1.9, 0.94, 0.95, island);
    [0.72, 1.9, 3.08].forEach((x, i) => {
      B(0.94, 0.86, 0.5, M.cavity, x, 0.48, 0.62, island);
      B(0.88, 0.04, 0.44, M.oak, x, 0.44, 0.62, island);
      for (let k = 0; k < 2; k++) {
        const p = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.11, 0.14, 16),
          k ? M.steel : M.terracotta,
        );
        p.position.set(x - 0.18 + k * 0.34, 0.53, 0.6);
        p.castShadow = true;
        island.add(p);
      }
      door({
        x,
        y: 0.48,
        z: 1.72,
        w: 0.98,
        h: 0.84,
        mat: M.oak,
        hingeSide: i === 1 ? 1 : -1,
        parent: island,
      });
    });
    [0.9, 2.05, 3.2].forEach((x) => stool(x, 2.32));
    pendant(0.95, 0.95);
    pendant(1.9, 0.95);
    pendant(2.85, 0.95);
  } else if (layout === 1) {
    B(5.0, 1.0, 1.1, M.walnut, 2.7, 0.5, 1.55, island);
    B(5.24, 0.11, 1.4, M.stone, 2.7, 1.05, 1.55, island);
    [0.85, 1.9, 2.95, 4.0].forEach((x, i) => {
      B(0.92, 0.86, 0.5, M.cavity, x, 0.48, 2.02, island);
      B(0.86, 0.04, 0.44, M.oak, x, 0.44, 2.02, island);
      for (let k = 0; k < 2; k++) {
        const p = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.1, 0.15, 16),
          k ? M.steel : M.white,
        );
        p.position.set(x - 0.16 + k * 0.32, 0.54, 2.02);
        island.add(p);
      }
      door({
        x,
        y: 0.48,
        z: 2.14,
        w: 0.96,
        h: 0.84,
        mat: M.oak,
        hingeSide: i % 2 ? 1 : -1,
        parent: island,
      });
    });
    B(0.9, 0.06, 0.6, M.steel, 3.6, 1.16, 1.55, island);
    B(0.78, 0.05, 0.48, M.glassDark, 3.6, 1.14, 1.55, island);
    C(0.04, 0.05, 0.44, M.brass, 3.6, 1.4, 1.85, 14, island);
    const sp2 = C(0.03, 0.03, 0.36, M.brass, 3.6, 1.58, 1.7, 12, island);
    sp2.rotation.x = Math.PI / 2;
    stool(1.15, 2.95);
    stool(4.15, 2.95);
    pendant(1.6, 1.55);
    pendant(3.6, 1.55);
  } else {
    const pen = new THREE.Group();
    pen.position.set(5.62, 0, -1.5);
    pen.rotation.y = -Math.PI / 2;
    root.add(pen);
    B(3.5, 1.0, 1.0, M.oakDark, 0, 0.5, 0, pen);
    B(3.66, 0.11, 1.24, M.stone, 0, 1.05, 0, pen);
    [-1.15, 0, 1.15].forEach((x, i) => {
      B(1.0, 0.86, 0.5, M.cavity, x, 0.48, 0.52, pen);
      B(0.94, 0.04, 0.44, M.oak, x, 0.44, 0.52, pen);
      for (let k = 0; k < 2; k++) {
        const p = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.1, 0.14, 16),
          k ? M.white : M.terracotta,
        );
        p.position.set(x - 0.16 + k * 0.32, 0.53, 0.52);
        pen.add(p);
      }
      door({
        x,
        y: 0.48,
        z: 0.55,
        w: 1.04,
        h: 0.84,
        mat: M.oak,
        hingeSide: i % 2 ? 1 : -1,
        parent: pen,
      });
    });
    C(0.15, 0.18, 0.4, M.cream, 1.2, 1.3, 0, 18, pen);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      K.blade(
        1.2 + Math.cos(a) * 0.24,
        1.68 + rnd() * 0.2,
        Math.sin(a) * 0.24,
        0.5,
        0.5,
        a,
        0.2,
        i % 2 ? M.leafLight : M.leaf,
        pen,
      );
    }
    stool(4.1, 1.15);
    stool(4.1, 2.35);
    pendant(4.35, 0.4);
    pendant(5.05, -1.2);
    B(1.9, 0.02, 3.6, M.rug, 3.6, 0.014, 1.2);
  }

  if (layout !== 2) {
    const cx = layout === 0 ? 1.9 : 2.7;
    const cz = layout === 0 ? 0.95 : 1.55;
    C(0.14, 0.17, 0.38, M.cream, cx - 1.1, 1.32, cz, 18);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      K.blade(
        cx - 1.1 + Math.cos(a) * 0.22,
        1.72 + rnd() * 0.22,
        cz + Math.sin(a) * 0.22,
        0.5,
        0.5,
        a,
        0.2,
        i % 2 ? M.leafLight : M.leaf,
      );
    }
    bowl(0.28, M.oakDark, cx + 0.5, 1.2, cz + 0.1);
    [
      [0, 0],
      [-0.13, 0.07],
      [0.13, 0.05],
      [0, -0.12],
    ].forEach(([dx, dz]) =>
      S(
        0.1,
        new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.55 }),
        cx + 0.5 + dx,
        1.13,
        cz + 0.1 + dz,
        0.9,
        1.15,
        0.9,
      ),
    );
    C(0.1, 0.1, 0.16, M.ceramic, cx + 1.2, 1.21, cz - 0.2, 16);
  }

  return { root, pendants };
}

/* ============================================================
   React wrapper
   ============================================================ */
export default function Kitchen3D({ layout = 0, auto = true, className = "" }) {
  const host = useRef(null);
  const api = useRef({});
  const [spin, setSpin] = useState(auto);
  const [night, setNight] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  /* ---- one-time setup ---- */
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch (e) {
      setFailed(true);
      return;
    }
    const mobile = isMobile();
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2),
    );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
    scene.environmentIntensity = 0.35;

    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 90);
    camera.position.set(9.6, 7.2, 12.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.6, 1.0, -0.5);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.34;
    controls.minDistance = 9;
    controls.maxDistance = 26;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.7;
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.55;

    const hemi = new THREE.HemisphereLight(0xfff2e0, 0x9c7650, 0.38);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffeccd, 2.55);
    sun.position.set(-8, 10.5, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    sun.shadow.camera.left = -9;
    sun.shadow.camera.right = 9;
    sun.shadow.camera.top = 9;
    sun.shadow.camera.bottom = -9;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 34;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffe9d0, 0.32);
    fill.position.set(7, 6, 9);
    scene.add(fill);
    const windowLight = new THREE.PointLight(0xffe2b8, 2.8, 12, 1.6);
    windowLight.position.set(-5.4, 1.9, -0.4);
    scene.add(windowLight);

    const state = {
      interactives: [],
      tapTargets: [],
      pendants: [],
      group: null,
      night: false,
      open: false,
      visible: true,
      idle: 0,
    };
    api.current = {
      renderer,
      scene,
      camera,
      controls,
      hemi,
      sun,
      fill,
      windowLight,
      state,
      M: makeMaterials(),
      pmrem,
    };

    const frame = (animated) => {
      const st = api.current.state;
      if (!st.group) return;
      const box = new THREE.Box3(new THREE.Vector3(-6.6, 0, -4.05), new THREE.Vector3(6.6, 3.25, 2.15));
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const fov = (camera.fov * Math.PI) / 180;
      const fitH = size.y / (2 * Math.tan(fov / 2));
      const fitW =
        size.x / (2 * Math.tan(fov / 2) * Math.max(camera.aspect, 0.4));
      const fitD =
        size.z / (2 * Math.tan(fov / 2) * Math.max(camera.aspect, 0.4));
      const dist = Math.max(fitH, fitW, fitD) * 0.98 + 1.2;
      const dir = new THREE.Vector3(0.5, 0.76, 0.72).normalize();
      const goal = center.clone().add(dir.multiplyScalar(dist));
      controls.target.copy(center).setY(center.y * 0.92);
      if (animated) {
        camera.position.lerp(goal, 1);
      } else {
        camera.position.copy(goal);
      }
      camera.updateProjectionMatrix();
      controls.update();
    };
    const fit = () => {
      const w = el.clientWidth || 1,
        h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      frame(false);
    };
    api.current.frame = frame;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();

    const io = new IntersectionObserver(
      (e) => {
        state.visible = e[0].isIntersecting;
      },
      { threshold: 0.02 },
    );
    io.observe(el);
    const onVis = () => {
      state.visible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVis);

    /* ---- tap to open a cabinet, tap a pendant for evening light ---- */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down = null;
    const onDown = (e) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      state.idle = 0;
    };
    const onUp = (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 500;
      down = null;
      state.idle = 0;
      if (moved > 8 || !quick) return;
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(state.tapTargets, false)[0];
      if (!hit) return;
      if (hit.object.userData.pendant) {
        setNight((n) => !n);
        return;
      }
      const rec = hit.object.userData.rec;
      if (rec) {
        rec.target = Math.abs(rec.target) > 0.001 ? 0 : rec.open;
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    let hoverOn = false;
    if (window.matchMedia("(hover: hover)").matches) {
      hoverOn = true;
      let last = 0;
      const onMove = (e) => {
        const now = performance.now();
        if (now - last < 90) return;
        last = now;
        const r = renderer.domElement.getBoundingClientRect();
        ndc.set(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1,
        );
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(state.tapTargets, false)[0];
        renderer.domElement.style.cursor = hit ? "pointer" : "grab";
      };
      renderer.domElement.addEventListener("pointermove", onMove);
      api.current.cleanupHover = () =>
        renderer.domElement.removeEventListener("pointermove", onMove);
    }

    /* ---- render loop: only draws when the section is on screen ---- */
    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const st = api.current.state;
      if (!st.visible) return;
      st.idle += dt;
      controls.autoRotate = st.spin && st.idle > 2.2;
      controls.update();
      for (const rec of st.interactives) {
        const k = rec.kind === "oven" ? 0.14 : 0.16;
        rec.cur += (rec.target - rec.cur) * Math.min(1, k * (dt * 60));
        if (Math.abs(rec.target - rec.cur) < 0.0008) rec.cur = rec.target;
        if (rec.axis === "z") rec.pivot.position.z = rec.base + rec.cur;
        else rec.pivot.rotation[rec.axis] = rec.cur;
        if (rec.kind === "oven" && st.ovenGlowMat) {
          const q = Math.abs(rec.cur / rec.open);
          st.ovenGlowMat.emissiveIntensity = 0.12 + 2.4 * q;
        }
      }
      const t = clock.elapsedTime;
      st.pendants.forEach((p, i) => {
        p.light.intensity = st.night
          ? 9 + Math.sin(t * 1.6 + i) * 0.35
          : 2.3 + Math.sin(t * 1.6 + i) * 0.12;
      });
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      api.current.cleanupHover?.();
      controls.dispose();
      if (state.group) disposeGroup(state.group);
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          const mm = [].concat(o.material || []);
          mm.forEach((m) => {
            m.map?.dispose();
            m.dispose();
          });
        }
      });
      scene.environment?.dispose?.();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el)
        el.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- build / rebuild the room ---- */
  useEffect(() => {
    const a = api.current;
    if (!a.scene) return;
    const st = a.state;
    if (st.group) {
      a.scene.remove(st.group);
      disposeGroup(st.group);
    }
    st.interactives = [];
    st.tapTargets = [];
    st.pendants = [];
    const { root, pendants } = buildRoom(
      a.M,
      layout,
      st.interactives,
      st.tapTargets,
      { mobile: isMobile() },
    );
    root.name = "room";
    root.scale.setScalar(0.001);
    a.scene.add(root);
    st.group = root;
    st.pendants = pendants;
    st.ovenGlowMat = (() => {
      let found = null;
      root.traverse((o) => {
        if (
          o.isMesh &&
          o.material?.emissive &&
          o.material.emissive.getHex() === 0xff8a2a
        )
          found = o.material;
      });
      return found;
    })();
    st.spin = spin;
    api.current.frame?.(false);
    // gentle entrance
    let t = 0;
    const grow = () => {
      t += 0.045;
      const e = 1 - Math.pow(1 - Math.min(t, 1), 3);
      root.scale.setScalar(0.94 + 0.06 * e);
      if (t < 1) requestAnimationFrame(grow);
    };
    grow();
    applyLighting(a, night, st);
    if (open)
      st.interactives.forEach((r, i) =>
        setTimeout(() => {
          r.target = r.open;
        }, 90 * i),
      );
  }, [layout]);

  /* ---- controls from the HUD ---- */
  useEffect(() => {
    const a = api.current;
    if (!a.state) return;
    a.state.spin = spin;
    if (a.controls) a.controls.autoRotate = spin;
  }, [spin]);

  useEffect(() => {
    const a = api.current;
    if (!a.state) return;
    a.state.night = night;
    applyLighting(a, night, a.state);
  }, [night]);

  useEffect(() => {
    const a = api.current;
    if (!a.state) return;
    a.state.open = open;
    a.state.interactives.forEach((r, i) =>
      setTimeout(() => {
        r.target = open ? r.open : 0;
      }, 70 * i),
    );
  }, [open]);

  if (failed)
    return (
      <div className={`k3 k3--fail ${className}`}>
        <p>
          Your browser can&apos;t show the 3D kitchen. Call us and we&apos;ll
          bring the plans to you.
        </p>
      </div>
    );

  return (
    <div className={`k3wrap ${className}`}>
      <div
        ref={host}
        className="k3"
        aria-label="Interactive 3D kitchen — drag to rotate, tap a cabinet to open it"
      />
      <div className="k3hud">
        <button
          className={spin ? "on" : ""}
          onClick={() => setSpin((v) => !v)}
          aria-pressed={spin}
        >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path
              d="M13.2 8a5.2 5.2 0 1 1-1.6-3.7M13.4 1.9v3.2h-3.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Auto
        </button>
        <button
          className={open ? "on" : ""}
          onClick={() => setOpen((v) => !v)}
          aria-pressed={open}
        >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path
              d="M2.2 13.6V6.2A2.4 2.4 0 0 1 4.6 3.8h6.8a2.4 2.4 0 0 1 2.4 2.4v7.4M6.1 13.6V9.2h3.8v4.4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          </svg>
          Cabinets
        </button>
        <button
          className={night ? "on" : ""}
          onClick={() => setNight((v) => !v)}
          aria-pressed={night}
        >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path
              d="M9.6 2.4a5.4 5.4 0 1 0 4 9.1 5.9 5.9 0 0 1-4-9.1Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
          </svg>
          Evening
        </button>
      </div>
    </div>
  );
}

function applyLighting(a, night, st) {
  if (!a.hemi) return;
  a.hemi.intensity = night ? 0.12 : 0.38;
  if (a.scene) a.scene.environmentIntensity = night ? 0.04 : 0.35;
  if (a.renderer) a.renderer.toneMappingExposure = night ? 0.9 : 1.0;
  a.sun.intensity = night ? 0.18 : 2.55;
  a.fill.intensity = night ? 0.07 : 0.32;
  a.windowLight.intensity = night ? 0.45 : 2.8;
  st.pendants.forEach((p) => {
    p.dome.material.emissiveIntensity = night ? 2.6 : 0.45;
    p.bulb.material.color.set(night ? 0xfff4dc : 0xfff0cf);
  });
  const garden = a.scene?.getObjectByName("gardenView");
  if (garden?.material) garden.material.emissiveIntensity = night ? 0.05 : 0.42;
}

function disposeGroup(g) {
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose();
    const mm = [].concat(o.material || []);
    mm.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
  });
}

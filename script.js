const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

/* 1. Split the headline into words for the reveal */
document.querySelectorAll("[data-split]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(" ");
});

/* 2. Loader */
const loader = document.getElementById("loader");
const fill = document.getElementById("loaderFill");
let started = false;
function start() {
    if (started) return;
    started = true;
    loader.classList.add("done");
    document.body.classList.add("ready");
    setTimeout(() => loader.remove(), 900);
}
if (reduceMotion) start();
else {
    const t0 = performance.now();
    (function tick(now) {
        const p = clamp((now - t0) / 1000);
        fill.style.transform = `scaleX(${p})`;
        if (p < 1) requestAnimationFrame(tick); else setTimeout(start, 120);
    })(t0);
    setTimeout(start, 2500); // safety: never get stuck
}

/* 3. Navigation: menu, scrolled state, active link, progress bar */
const nav = document.getElementById("nav");
const menu = document.getElementById("menu");
const menuBtn = document.getElementById("menuBtn");
function setMenu(open) {
    menu.classList.toggle("open", open);
    document.body.classList.toggle("lock", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
window.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
window.addEventListener("resize", () => { if (window.innerWidth > 860) setMenu(false); });

const bar = document.getElementById("progress");
let scrollP = 0; // 0 at the top, 1 after one screen of scrolling
function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    nav.classList.toggle("scrolled", window.scrollY > 24);
    scrollP = clamp(window.scrollY / Math.max(window.innerHeight * 0.9, 1));
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const navLinks = document.querySelectorAll(".navLink");
const sectionWatcher = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
        if (en.isIntersecting) navLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + en.target.id));
    });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("#about, #skills, #work, #process, #contact").forEach((s) => sectionWatcher.observe(s));

/* 4. Soft light that follows the mouse */
const spot = document.getElementById("spot");
window.addEventListener("mousemove", (e) => {
    spot.style.setProperty("--x", e.clientX + "px");
    spot.style.setProperty("--y", e.clientY + "px");
}, { passive: true });

/* 5. Reveal on scroll */
const revealer = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); revealer.unobserve(en.target); } });
}, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
document.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 70 + "ms";
    revealer.observe(el);
});

/* 6. Count-up numbers */
const countObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target, end = Number(el.dataset.count);
        countObs.unobserve(el);
        if (reduceMotion) return;
        const t0 = performance.now();
        (function step(now) {
            const p = clamp((now - t0) / 1400);
            el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(step);
        })(t0);
    });
}, { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => countObs.observe(el));

/* 7. FAQ accordion */
document.querySelectorAll(".acc-head").forEach((head) => {
    head.addEventListener("click", () => {
        const acc = head.closest(".acc");
        const open = !acc.classList.contains("open");
        acc.classList.toggle("open", open);
        head.setAttribute("aria-expanded", String(open));
    });
});

/* 8. Gentle tilt on the project previews */
if (window.matchMedia("(hover: hover)").matches && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach((f) => {
        f.addEventListener("mousemove", (e) => {
            const r = f.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
            f.style.transform = `perspective(1100px) rotateX(${-y * 5}deg) rotateY(${x * 7}deg)`;
        });
        f.addEventListener("mouseleave", () => { f.style.transform = ""; });
    });
}

/* 9. Contact form (sends to your Gmail) */
const form = document.getElementById("contactForm");
const statusText = document.getElementById("formStatus");
const sendBtn = document.getElementById("sendBtn");
form.addEventListener("submit", async (event) => {
    event.preventDefault();
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
    statusText.className = "";
    try {
        const response = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error("failed");
        statusText.textContent = "Thank you. Your message was sent.";
        statusText.className = "ok";
        form.reset();
    } catch (error) {
        statusText.textContent = "The message could not be sent. Please email me directly or try again.";
        statusText.className = "error";
    }
    sendBtn.disabled = false;
    sendBtn.textContent = "Send message";
});
document.getElementById("year").textContent = new Date().getFullYear();

/* 10. Hero 3D: "The Stack", four machined layers lit by a studio environment */
const canvas = document.getElementById("scene");
const stage = document.getElementById("stage");
let renderer = null;
try { if (window.THREE) renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch (e) { renderer = null; }

if (!renderer) {
    canvas.remove();
} else {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const C = (hex) => new THREE.Color(hex).convertSRGBToLinear(); // colours as we see them on screen
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x08090b, 12, 26);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const CAM = new THREE.Vector3(0, 6.6, 9.2);
    camera.position.copy(CAM);
    const target = new THREE.Vector3(0, 0, 0);

    /* Studio lighting: a small scene of bright panels turned into reflections */
    function makeEnvironment() {
        const env = new THREE.Scene();
        env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.015, 0.016, 0.02), side: THREE.BackSide })));
        const panel = (w, h, color, x, y, z) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
            m.position.set(x, y, z);
            m.lookAt(0, 0, 0);
            env.add(m);
        };
        panel(14, 6, new THREE.Color(5.5, 5.5, 5.8), -6, 11, 7);      // large soft key light
        panel(2.5, 16, new THREE.Color(4.5, 4.5, 4.8), 13, 2, 3);      // tall strip on the right
        panel(12, 3, new THREE.Color(3.2, 0.9, 0.45), -11, -3, 6); // warm vermilion bounce, low left
        panel(18, 5, new THREE.Color(1.1, 1.25, 1.7), 0, 5, -14);  // cool fill behind
        return env;
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(makeEnvironment(), 0.03).texture;
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xffffff, 0.55);
    key.position.set(-4, 8, 6);
    scene.add(key);
    const underglow = new THREE.PointLight(0xff5a36, 1.6, 14);
    underglow.position.set(0, -3.5, 1);
    scene.add(underglow);

    /* Slab geometry: rounded rectangle, extruded with a real bevel so edges catch light */
    function slabGeometry(w, d, t, r) {
        const s = new THREE.Shape();
        const x = -w / 2, y = -d / 2;
        s.moveTo(x + r, y);
        s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
        s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
        s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
        s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
        const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 5, curveSegments: 18 });
        g.center();
        g.rotateX(-Math.PI / 2);
        return g;
    }
    const W = 3.6, D = 2.3, T = 0.2;
    const geo = slabGeometry(W, D, T, 0.24);
    const topY = (T + 0.07) / 2 + 0.004;

    const mats = [
        new THREE.MeshPhysicalMaterial({ color: C(0xff4a22), metalness: 0.35, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
        new THREE.MeshStandardMaterial({ color: C(0xc9ccd3), metalness: 1, roughness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: C(0x2b2e34), metalness: 0.9, roughness: 0.36 }),
        new THREE.MeshPhysicalMaterial({ color: C(0x0c0d10), metalness: 0.6, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 })
    ];

    /* Engraved artwork drawn on each top face */
    function rr(g, x, y, w, h, r) {
        g.beginPath();
        g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    }
    function artwork(kind, title, sub, ink, accent) {
        const c = document.createElement("canvas");
        c.width = 1024; c.height = 656;
        const g = c.getContext("2d");
        const mono = "600 46px ui-monospace, Menlo, Consolas, monospace";
        g.fillStyle = ink; g.font = mono; g.textBaseline = "top";
        g.fillText(title, 60, 56);
        g.globalAlpha = 0.7; g.font = "400 29px ui-monospace, Menlo, Consolas, monospace";
        g.fillText(sub, 60, 120);
        g.globalAlpha = 1;
        g.strokeStyle = ink; g.lineWidth = 3; g.lineCap = "round";
        if (kind === "ui") {
            [0, 1, 2].forEach((i) => { rr(g, 60 + i * 300, 200, 270, 190, 18); g.stroke(); g.fillStyle = ink; g.globalAlpha = 0.35; g.fillRect(84 + i * 300, 226, 120, 14); g.fillRect(84 + i * 300, 258, 190, 10); g.globalAlpha = 1; });
            rr(g, 60, 440, 200, 64, 14); g.fillStyle = ink; g.fill();
            g.fillStyle = accent; g.fillRect(300, 470, 300, 10);
        } else if (kind === "api") {
            g.font = "500 31px ui-monospace, Menlo, Consolas, monospace";
            [["GET", "/api/auth/me", "200"], ["POST", "/api/chat", "201"], ["GET", "/api/notices", "200"], ["PUT", "/api/profile", "200"]].forEach(([m, p, s], i) => {
                const y = 205 + i * 92;
                g.fillStyle = accent; g.fillText(m, 60, y);
                g.fillStyle = ink; g.fillText(p, 190, y);
                g.globalAlpha = 0.65; g.fillText(s, 800, y); g.globalAlpha = 1;
                g.globalAlpha = 0.22; g.beginPath(); g.moveTo(60, y + 58); g.lineTo(960, y + 58); g.stroke(); g.globalAlpha = 1;
            });
        } else if (kind === "db") {
            [0, 1, 2].forEach((i) => {
                const cx = 200 + i * 300, cy = 340;
                g.beginPath(); g.ellipse(cx, cy - 70, 100, 34, 0, 0, Math.PI * 2); g.stroke();
                g.beginPath(); g.moveTo(cx - 100, cy - 70); g.lineTo(cx - 100, cy + 70); g.ellipse(cx, cy + 70, 100, 34, 0, Math.PI, 0, true); g.lineTo(cx + 100, cy - 70); g.stroke();
                g.beginPath(); g.ellipse(cx, cy, 100, 34, 0, 0, Math.PI); g.stroke();
            });
            g.fillStyle = accent; g.fillRect(60, 520, 140, 10);
        } else {
            const pts = [[150, 330], [330, 230], [330, 440], [540, 330], [740, 240], [740, 430], [900, 340]];
            const links = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [1, 2]];
            g.globalAlpha = 0.55;
            links.forEach(([a, b]) => { g.beginPath(); g.moveTo(pts[a][0], pts[a][1]); g.lineTo(pts[b][0], pts[b][1]); g.stroke(); });
            g.globalAlpha = 1;
            pts.forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, i === 3 ? 26 : 16, 0, Math.PI * 2); g.fillStyle = i === 3 ? accent : ink; g.fill(); });
        }
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return tex;
    }
    const layers = [
        { kind: "ui", title: "Interface", sub: "React.js, Vite, Tailwind CSS", ink: "#14100e", accent: "#ffffff", rot: -0.1, dx: 0.1 },
        { kind: "api", title: "API", sub: "Node.js, Express.js, JWT", ink: "#15171b", accent: "#d63a17", rot: 0.09, dx: -0.14 },
        { kind: "db", title: "Database", sub: "MongoDB, Cloudinary", ink: "#e9e8e4", accent: "#ff5a36", rot: -0.06, dx: 0.12 },
        { kind: "ai", title: "AI", sub: "Google Gemini API", ink: "#e9e8e4", accent: "#ff5a36", rot: 0.12, dx: -0.1 }
    ];

    const tower = new THREE.Group();
    scene.add(tower);
    const slabs = layers.map((L, i) => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(geo, mats[i]));
        const label = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.92, D * 0.92 * 0.82 * 1.22), new THREE.MeshBasicMaterial({ map: artwork(L.kind, L.title, L.sub, L.ink, L.accent), transparent: true, depthWrite: false, toneMapped: false }));
        label.rotation.x = -Math.PI / 2;
        label.position.y = topY;
        g.add(label);
        g.rotation.y = L.rot;
        tower.add(g);
        return g;
    });

    /* thin blueprint lines joining the corners of neighbouring layers */
    const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => new THREE.Vector3(sx * (W / 2 - 0.3), 0, sz * (D / 2 - 0.3)));
    const lineGeo = new THREE.BufferGeometry();
    const linePos = new Float32Array((slabs.length - 1) * 4 * 6);
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    tower.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x8ea0bd, transparent: true, opacity: 0.45 })));

    /* ground: faint technical grid and a warm pool of light */
    const grid = new THREE.GridHelper(22, 44, 0x2a2e36, 0x171a20);
    grid.position.y = -3.9;
    grid.material.transparent = true; grid.material.opacity = 0.45;
    scene.add(grid);
    const gc = document.createElement("canvas"); gc.width = gc.height = 256;
    const gg = gc.getContext("2d");
    const grad = gg.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,90,54,0.28)"); grad.addColorStop(1, "rgba(255,90,54,0)");
    gg.fillStyle = grad; gg.fillRect(0, 0, 256, 256);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -3.88;
    scene.add(glow);

    function resize() {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.5 : 2));
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        camera.aspect = window.innerWidth / window.innerHeight;
    }
    window.addEventListener("resize", resize);
    resize();

    let mx = 0, my = 0, t = 0, vx = 0, vy = 0;
    window.addEventListener("mousemove", (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });
    const tmp = new THREE.Vector3();

    function frame() {
        requestAnimationFrame(frame);
        const w = window.innerWidth, h = window.innerHeight;
        const r = stage.getBoundingClientRect();
        const alpha = clamp(r.bottom / (h * 0.5)) * clamp((h - r.top) / (h * 0.3));
        canvas.style.opacity = alpha;
        if (alpha <= 0.01 || document.hidden) return;
        if (!reduceMotion) t += 0.012;

        // place the 3D scene exactly inside the stage box on the page
        const fx = (r.left + r.width / 2) / w, fy = (r.top + r.height / 2) / h;
        camera.setViewOffset(w, h, (0.5 - fx) * w, (0.5 - fy) * h, w, h);
        const dist = CAM.length();
        const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
        const sW = ((r.width * 0.98) / w) * (visH * camera.aspect) / 4.7;
        const sH = ((r.height * 0.96) / h) * visH / 5.9;
        tower.scale.setScalar(Math.min(sW, sH));

        // the layers drift apart as you scroll, and the stack turns with your mouse
        const gap = 0.92 + scrollP * 0.8;
        vx += ((mx * 0.8) - vx) * 0.05;
        vy += ((my * 0.35) - vy) * 0.05;
        tower.rotation.y = -0.5 + Math.sin(t * 0.5) * 0.14 + vx + scrollP * 0.7;
        tower.rotation.x = vy * 0.5;
        slabs.forEach((s, i) => {
            s.position.y = ((slabs.length - 1) / 2 - i) * gap + Math.sin(t * 1.1 + i * 1.3) * 0.045;
            s.position.x = layers[i].dx;
        });
        let n = 0;
        for (let i = 0; i < slabs.length - 1; i++) {
            corners.forEach((c) => {
                [i, i + 1].forEach((k) => {
                    tmp.copy(c).applyAxisAngle(THREE.Object3D.DefaultUp, layers[k].rot);
                    linePos[n++] = tmp.x + layers[k].dx; linePos[n++] = slabs[k].position.y; linePos[n++] = tmp.z;
                });
            });
        }
        lineGeo.attributes.position.needsUpdate = true;
        underglow.intensity = 1.4 + Math.sin(t) * 0.2;

        camera.position.set(CAM.x + mx * 0.6, CAM.y - my * 0.4, CAM.z);
        camera.lookAt(target);
        renderer.render(scene, camera);
    }
    frame();
}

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
const hero = document.getElementById("top");
let heroP = 0;
function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    nav.classList.toggle("scrolled", window.scrollY > 24);
    heroP = clamp(window.scrollY / Math.max(hero.offsetHeight, 1));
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

/* 8. Gentle 3D tilt on the project previews */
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

/* 10. Hero 3D: a network of connected nodes with data signals moving along it */
const canvas = document.getElementById("scene");
let renderer = null;
try { if (window.THREE) renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { renderer = null; }

if (!renderer) {
    canvas.remove();
} else {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 10;
    const halfH = Math.tan(THREE.MathUtils.degToRad(22.5)) * 10;
    const R = 1.6;
    const small = window.innerWidth < 700;

    function dot() {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g = c.getContext("2d");
        g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
        return new THREE.CanvasTexture(c);
    }
    const dotTex = dot();

    // nodes on a sphere (golden-angle spiral)
    const N = small ? 170 : 260;
    const nodes = [];
    for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i;
        const k = R * (0.97 + Math.random() * 0.06);
        nodes.push(new THREE.Vector3(Math.cos(th) * r * k, y * k, Math.sin(th) * r * k));
    }
    // connect each node to its 3 nearest neighbours
    const edges = [], seen = new Set();
    nodes.forEach((a, i) => {
        const near = nodes.map((b, j) => [j, a.distanceToSquared(b)]).filter((x) => x[0] !== i).sort((p, q) => p[1] - q[1]).slice(0, 3);
        near.forEach(([j]) => { const key = i < j ? i + "-" + j : j + "-" + i; if (!seen.has(key)) { seen.add(key); edges.push([i, j]); } });
    });
    const globe = new THREE.Group();
    scene.add(globe);

    const linePos = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], e) => { nodes[a].toArray(linePos, e * 6); nodes[b].toArray(linePos, e * 6 + 3); });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x6f8fc7, transparent: true, opacity: 0.32 });
    globe.add(new THREE.LineSegments(lg, lineMat));

    const np = new Float32Array(N * 3);
    nodes.forEach((v, i) => v.toArray(np, i * 3));
    const ng = new THREE.BufferGeometry();
    ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
    globe.add(new THREE.Points(ng, new THREE.PointsMaterial({ color: 0xb9c6de, size: 0.06, map: dotTex, transparent: true, alphaTest: 0.2, depthWrite: false })));

    const hubIdx = Array.from({ length: 14 }, () => Math.floor(Math.random() * N));
    const hp = new Float32Array(hubIdx.length * 3);
    hubIdx.forEach((n, i) => nodes[n].toArray(hp, i * 3));
    const hg = new THREE.BufferGeometry();
    hg.setAttribute("position", new THREE.BufferAttribute(hp, 3));
    globe.add(new THREE.Points(hg, new THREE.PointsMaterial({ color: 0xc9a96a, size: 0.14, map: dotTex, transparent: true, alphaTest: 0.2, depthWrite: false })));

    // signals travelling along the connections
    const SIG = 9;
    const sigData = Array.from({ length: SIG }, () => ({ e: Math.floor(Math.random() * edges.length), t: Math.random(), s: 0.004 + Math.random() * 0.006 }));
    const sp = new Float32Array(SIG * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    globe.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.11, map: dotTex, transparent: true, alphaTest: 0.2, depthWrite: false })));

    // thin orbit rings
    const rings = new THREE.Group();
    [2.25, 2.7].forEach((rad, k) => {
        const pts = [];
        for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad)); }
        const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: k ? 0xc9a96a : 0x6f8fc7, transparent: true, opacity: 0.16 }));
        ring.rotation.x = 1.1 + k * 0.5; ring.rotation.z = k * 0.6;
        rings.add(ring);
    });
    globe.add(rings);

    // faint dust far behind
    const dp = new Float32Array((small ? 200 : 520) * 3);
    for (let i = 0; i < dp.length; i += 3) { dp[i] = (Math.random() - 0.5) * 26; dp[i + 1] = (Math.random() - 0.5) * 16; dp[i + 2] = -2 - Math.random() * 8; }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
    scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x8d95a3, size: 0.025, transparent: true, opacity: 0.5 })));

    function resize() {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.5 : 2));
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    resize();

    let mx = 0, my = 0, t = 0;
    window.addEventListener("mousemove", (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });

    function frame() {
        requestAnimationFrame(frame);
        const alpha = clamp(1 - heroP * 1.15);
        canvas.style.opacity = alpha;
        if (alpha <= 0 || document.hidden) return;
        if (!reduceMotion) t += 0.0016;

        const w = window.innerWidth, h = window.innerHeight, narrow = w < 1000;
        const fx = narrow ? 0.5 : 0.74, fy = narrow ? 0.68 : 0.5;
        const upp = (2 * halfH) / h;
        const px = narrow ? Math.min(w * 0.86, h * 0.46) : Math.min(w * 0.44, h * 0.8);
        globe.position.set((fx * 2 - 1) * halfH * camera.aspect, -(fy * 2 - 1) * halfH + heroP * 1.2, 0);
        globe.scale.setScalar(((px * upp) / (R * 2.2)) * (1 + heroP * 0.25));

        globe.rotation.y += ((t * 60 + heroP * 1.6 + mx * 0.7) - globe.rotation.y) * 0.05;
        globe.rotation.x += ((0.25 + heroP * 0.5 + my * 0.4) - globe.rotation.x) * 0.05;
        rings.rotation.y += reduceMotion ? 0 : 0.0016;
        lineMat.opacity = 0.26 + Math.sin(t * 40) * 0.06;

        sigData.forEach((s, i) => {
            if (!reduceMotion) s.t += s.s;
            if (s.t >= 1) { s.t = 0; s.e = Math.floor(Math.random() * edges.length); }
            const [a, b] = edges[s.e];
            sp[i * 3] = nodes[a].x + (nodes[b].x - nodes[a].x) * s.t;
            sp[i * 3 + 1] = nodes[a].y + (nodes[b].y - nodes[a].y) * s.t;
            sp[i * 3 + 2] = nodes[a].z + (nodes[b].z - nodes[a].z) * s.t;
        });
        sg.attributes.position.needsUpdate = true;
        renderer.render(scene, camera);
    }
    frame();
}

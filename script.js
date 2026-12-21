const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 1. Loader (counts to 100, then slides away) ---------- */
const loader = document.getElementById("loader");
const countEl = document.getElementById("count");
let loaderGone = false;
function hideLoader() {
    if (loaderGone) return;
    loaderGone = true;
    loader.classList.add("done");
    setTimeout(() => loader.remove(), 900);
}
if (reduceMotion) {
    hideLoader();
} else {
    const start = performance.now();
    (function tick(now) {
        const p = Math.min((now - start) / 900, 1);
        countEl.textContent = Math.round(p * 100);
        if (p < 1) requestAnimationFrame(tick); else setTimeout(hideLoader, 150);
    })(start);
    setTimeout(hideLoader, 2500); // safety: never get stuck
}

/* ---------- 2. Mobile menu ---------- */
const menu = document.getElementById("menu");
const menuBtn = document.getElementById("menuBtn");
function setMenu(open) {
    menu.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

/* ---------- 3. The 3D tech stack (Three.js) ---------- */
const stage = document.getElementById("stage");
const canvas = document.getElementById("scene");
let renderer = null;
try { if (window.THREE) renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { renderer = null; }

if (!renderer) {
    stage.querySelector(".stage-hint").textContent = "3D is not supported on this device";
} else {
    const INK = "#14122b";
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const sun = new THREE.DirectionalLight(0xffffff, 0.7);
    sun.position.set(4, 8, 6);
    scene.add(sun);

    const tower = new THREE.Group();
    scene.add(tower);

    const layers = [
        ["React.js", "#ffd23f"],
        ["Node + Express", "#cfc4ff"],
        ["MongoDB", "#ff6b57"],
        ["Gemini AI + JWT", "#ffffff"]
    ];
    const H = 0.62, W = 3.2, GAP = 0.14;

    function sideMaterial(label, color) {
        const c = document.createElement("canvas");
        c.width = 1024; c.height = 200;
        const g = c.getContext("2d");
        g.fillStyle = color;
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = INK;
        g.font = "800 112px Arial, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(label, c.width / 2, c.height / 2 + 6);
        return new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) });
    }

    const slabs = layers.map(([label, color], i) => {
        const flat = new THREE.MeshLambertMaterial({ color });
        const side = sideMaterial(label, color);
        const geo = new THREE.BoxGeometry(W, H, W);
        const mesh = new THREE.Mesh(geo, [side, side, flat, flat, side, side]);
        mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x14122b })));
        const baseY = ((layers.length - 1) / 2 - i) * (H + GAP);
        mesh.userData.baseY = baseY;
        mesh.position.y = baseY;
        tower.add(mesh);
        return mesh;
    });

    // playful floating shapes
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.2, 16, 40), new THREE.MeshLambertMaterial({ color: 0xffd23f }));
    ring.position.set(-3, 1.8, 0.5);
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ color: 0xff6b57 }));
    gem.position.set(3, -1.6, 0.8);
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshLambertMaterial({ color: 0xcfc4ff }));
    cube.position.set(2.8, 2.2, -0.5);
    scene.add(ring, gem, cube);

    function resize() {
        const w = stage.clientWidth, h = stage.clientHeight;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // pull the camera back on narrow stages so the whole tower always fits
        camera.position.set(0, 3.4, Math.max(15, 15 * (1.15 / camera.aspect)));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(stage);
    resize();

    let mx = 0, my = 0, visible = true;
    stage.addEventListener("mousemove", (e) => {
        const r = stage.getBoundingClientRect();
        mx = (e.clientX - r.left) / r.width - 0.5;
        my = (e.clientY - r.top) / r.height - 0.5;
    });
    stage.addEventListener("mouseleave", () => { mx = 0; my = 0; });
    new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(stage);

    let spin = 0;
    function frame() {
        requestAnimationFrame(frame);
        if (!visible) return;
        if (!reduceMotion) spin += 0.006;
        // scroll explodes the stack apart, then it closes again when you scroll back
        const p = Math.min(Math.max(window.scrollY / (window.innerHeight * 0.8), 0), 1);
        slabs.forEach((s, i) => { s.position.y = s.userData.baseY * (1 + p * 0.9); });
        tower.rotation.y += ((spin + mx * 1.4) - tower.rotation.y) * 0.08;
        tower.rotation.x += (my * 0.3 - tower.rotation.x) * 0.08;
        ring.rotation.x += 0.012; ring.rotation.y += 0.008;
        gem.rotation.y += 0.015; gem.rotation.x += 0.01;
        cube.rotation.x += 0.01; cube.rotation.z += 0.012;
        renderer.render(scene, camera);
    }
    frame();
}

/* ---------- 4. Project cards rise into view ---------- */
const revealer = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revealer.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => revealer.observe(el));

/* ---------- 5. Contact form (sends to your Gmail) ---------- */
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
        statusText.textContent = "Thanks! Your message was sent.";
        statusText.className = "ok";
        form.reset();
    } catch (error) {
        statusText.textContent = "Message not sent. Please email me directly or try again.";
        statusText.className = "error";
    }
    sendBtn.disabled = false;
    sendBtn.textContent = "Send message";
});

/* ---------- 6. Nav highlight and footer year ---------- */
const navLinks = document.querySelectorAll(".navLink:not(.cta)");
const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) navLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + entry.target.id));
    });
}, { rootMargin: "-40% 0px -55% 0px" });
document.querySelectorAll("#about, #skills, #projects").forEach((s) => watcher.observe(s));
document.getElementById("year").textContent = new Date().getFullYear();

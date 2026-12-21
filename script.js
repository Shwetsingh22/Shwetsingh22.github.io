const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
let motionPaused = reduceMotion;

/* 1. Loader */
const loader = document.getElementById("loader");
const countEl = document.getElementById("count");
let loaderGone = false;
function hideLoader() {
    if (loaderGone) return;
    loaderGone = true;
    loader.classList.add("done");
    setTimeout(() => loader.remove(), 900);
}
if (reduceMotion) hideLoader();
else {
    const t0 = performance.now();
    (function tick(now) {
        const p = clamp((now - t0) / 900);
        countEl.textContent = Math.round(p * 100);
        if (p < 1) requestAnimationFrame(tick); else setTimeout(hideLoader, 150);
    })(t0);
    setTimeout(hideLoader, 2500);
}

/* 2. Menu overlay and pause-motion button */
const menu = document.getElementById("menu");
const menuBtn = document.getElementById("menuBtn");
function setMenu(open) {
    menu.classList.toggle("open", open);
    document.body.classList.toggle("lock", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.firstElementChild.textContent = open ? "Close" : "Menu";
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
window.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

const motionBtn = document.getElementById("motionBtn");
function setMotion(paused) {
    motionPaused = paused;
    document.body.classList.toggle("paused", paused);
    motionBtn.setAttribute("aria-pressed", String(paused));
    motionBtn.innerHTML = paused ? '<i class="fa-solid fa-play"></i> <span>Resume motion</span>' : '<i class="fa-solid fa-pause"></i> <span>Pause motion</span>';
}
motionBtn.addEventListener("click", () => setMotion(!motionPaused));
if (reduceMotion) setMotion(true);

/* 3. Scroll progress, hero story, 3D */
const hero = document.getElementById("top");
const intro = document.getElementById("intro");
const story = document.getElementById("story");
const storyItems = story.querySelectorAll("li");
const bar = document.getElementById("progress");
const canvas = document.getElementById("scene");

let renderer = null;
try { if (window.THREE) renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { renderer = null; }

let heroP = 0; // 0 at the top of the hero, 1 when you leave it
function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    const range = Math.max(hero.offsetHeight - window.innerHeight, 1);
    heroP = clamp(window.scrollY / range);
    const introO = clamp(1 - heroP * 2.4);
    const storyO = clamp((heroP - 0.4) * 3) * clamp((1 - heroP) * 6 + 0.2);
    intro.style.opacity = introO;
    intro.style.pointerEvents = introO < 0.3 ? "none" : "auto";
    intro.style.visibility = introO <= 0 ? "hidden" : "visible";
    story.style.opacity = storyO;
    storyItems.forEach((li, i) => li.style.setProperty("--o", clamp((heroP - (0.42 + i * 0.1)) * 8) * 0.8 + 0.2));
}
window.addEventListener("scroll", readScroll, { passive: true });
window.addEventListener("resize", readScroll);
readScroll();

if (renderer) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 10;
    const halfH = Math.tan(THREE.MathUtils.degToRad(22.5)) * 10;
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const l1 = new THREE.PointLight(0x7c6cff, 2.4, 40); l1.position.set(5, 4, 6);
    const l2 = new THREE.PointLight(0xffd23f, 2.0, 40); l2.position.set(-5, -3, 5);
    scene.add(l1, l2);

    const knotMat = new THREE.MeshStandardMaterial({ color: 0x7c6cff, metalness: 0.55, roughness: 0.28 });
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.34, 220, 30, 2, 3), knotMat);
    const wire = new THREE.Mesh(new THREE.TorusKnotGeometry(1.0, 0.345, 90, 12, 2, 3), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.1 }));
    const rig = new THREE.Group();
    rig.add(knot, wire);
    scene.add(rig);

    const orbiters = [0xffd23f, 0xff6b57, 0xcfc4ff, 0x57e39b].map((color, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), new THREE.MeshBasicMaterial({ color }));
        m.userData = { a: (i / 4) * Math.PI * 2, r: 2 + i * 0.25, sp: 0.5 + i * 0.15, tilt: i * 0.5 };
        scene.add(m);
        return m;
    });

    const n = window.innerWidth < 700 ? 350 : 900;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 24; pos[i * 3 + 1] = (Math.random() - 0.5) * 16; pos[i * 3 + 2] = Math.random() * 10 - 8; }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9fa0ff, size: 0.03, transparent: true, opacity: 0.6 })));

    function resize() {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.5 : 2));
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    resize();

    let mx = 0, my = 0, t = 0;
    window.addEventListener("mousemove", (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; });
    const colorA = new THREE.Color(0x7c6cff), colorB = new THREE.Color(0xff6b57);

    function frame() {
        requestAnimationFrame(frame);
        const heroBottom = hero.getBoundingClientRect().bottom;
        const alpha = clamp(heroBottom / (window.innerHeight * 0.7));
        canvas.style.opacity = alpha;
        if (alpha <= 0) return; // nothing to draw once the hero is gone
        if (!motionPaused) t += 0.01;

        const w = window.innerWidth, h = window.innerHeight, mobile = w < 1000;
        const fx = mobile ? 0.5 : 0.74 - heroP * 0.12, fy = mobile ? 0.84 - heroP * 0.1 : 0.5;
        const upp = (2 * halfH) / h;
        const diameterPx = mobile ? Math.min(w * 0.66, h * 0.3) : Math.min(w * 0.4, h * 0.64);
        rig.position.set((fx * 2 - 1) * halfH * camera.aspect, -(fy * 2 - 1) * halfH, 0);
        rig.scale.setScalar(((diameterPx * upp) / 3.4) * (1 + heroP * 0.3));

        const targetY = heroP * Math.PI * 2 + t * 0.6 + mx * 0.8;
        const targetX = heroP * 0.9 + my * 0.5;
        rig.rotation.y += (targetY - rig.rotation.y) * 0.08;
        rig.rotation.x += (targetX - rig.rotation.x) * 0.08;
        knotMat.color.copy(colorA).lerp(colorB, heroP);

        orbiters.forEach((o) => {
            const d = o.userData, a = d.a + t * d.sp;
            const s = rig.scale.x;
            o.position.set(rig.position.x + Math.cos(a) * d.r * s, rig.position.y + Math.sin(a * 1.3 + d.tilt) * 0.9 * s, Math.sin(a) * d.r * s);
        });
        renderer.render(scene, camera);
    }
    frame();
} else {
    canvas.remove();
}

/* 4. Skill tabs */
const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(i) {
    tabs.forEach((tab, k) => {
        const on = k === i;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !on;
    });
    tabs[i].focus();
}
tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectTab(i));
    tab.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); selectTab((i + 1) % tabs.length); }
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); selectTab((i - 1 + tabs.length) % tabs.length); }
    });
});

/* 5. Accordions (projects and questions) */
document.querySelectorAll(".acc-head").forEach((head) => {
    head.addEventListener("click", () => {
        const acc = head.closest(".acc");
        const open = !acc.classList.contains("open");
        acc.classList.toggle("open", open);
        head.setAttribute("aria-expanded", String(open));
    });
});

/* 6. Count-up numbers */
const counters = document.querySelectorAll("[data-count]");
const countObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target, end = Number(el.dataset.count);
        countObs.unobserve(el);
        if (reduceMotion) return;
        const t0 = performance.now();
        (function step(now) {
            const p = clamp((now - t0) / 1200);
            el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(step);
        })(t0);
    });
}, { threshold: 0.6 });
counters.forEach((el) => countObs.observe(el));

/* 7. Contact form (sends to your Gmail) */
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

document.getElementById("year").textContent = new Date().getFullYear();

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 1. The 3D scene (Three.js) ---------- */
const canvas = document.getElementById("scene");
const photo = document.getElementById("photo");
let renderer = null;
try {
    if (window.THREE) renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
} catch (e) { renderer = null; }

if (!renderer) {
    canvas.remove(); // page still works without 3D
} else {
    const BLUE = 0x6c93ff, AMBER = 0xffb454, CAM_Z = 9;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = CAM_Z;

    const rig = new THREE.Group();   // everything around the photo
    scene.add(rig);

    const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.3, 1),
        new THREE.MeshBasicMaterial({ color: BLUE, wireframe: true, transparent: true, opacity: 0.32 })
    );
    rig.add(core);

    [3.1, 3.9].forEach((radius, i) => {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(radius, 0.012, 8, 180),
            new THREE.MeshBasicMaterial({ color: i ? AMBER : BLUE, transparent: true, opacity: 0.55 })
        );
        ring.rotation.x = Math.PI / 2 + (i ? 0.5 : -0.35);
        ring.rotation.y = i ? 0.3 : -0.2;
        rig.add(ring);
    });

    function labelSprite(text, color) {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 64;
        const g = c.getContext("2d");
        g.font = "600 30px sans-serif";
        g.textAlign = "center";
        g.fillStyle = color;
        g.fillText(text, 128, 42);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
        sprite.scale.set(1.8, 0.45, 1);
        sprite.position.y = 0.4;
        return sprite;
    }

    const orbit = new THREE.Group();
    rig.add(orbit);
    const nodes = [["React", "#6c93ff"], ["Node.js", "#ffb454"], ["MongoDB", "#6c93ff"], ["Express", "#ffb454"], ["JWT", "#6c93ff"], ["Gemini AI", "#ffb454"], ["Git", "#6c93ff"]];
    nodes.forEach(([name, color], i) => {
        const angle = (i / nodes.length) * Math.PI * 2;
        const node = new THREE.Group();
        node.position.set(Math.cos(angle) * 3.5, Math.sin(angle * 2) * 0.9, Math.sin(angle) * 3.5);
        node.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), new THREE.MeshBasicMaterial({ color })));
        node.add(labelSprite(name, color));
        orbit.add(node);
    });

    const count = window.innerWidth < 700 ? 500 : 1400;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 30;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 22;
        positions[i * 3 + 2] = Math.random() * 16 - 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9fb4ff, size: 0.035, transparent: true, opacity: 0.7 }));
    scene.add(stars);

    function resize() {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize);

    let mx = 0, my = 0;
    window.addEventListener("mousemove", (e) => {
        mx = e.clientX / window.innerWidth - 0.5;
        my = e.clientY / window.innerHeight - 0.5;
    });

    // Keep the 3D rig centred on the profile photo, whatever the screen size
    const halfH = Math.tan(THREE.MathUtils.degToRad(30)) * CAM_Z;
    function followPhoto() {
        const r = photo.getBoundingClientRect();
        const nx = ((r.left + r.width / 2) / window.innerWidth) * 2 - 1;
        const ny = -(((r.top + r.height / 2) / window.innerHeight) * 2 - 1);
        rig.position.set(nx * halfH * camera.aspect, ny * halfH, 0);
        const unitsPerPx = (2 * halfH) / window.innerHeight;
        rig.scale.setScalar((r.width * unitsPerPx) / 3.2);
    }

    function animate() {
        requestAnimationFrame(animate);
        followPhoto();
        if (!reduceMotion) {
            core.rotation.y += 0.004;
            core.rotation.x += 0.002;
            orbit.rotation.y += 0.004;
            stars.rotation.y += 0.0004;
        }
        rig.rotation.y += (mx * 0.6 - rig.rotation.y) * 0.05;
        rig.rotation.x += (my * 0.4 - rig.rotation.x) * 0.05;
        stars.position.z = window.scrollY * 0.002;
        stars.position.y = window.scrollY * 0.004;
        renderer.render(scene, camera);
    }
    animate();
}

/* ---------- 2. 3D tilt on cards (follows your mouse) ---------- */
document.querySelectorAll(".tilt").forEach((card) => {
    const strength = Number(card.dataset.tilt || 6);
    card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--mx", (x + 0.5) * 100 + "%");
        card.style.setProperty("--my", (y + 0.5) * 100 + "%");
        if (!reduceMotion) card.style.transform = `perspective(1000px) rotateX(${-y * strength}deg) rotateY(${x * strength * 1.2}deg)`;
    });
    card.addEventListener("mouseleave", () => { card.style.transform = ""; });
});

/* ---------- 3. Contact form (sends to your Gmail) ---------- */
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

/* ---------- 4. Nav highlight and footer year ---------- */
const navLinks = document.querySelectorAll(".navLink");
const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) navLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + entry.target.id));
    });
}, { rootMargin: "-40% 0px -55% 0px" });
document.querySelectorAll("#skills, #projects, #contact").forEach((s) => watcher.observe(s));
document.getElementById("year").textContent = new Date().getFullYear();

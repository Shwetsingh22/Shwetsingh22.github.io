// 1. Light / dark theme (remembers your choice)
const root = document.documentElement;
const themeBtn = document.getElementById("themeToggle");

function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeBtn.innerHTML = theme === "dark"
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

let saved = null;
try { saved = localStorage.getItem("theme"); } catch (e) {}
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
setTheme(saved || (prefersDark ? "dark" : "light"));

themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("theme", next); } catch (e) {}
});

// 2. Contact form: sends the message without reloading the page
const form = document.getElementById("contactForm");
const statusText = document.getElementById("formStatus");
const sendBtn = document.getElementById("sendBtn");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
    statusText.className = "";
    try {
        const response = await fetch(form.action, {
            method: "POST",
            body: new FormData(form),
            headers: { Accept: "application/json" }
        });
        if (response.ok) {
            statusText.textContent = "Thanks! Your message was sent.";
            statusText.className = "ok";
            form.reset();
        } else {
            throw new Error("Request failed");
        }
    } catch (error) {
        statusText.textContent = "Message not sent. Please email me directly or try again.";
        statusText.className = "error";
    }
    sendBtn.disabled = false;
    sendBtn.textContent = "Send message";
});

// 3. Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// 4. Highlight the nav link of the section you are viewing
const navLinks = document.querySelectorAll(".navLink");
const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id));
        }
    });
}, { rootMargin: "-40% 0px -55% 0px" });
document.querySelectorAll("#skills, #projects, #contact").forEach((section) => watcher.observe(section));

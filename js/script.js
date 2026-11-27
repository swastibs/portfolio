const sections = document.querySelectorAll("section");
const navLinks = document.querySelectorAll(".nav li a");
const scene = document.querySelector("#game-scene");
const player = document.querySelector("#pixel-player");
const speech = document.querySelector("#scene-speech");
const stations = [...document.querySelectorAll(".world-station")];
const position = { x: 50, y: 54 };
const movement = { ArrowUp: [0, -4], w: [0, -4], ArrowDown: [0, 4], s: [0, 4], ArrowLeft: [-4, 0], a: [-4, 0], ArrowRight: [4, 0], d: [4, 0] };

function renderPlayer() {
  player.style.left = `${position.x}%`;
  player.style.top = `${position.y}%`;
  let closestStation = null;
  let closestDistance = Infinity;

  stations.forEach((station) => {
    const x = parseFloat(station.style.getPropertyValue("--sx"));
    const y = parseFloat(station.style.getPropertyValue("--sy"));
    const distance = Math.hypot((position.x - x) * 0.7, position.y - y);
    station.classList.toggle("is-near", distance < 15);
    if (distance < closestDistance) {
      closestStation = station;
      closestDistance = distance;
    }
  });

  scene.dataset.nearby = closestDistance < 15 ? closestStation.dataset.target : "";
  speech.innerHTML = closestDistance < 15
    ? `Press <kbd>E</kbd> to explore ${closestStation.querySelector(".station-name").textContent}`
    : "Walk up to a station and press <kbd>E</kbd>";
}

function visitStation(station) {
  document.querySelector(`#${station.dataset.target}`)?.scrollIntoView({ behavior: "smooth" });
}

function movePlayer(key) {
  const [dx, dy] = movement[key];
  position.x = Math.min(93, Math.max(7, position.x + dx));
  position.y = Math.min(88, Math.max(17, position.y + dy));
  renderPlayer();
}

stations.forEach((station) => station.addEventListener("click", () => visitStation(station)));

document.addEventListener("keydown", (event) => {
  if (!scene || !player || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest("input, textarea, select, [contenteditable='true']")) return;

  if (movement[event.key]) {
    const bounds = scene.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
    event.preventDefault();
    movePlayer(event.key);
  } else if (event.key.toLowerCase() === "e" && scene.dataset.nearby) {
    visitStation(stations.find((station) => station.dataset.target === scene.dataset.nearby));
  }
});

document.querySelectorAll(".touch-controls button").forEach((button) => {
  button.addEventListener("click", () => {
    const keys = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
    movePlayer(keys[button.dataset.move]);
  });
});

renderPlayer();

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${id}`
          );
        });
      }
    });
  },
  {
    threshold: 0.3,
  }
);

sections.forEach((section) => observer.observe(section));

navLinks.forEach((link) =>
  link.addEventListener("click", function () {
    navLinks.forEach((l) => l.classList.remove("active"));
    this.classList.add("active");
  })
);

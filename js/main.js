import { login, logout, getToken } from "./auth.js";
import { startDuck, turnDuck } from "./duck.js";
import { loadProfile } from "./profile.js";

const loginView = document.getElementById("login-view");
const profileView = document.getElementById("profile-view");
const form = document.getElementById("login-form");
const errorText = document.getElementById("login-error");
const tabs = document.querySelectorAll(".tab");
const turnLeft = document.getElementById("turn-left");
const turnRight = document.getElementById("turn-right");
const pageFront = document.getElementById("page-front");
const pageLeft = document.getElementById("page-left");
const pageRight = document.getElementById("page-right");

const VIEWS = ["left", "front", "right"];

function showLogin(message = "") {
  profileView.hidden = true;
  loginView.hidden = false;
  errorText.textContent = message;

  // Puts the duck beside the form, looking towards it
  document.body.dataset.view = "login";
  turnDuck("login");
}

// Shows "left", "front" or "right". The CSS reads data-view and moves everything
function showView(view) {
  document.body.dataset.view = view;
  turnDuck(view);

  tabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.go === view);
    tab.setAttribute("aria-pressed", tab.dataset.go === view);
  });

  turnLeft.disabled = view === "left";
  turnRight.disabled = view === "right";

  // A hidden page can't be clicked, focused or read
  pageFront.inert = view !== "front";
  pageLeft.inert = view !== "left";
  pageRight.inert = view !== "right";
}

// Moves one step: -1 = left, 1 = right
function turn(step) {
  const next = VIEWS[VIEWS.indexOf(document.body.dataset.view) + step];
  if (next) showView(next);
}

// hides login and shows the front view of the profile
async function showProfile() {
  await loadProfile();

  showView("front");
  loginView.hidden = true;
  profileView.hidden = false;
}

// When the form is submitted
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await login(form.identifier.value.trim(), form.password.value);
    form.reset();
    await showProfile();
  } catch (err) {
    showLogin(err.message);
  }
});

// When logout is clicked
document.getElementById("logout").addEventListener("click", () => {
  logout();
  showLogin();
});

// Turn with the header, the arrows on screen or the arrow keys
tabs.forEach((tab) =>
  tab.addEventListener("click", () => showView(tab.dataset.go)),
);
turnLeft.addEventListener("click", () => turn(-1));
turnRight.addEventListener("click", () => turn(1));

document.addEventListener("keydown", (event) => {
  if (profileView.hidden) return;
  if (event.key === "ArrowLeft") turn(-1);
  if (event.key === "ArrowRight") turn(1);
});

// The page still works if 3D fails
const duckCanvas = document.getElementById("duck");
startDuck(duckCanvas).catch((err) => {
  console.error(err);
  duckCanvas.hidden = true;
});

// requires login if there is no token, otherwise shows the profile
if (getToken()) {
  showProfile().catch((err) => {
    console.error(err);
    logout();
    showLogin("Please sign in again.");
  });
} else {
  showLogin();
}

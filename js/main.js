import { login, logout, getToken } from "./auth.js";
import { query } from "./api.js";
import { drawXpGraph, drawAuditDonut } from "./graphs.js";

const MODULE_PATH = "/bahrain/bh-module";

const loginView = document.getElementById("login-view");
const profileView = document.getElementById("profile-view");
const form = document.getElementById("login-form");
const errorText = document.getElementById("login-error");

function showLogin(message = "") {
  profileView.hidden = true;
  loginView.hidden = false;
  errorText.textContent = message;
}

// Puts text inside the element with this id
function setText(id, text) {
  document.getElementById(id).textContent = text;
}

async function showProfile() {
  // Username and audit ratio
  const userData = await query(
    `{ user { id login auditRatio totalUp totalDown} }`,
  );
  const user = userData.user[0];

  // Total XP
  const xpData = await query(`{
    transaction_aggregate(
      where: { type: { _eq: "xp" }, event: { path: { _eq: "${MODULE_PATH}" } } }
    ) {
      aggregate { sum { amount } }
    }
  }`);
  const totalXp = xpData.transaction_aggregate.aggregate.sum.amount ?? 0;

  // Current level = the highest level reached
  const levelData = await query(`{
    transaction(
      where: { type: { _eq: "level" }, event: { path: { _eq: "${MODULE_PATH}" } } }
      order_by: { amount: desc }
      limit: 1
    ) {
      amount
    }
  }`);
  const level = levelData.transaction[0]?.amount ?? 0;

  // Put everything on the page
  setText("user-login", user.login);
  setText("audit-ratio", (user.auditRatio ?? 0).toFixed(2));
  setText("total-xp", `${Math.round(totalXp / 1000)} kB`);
  setText("level", level);

  const xpHistory = await query(`{
  transaction(
    where: { type: { _eq: "xp" }, event: { path: { _eq: "${MODULE_PATH}" } } }
    order_by: { createdAt: asc }
  ) {
    amount
    createdAt
    object { name }
  }
}`);
  drawXpGraph(document.getElementById("xp-graph"), xpHistory.transaction);
  drawAuditDonut(
    document.getElementById("audit-graph"),
    user.totalUp ?? 0,
    user.totalDown ?? 0,
    user.auditRatio ?? 0,
  );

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

// When the page opens
if (getToken()) {
  showProfile().catch((err) => {
    console.error(err);
    logout();
    showLogin("Please sign in again.");
  });
} else {
  showLogin();
}

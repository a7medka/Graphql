import { query } from "./api.js";
import { drawXpGraph, drawAuditDonut } from "./graphs.js";

const MODULE_PATH = "/bahrain/bh-module";

// helper: Puts text inside the element with this id
function setText(id, text) {
  document.getElementById(id).textContent = text;
}

// helper: round xp number to kb
function toKB(xp) {
  return `${Math.round(xp / 1000)} kB`;
}

// hekper: { type: "skill_go", amount: 55 } to "go 55%"
function formatSkill(skill) {
  if (!skill) return "None";
  return `${skill.type.replace("skill_", "")} ${skill.amount}%`;
}

export async function loadProfile() {
  // Username and audits
  const userData = await query(
    `{ user { id login auditRatio totalUp totalDown } }`,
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

  // Every XP row, with its project name
  const xpHistory = await query(`{
    transaction(
      where: { type: { _eq: "xp" }, event: { path: { _eq: "${MODULE_PATH}" } } }
      order_by: { createdAt: asc }
    ) {
      amount
      createdAt
      object { name type }
    }
  }`);

  // The skill with the highest amount
  const skillData = await query(`{
  transaction(
    where: { type: { _like: "skill_%" } }
    order_by: { amount: desc }
    limit: 1
  ) {
    type
    amount
  }
}`);

  // Main page
  const ratio = (user.auditRatio ?? 0).toFixed(2);
  setText("front-login", user.login);
  setText("front-level", level);
  setText("front-ratio", ratio);

  // Stat table
  setText("user-login", user.login);
  setText("audit-ratio", ratio);
  setText("total-xp", toKB(totalXp));
  setText("level", level);
  // Projects only, oldest to newest, so the last one is the newest
  const projects = xpHistory.transaction.filter(
    (t) => t.object?.type === "project",
  );
  setText("last-passed", projects.at(-1)?.object?.name ?? "None");
  setText("strength", formatSkill(skillData.transaction[0]));

  // Graphs
  drawXpGraph(document.getElementById("xp-graph"), xpHistory.transaction);
  drawAuditDonut(
    document.getElementById("audit-graph"),
    user.totalUp ?? 0,
    user.totalDown ?? 0,
    user.auditRatio ?? 0,
  );
}

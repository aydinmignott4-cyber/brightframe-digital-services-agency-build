// Rebuilds docs/LAUNCH_PLAN.md from the plan shown in the dashboard: node scripts/write-plan.mjs
import { writeFileSync } from "node:fs";
import { GUIDE, WEEKS } from "../lib/launch-plan.ts";
let md = "# 30-day launch plan\n\nTwo to four hours a day. This plan is also a checklist in your dashboard. If you miss a day, carry on with the next task.\n";
for (const w of WEEKS) { md += `\n## ${w.title}\n\n**Goal:** ${w.goal}\n`; for (const d of w.days) md += `\n**Day ${d.day}: ${d.title}**\n${d.tasks.map((t) => `- [ ] ${t}`).join("\n")}\n`; }
md += "\n# How to do it\n"; for (const g of GUIDE) md += `\n## ${g.title}\n\n${g.body}\n`;
writeFileSync(new URL("../docs/LAUNCH_PLAN.md", import.meta.url), md);

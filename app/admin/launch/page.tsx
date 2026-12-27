import { Head } from "@/components/admin-ui";
import { PlanList } from "@/components/plan-list";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { GUIDE, WEEKS } from "@/lib/launch-plan";
export const metadata = { title: "30-day plan" };
export default async function Launch() {
  await requireAdmin();
  const done = (await sql<{ task: string }[]>`select task from launch_done`).map((r) => r.task);
  return <><Head title="30-day plan">Two to four hours a day. If you miss a day, carry on with the next task; the order matters more than the date.</Head><PlanList weeks={WEEKS} initial={done} />
    <h2 className="mt-14 mb-4 text-2xl">How to do it</h2><div className="space-y-3">{GUIDE.map((g) => <details key={g.title} className="panel"><summary className="font-semibold">{g.title}</summary><p className="mt-3 max-w-prose">{g.body}</p></details>)}</div></>;
}

"use client";

import type { Worker } from "@/lib/types";
import { useText } from "./locale";

type Sum = { days: number; pay: number | null };

/** Adds sums up. Pay stays empty until somebody in them has a salary. */
function add(sums: Sum[]): Sum {
  return sums.reduce(
    (all, sum) => ({
      days: all.days + sum.days,
      pay: sum.pay === null ? all.pay : (all.pay ?? 0) + sum.pay,
    }),
    { days: 0, pay: null },
  );
}

/** What each worker and the whole crew add up to, in one month and overall. */
export function Totals({ workers, month }: { workers: Worker[]; month: string }) {
  const t = useText();
  const rows = workers.map(({ id, name, rate, days }) => {
    const sum = (count: number): Sum => ({ days: count, pay: rate === null ? null : count * rate });
    return {
      id,
      name,
      inMonth: sum(days.filter((day) => day.startsWith(month)).length),
      overall: sum(days.length),
    };
  });

  const cell = ({ days, pay }: Sum) => (
    <td>
      <span>{t.dayCount(days)}</span>
      {pay !== null && <strong>{t.euros(pay)}</strong>}
    </td>
  );

  return (
    <section className="totals">
      <h2>{t.totals}</h2>
      <table>
        <thead>
          <tr>
            <td />
            <th scope="col">{t.date(`${month}-01`, { month: "long" })}</th>
            <th scope="col">{t.allTime}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.name}</th>
              {cell(row.inMonth)}
              {cell(row.overall)}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t.total}</th>
            {cell(add(rows.map((row) => row.inMonth)))}
            {cell(add(rows.map((row) => row.overall)))}
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

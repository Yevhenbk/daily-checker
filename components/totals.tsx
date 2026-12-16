"use client";

import { daysFrom } from "@/lib/day";
import type { Expense, Worker } from "@/lib/types";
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

/**
 * What each worker, the crew and the expenses add up to, in one month and overall,
 * after how long the project has run and on how many of those days anyone worked.
 */
export function Totals({
  workers,
  expenses,
  month,
  first,
  last,
}: {
  workers: Worker[];
  expenses: Expense[];
  month: string;
  /** The project's first day, and its last one or today. */
  first: string;
  last: string;
}) {
  const t = useText();
  const projectDays = daysFrom(first, last);
  const workedDays = new Set(workers.flatMap((worker) => worker.days)).size;

  const rows = workers.map(({ id, name, rate, days }) => {
    const sum = (count: number): Sum => ({ days: count, pay: rate === null ? null : count * rate });
    return {
      id,
      name,
      inMonth: sum(days.filter((day) => day.startsWith(month)).length),
      overall: sum(days.length),
    };
  });
  const labour = {
    inMonth: add(rows.map((row) => row.inMonth)),
    overall: add(rows.map((row) => row.overall)),
  };
  const spent = (list: Expense[]) => ({ count: list.length, amount: list.reduce((sum, e) => sum + e.amount, 0) });
  const bought = {
    inMonth: spent(expenses.filter((expense) => expense.day.startsWith(month))),
    overall: spent(expenses),
  };

  const cell = ({ days, pay }: Sum) => (
    <td>
      <span>{t.dayCount(days)}</span>
      {pay !== null && <strong>{t.euros(pay)}</strong>}
    </td>
  );
  const expenseCell = ({ count, amount }: { count: number; amount: number }) => (
    <td>
      <span>{`${count} ${t.wordFor(count, t.invoiceForms)}`}</span>
      <strong>{t.euros(amount)}</strong>
    </td>
  );
  const totalCell = (sum: Sum, extra: number) => (
    <td>
      <strong>{t.euros((sum.pay ?? 0) + extra)}</strong>
    </td>
  );

  return (
    <section className="totals">
      <h2>{t.totals}</h2>
      <div className="figures">
        <p><strong>{projectDays}</strong> {t.wordFor(projectDays, t.projectDayForms)}</p>
        <p><strong>{workedDays}</strong> {t.wordFor(workedDays, t.workedDayForms)}</p>
      </div>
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
          {expenses.length === 0 ? (
            <tr>
              <th scope="row">{t.total}</th>
              {cell(labour.inMonth)}
              {cell(labour.overall)}
            </tr>
          ) : (
            <>
              {workers.length > 0 && (
                <tr>
                  <th scope="row">{t.labour}</th>
                  {cell(labour.inMonth)}
                  {cell(labour.overall)}
                </tr>
              )}
              <tr>
                <th scope="row">{t.expenses}</th>
                {expenseCell(bought.inMonth)}
                {expenseCell(bought.overall)}
              </tr>
              <tr className="grand">
                <th scope="row">{t.total}</th>
                {totalCell(labour.inMonth, bought.inMonth.amount)}
                {totalCell(labour.overall, bought.overall.amount)}
              </tr>
            </>
          )}
        </tfoot>
      </table>
    </section>
  );
}

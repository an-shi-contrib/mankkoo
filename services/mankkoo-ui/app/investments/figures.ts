import { getColor, mankkooColors, TOTAL_COLOR } from "@/app/colors";
import { DepositedVsValueHistory } from "@/api/InvestmentsPageResponses";

export interface ProfitAmount {
  amount: number;
  percent: number;
}

// total value minus total deposited, over all history
export function overallProfit(history?: DepositedVsValueHistory): ProfitAmount | null {
  const total = history?.types?.["total"];
  if (!total || total.deposited.length === 0) return null;
  const deposited = total.deposited[total.deposited.length - 1];
  const value = total.value[total.value.length - 1];
  // no share of Deposited can be taken when it is zero or negative
  if (deposited <= 0) return null;
  return { amount: value - deposited, percent: ((value - deposited) / deposited) * 100 };
}

// market profit of the last twelve months, without the money deposited in them
export function yearToYearProfit(history?: DepositedVsValueHistory): ProfitAmount | null {
  const total = history?.types?.["total"];
  const dates = history?.dates;
  if (!total || !dates || dates.length < 2) return null;
  const [lastYear, lastMonth] = dates[dates.length - 1].split("-").map(Number);
  const yearAgo = dates.indexOf(`${lastYear - 1}-${String(lastMonth).padStart(2, "0")}`);
  if (yearAgo === -1) return null;
  const valueThen = total.value[yearAgo];
  if (valueThen === 0) return null;
  const last = total.value.length - 1;
  const amount = (total.value[last] - valueThen) - (total.deposited[last] - total.deposited[yearAgo]);
  return { amount, percent: (amount / valueThen) * 100 };
}

export interface ProfitRow {
  label: string;
  deposited: number;
  value: number;
  profit: number;
  // Profit divided by Deposited, null when Deposited is zero or negative
  share: number | null;
}

export interface ColoredProfitRow extends ProfitRow {
  color: string;
}

export function profitRow(label: string, figures: { deposited: number; value: number }): ProfitRow {
  const profit = figures.value - figures.deposited;
  return { label, deposited: figures.deposited, value: figures.value, profit, share: figures.deposited > 0 ? profit / figures.deposited : null };
}

export function totalRow(rows: ProfitRow[]): ProfitRow {
  return profitRow("Total", {
    deposited: rows.reduce((sum, row) => sum + row.deposited, 0),
    value: rows.reduce((sum, row) => sum + row.value, 0),
  });
}

export const colorAt = (index: number) => getColor(index % mankkooColors.length);

// the per-wallet distribution names savings differently than the other views
const typeName = (type: string) => type === "Savings Accounts" ? "Deposit" : type;

// One colour per asset type on the whole page. `types` lists them in the portfolio-wide order first,
// followed by those that only some views hold, so a type keeps its colour in every view.
export function assetTypeColors(types: string[]): (type: string) => string {
  const order = Array.from(new Set(types.filter(type => type !== "total").map(typeName)));
  return type => type === "total" ? TOTAL_COLOR : colorAt(Math.max(order.indexOf(typeName(type)), 0));
}

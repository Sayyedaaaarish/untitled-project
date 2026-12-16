export type FinanceActual = {
  revenue: number;
  expenses: number;
  profit: number;
  count: number;
  byCategory: { category: string; revenue: number; expenses: number }[];
};

export type FinanceProjection = {
  revenue: number;
  expenses: number;
  profit: number;
  byCategory: { category: string; revenue: number; expenses: number }[];
};

export type FinanceSeriesPoint = {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
};

export type FinanceTransaction = {
  id: string;
  type: "revenue" | "expense";
  category: string;
  amount: number;
  note: string | null;
  occurredOn: string;
};

export type Finance = {
  month: string;
  actual: FinanceActual;
  projection: FinanceProjection;
  series: FinanceSeriesPoint[];
  transactions: FinanceTransaction[];
};

export type Projection = {
  id: string;
  type: "revenue" | "expense";
  category: string;
  amount: number;
  month: string;
};

export type Target = {
  month: string;
  revenueTarget: number;
  profitTarget: number;
};

export type HistoryPoint = {
  month: string;
  label: string;
  revenue: number;
  expenses: number;
  profit: number;
  count: number;
};

export type Insight = {
  id: string;
  title: string;
  body: string;
  tone: "positive" | "negative" | "neutral";
};

export type TimelineItem = {
  id: string;
  label: string;
  detail: string;
  date: string;
  kind: string;
};

export type ActivityItem = {
  id: string;
  type: string;
  category: string;
  amount: number;
  note: string | null;
  occurredOn: string;
};

export type FinanceInsights = {
  history: HistoryPoint[];
  activeMonths: HistoryPoint[];
  categories: { category: string; revenue: number; expenses: number }[];
  totals: {
    revenue: number;
    expenses: number;
    profit: number;
    count: number;
    monthsActive: number;
    firstEntryOn: string | null;
    lastEntryOn: string | null;
  };
  timeline: TimelineItem[];
  activity: ActivityItem[];
  insights: Insight[];
  source: "ai" | "computed";
  aiStatus: "ok" | "unavailable" | "not-requested";
  target: { revenueTarget: number; profitTarget: number } | null;
};

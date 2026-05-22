"use client";

import React from "react";
import {
  TrendingUp,
  DollarSign,
  Activity,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Building2,
  Wallet,
  Percent,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  ComposedChart,
  Line,
} from "recharts";

// Mock financial data assuming integration with an external finance system
const performanceData = [
  { name: "Oct", revenue: 420, cogs: 280, profit: 140, margin: 33.3 },
  { name: "Nov", revenue: 380, cogs: 260, profit: 120, margin: 31.5 },
  { name: "Dec", revenue: 510, cogs: 320, profit: 190, margin: 37.2 },
  { name: "Jan", revenue: 490, cogs: 300, profit: 190, margin: 38.7 },
  { name: "Feb", revenue: 460, cogs: 290, profit: 170, margin: 36.9 },
  { name: "Mar", revenue: 530, cogs: 330, profit: 200, margin: 37.7 },
  { name: "Apr", revenue: 580, cogs: 350, profit: 230, margin: 39.6 },
];

const categoryProfitability = [
  { name: "Live Seafood", revenue: 245, cost: 155, margin: "36%" },
  { name: "Frozen Goods", revenue: 150, cost: 100, margin: "33%" },
  { name: "Chilled Fish", revenue: 120, cost: 70, margin: "41%" },
  { name: "Dry Provisions", revenue: 65, cost: 25, margin: "61%" },
];

export default function DashboardView() {
  return (
    <div className="flex flex-col h-full relative space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Executive Overview
          </h1>
          <p className="text-slate-500 mt-1 flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Financial & Operational Performance
          </p>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-secondary flex items-center gap-2 bg-white">
            <Download className="h-4 w-4" /> Export Report
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <DollarSign className="h-5 w-5" />
            </div>
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              <ArrowUpRight className="h-3 w-3" /> 12.5%
            </span>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">
            Gross Revenue (MTD)
          </h3>
          <div className="text-2xl font-bold text-slate-900 mt-1">$580.9K</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              <ArrowUpRight className="h-3 w-3" /> 8.2%
            </span>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">
            Gross Profit (MTD)
          </h3>
          <div className="text-2xl font-bold text-slate-900 mt-1">$230.1K</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
              <Percent className="h-5 w-5" />
            </div>
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              <ArrowUpRight className="h-3 w-3" /> 1.9%
            </span>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">
            Operating Margin
          </h3>
          <div className="text-2xl font-bold text-slate-900 mt-1">39.6%</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 px-2 py-1 rounded-full">
              <ArrowDownRight className="h-3 w-3" /> 4.1%
            </span>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">
            Operating Cash Flow
          </h3>
          <div className="text-2xl font-bold text-slate-900 mt-1">$142.5K</div>
        </div>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue vs Profit Trend */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm col-span-2 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">
              Revenue & Profit Margin Trend
            </h2>
            <select className="input h-8 py-0 text-sm bg-slate-50 border-transparent">
              <option>Last 6 Months</option>
              <option>Year to Date</option>
              <option>Last 12 Months</option>
            </select>
          </div>
          <div className="p-5 flex-1 min-h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={performanceData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  dy={10}
                />
                <YAxis
                  yAxisId="left"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  tickFormatter={(val) => `$${val}k`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                  formatter={(value: any, name: any) => [
                    name === "margin" ? `${value}%` : `$${value}k`,
                    name.charAt(0).toUpperCase() + name.slice(1),
                  ]}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: 12, paddingTop: "20px" }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="revenue"
                  name="Revenue"
                  fill="#818cf8"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
                <Bar
                  yAxisId="left"
                  dataKey="profit"
                  name="Gross Profit"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="margin"
                  name="Margin %"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={{
                    r: 4,
                    fill: "#f59e0b",
                    strokeWidth: 2,
                    stroke: "#fff",
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">
              Profitability by Category
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Current month to date.
            </p>
          </div>
          <div className="p-5 flex-1 relative flex flex-col">
            <div className="flex-1 w-full relative min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={categoryProfitability}
                  margin={{ top: 0, right: 30, left: 20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={true}
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    tickFormatter={(val) => `$${val}k`}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#334155", fontWeight: 500 }}
                    dx={-10}
                    width={90}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                    }}
                    formatter={(val: any) => `$${val}k`}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="#c7d2fe"
                    radius={[0, 4, 4, 0]}
                    barSize={16}
                  />
                  <Bar
                    dataKey="cost"
                    name="COGS"
                    fill="#fbbf24"
                    radius={[0, 4, 4, 0]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-3">
              {categoryProfitability.map((cat, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="text-sm font-medium text-slate-700">
                    {cat.name}
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-slate-500">Margin:</span>
                    <span className="font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                      {cat.margin}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Financial Health Alerts */}
      <h2 className="text-lg font-semibold text-slate-800 mt-4 mb-2">
        Financial Insights
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex flex-start gap-4">
          <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-semibold text-indigo-900 text-sm">
              Cash Conversion Cycle
            </h4>
            <p className="text-indigo-800/80 text-xs mt-1 leading-relaxed">
              Your CCC has decreased to 18 days this month. Inventory turns are
              improving, accelerating cash flow.
            </p>
          </div>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex flex-start gap-4">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-semibold text-emerald-900 text-sm">
              Dry Goods Growth
            </h4>
            <p className="text-emerald-800/80 text-xs mt-1 leading-relaxed">
              Dry provisions category margin improved to 61% (+4%). This acts as
              an excellent ballast for volatile fresh product margins.
            </p>
          </div>
        </div>

        <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 flex flex-start gap-4">
          <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-semibold text-rose-900 text-sm">
              A/R Aging Warning
            </h4>
            <p className="text-rose-800/80 text-xs mt-1 leading-relaxed">
              Accounts Receivables &gt; 60 days have increased by 12% ($45k).
              Recommend automated dunning integration.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

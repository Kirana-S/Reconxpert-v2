"use client";

import { useEffect, useState } from "react";

interface ClassificationRow {
  Normalized_Type: string;
  Transaction_Count: number;
  Total_Debit: number;
  Total_Credit: number;
  Net_Amount: number;
}

interface VchTypeRow {
  "Vch Type": string;
  Normalized_Type: string;
  Count: number;
}

interface DocTypeRow {
  "Doc Type": string;
  Normalized_Type: string;
  Count: number;
}

interface InsightsData {
  files: {
    adam: { filename: string; company_name: string; total_rows: number; columns: string[] };
    stanley: { filename: string; company_name: string; total_rows: number; columns: string[] };
  };
  adam_classification: ClassificationRow[];
  stanley_classification: ClassificationRow[];
  adam_vch_types: VchTypeRow[];
  stanley_doc_types: DocTypeRow[];
  adam_totals: { total_debit: number; total_credit: number; net: number };
  stanley_totals: { total_debit: number; total_credit: number; net: number };
  classification_rules: {
    adam: { pattern: string; category: string }[];
    stanley: { pattern: string; category: string }[];
  };
  calculation_method: {
    adam: string;
    stanley: string;
    difference: string;
  };
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "adam" | "stanley" | "rules">("overview");

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        setLoading(true);
        const response = await fetch("http://127.0.0.1:8005/insights");
        if (!response.ok) {
          // 404 means no data available, not an error
          if (response.status === 404) {
            setInsights(null);
            return;
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        setInsights(data);
      } catch (error) {
        console.error("Failed to fetch insights:", error);
        setError(error instanceof Error ? error.message : "Failed to fetch insights");
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, []);

  const formatCurrency = (value: number) => {
    const formatted = Math.abs(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return value < 0 ? `-₹${formatted}` : `₹${formatted}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent mb-4"></div>
        <p className="text-lg text-gray-600">Loading insights...</p>
      </div>
    );
  }

  if (error || !insights) {
    return (
      <div className="max-w-2xl mx-auto text-center p-8">
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-8">
          <div className="text-6xl mb-4">🧮</div>
          <h2 className="text-2xl font-bold text-purple-800 mb-2">View Calculation Insights</h2>
          <p className="text-purple-600 mb-6">Upload your ledger files to see detailed insights about how the reconciliation was calculated, including classification mappings and totals.</p>
          <a href="/upload" className="bg-purple-500 text-white px-8 py-3 rounded-lg hover:bg-purple-600 inline-block font-semibold">
            Upload Files
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
          Calculation Insights
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Understand how the reconciliation results were calculated
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap justify-center gap-2 bg-gray-100 dark:bg-gray-800 p-2 rounded-xl">
        {[
          { id: "overview", label: "📋 Overview", color: "purple" },
          { id: "adam", label: `🔵 ${insights.files.adam.company_name} Details`, color: "blue" },
          { id: "stanley", label: `🟢 ${insights.files.stanley.company_name} Details`, color: "green" },
          { id: "rules", label: "⚙️ Classification Rules", color: "orange" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${activeTab === tab.id
                ? `bg-${tab.color}-500 text-white shadow-lg`
                : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
              }`}
            style={activeTab === tab.id ? { backgroundColor: tab.color === "purple" ? "#8B5CF6" : tab.color === "blue" ? "#3B82F6" : tab.color === "green" ? "#10B981" : "#F59E0B" } : {}}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* File Information */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
              <h3 className="text-xl font-bold text-blue-800 dark:text-blue-200 mb-4 flex items-center gap-2">
                <span className="text-2xl">📁</span> {insights.files.adam.company_name}
              </h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Filename:</span> {insights.files.adam.filename}</p>
                <p><span className="font-medium">Total Rows:</span> {insights.files.adam.total_rows.toLocaleString()}</p>
                <p><span className="font-medium">Columns:</span> {insights.files.adam.columns.length}</p>
              </div>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl p-6 border border-green-200 dark:border-green-800">
              <h3 className="text-xl font-bold text-green-800 dark:text-green-200 mb-4 flex items-center gap-2">
                <span className="text-2xl">📁</span> {insights.files.stanley.company_name}
              </h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Filename:</span> {insights.files.stanley.filename}</p>
                <p><span className="font-medium">Total Rows:</span> {insights.files.stanley.total_rows.toLocaleString()}</p>
                <p><span className="font-medium">Columns:</span> {insights.files.stanley.columns.length}</p>
              </div>
            </div>
          </div>

          {/* Calculation Method */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <span className="text-2xl">🧮</span> Calculation Method
            </h3>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <p className="font-medium text-blue-800 dark:text-blue-200 mb-1">{insights.files.adam.company_name} Calculation</p>
                <code className="text-sm bg-blue-100 dark:bg-blue-800 px-2 py-1 rounded">{insights.calculation_method.adam}</code>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <p className="font-medium text-green-800 dark:text-green-200 mb-1">{insights.files.stanley.company_name} Calculation</p>
                <code className="text-sm bg-green-100 dark:bg-green-800 px-2 py-1 rounded">{insights.calculation_method.stanley}</code>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                <p className="font-medium text-purple-800 dark:text-purple-200 mb-1">Difference</p>
                <code className="text-sm bg-purple-100 dark:bg-purple-800 px-2 py-1 rounded">{insights.calculation_method.difference}</code>
              </div>
            </div>
          </div>

          {/* Grand Totals Comparison */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <span className="text-2xl">📊</span> Grand Totals Comparison
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700">
                    <th className="px-4 py-3 text-left font-semibold">Metric</th>
                    <th className="px-4 py-3 text-right font-semibold text-blue-600">{insights.files.adam.company_name}</th>
                    <th className="px-4 py-3 text-right font-semibold text-green-600">{insights.files.stanley.company_name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  <tr>
                    <td className="px-4 py-3 font-medium">Total Debit</td>
                    <td className="px-4 py-3 text-right font-mono">{formatCurrency(insights.adam_totals.total_debit)}</td>
                    <td className="px-4 py-3 text-right font-mono">{formatCurrency(insights.stanley_totals.total_debit)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Total Credit</td>
                    <td className="px-4 py-3 text-right font-mono">{formatCurrency(insights.adam_totals.total_credit)}</td>
                    <td className="px-4 py-3 text-right font-mono">{formatCurrency(insights.stanley_totals.total_credit)}</td>
                  </tr>
                  <tr className="bg-gray-50 dark:bg-gray-700 font-bold">
                    <td className="px-4 py-3">Net Amount</td>
                    <td className="px-4 py-3 text-right font-mono text-blue-600">{formatCurrency(insights.adam_totals.net)}</td>
                    <td className="px-4 py-3 text-right font-mono text-green-600">{formatCurrency(insights.stanley_totals.net)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ADAM Details Tab */}
      {activeTab === "adam" && (
        <div className="space-y-6">
          {/* ADAM Classification Breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
              <h3 className="text-xl font-semibold text-white">{insights.files.adam.company_name} Classification Breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700">
                    <th className="px-4 py-3 text-left font-semibold">Category</th>
                    <th className="px-4 py-3 text-right font-semibold">Transactions</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Debit</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Credit</th>
                    <th className="px-4 py-3 text-right font-semibold">Net Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {insights.adam_classification.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3 font-medium">{row.Normalized_Type}</td>
                      <td className="px-4 py-3 text-right">{row.Transaction_Count}</td>
                      <td className="px-4 py-3 text-right font-mono">{formatCurrency(row.Total_Debit)}</td>
                      <td className="px-4 py-3 text-right font-mono">{formatCurrency(row.Total_Credit)}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-blue-600">{formatCurrency(row.Net_Amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ADAM Vch Type Mapping */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-blue-400 to-blue-500 px-6 py-4">
              <h3 className="text-xl font-semibold text-white">{insights.files.adam.company_name} - Voucher Type Mapping</h3>
              <p className="text-blue-100 text-sm">How each Vch Type was classified</p>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Original Vch Type</th>
                    <th className="px-4 py-3 text-left font-semibold">Mapped Category</th>
                    <th className="px-4 py-3 text-right font-semibold">Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {insights.adam_vch_types.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3 font-mono text-sm">{row["Vch Type"]}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${row.Normalized_Type === "INVOICE" ? "bg-blue-100 text-blue-800" :
                            row.Normalized_Type === "PAYMENT" ? "bg-green-100 text-green-800" :
                              row.Normalized_Type === "CREDIT NOTE" ? "bg-purple-100 text-purple-800" :
                                row.Normalized_Type === "JOURNAL" ? "bg-yellow-100 text-yellow-800" :
                                  "bg-gray-100 text-gray-800"
                          }`}>
                          {row.Normalized_Type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">{row.Count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STANLEY Details Tab */}
      {activeTab === "stanley" && (
        <div className="space-y-6">
          {/* STANLEY Classification Breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
              <h3 className="text-xl font-semibold text-white">{insights.files.stanley.company_name} Classification Breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700">
                    <th className="px-4 py-3 text-left font-semibold">Category</th>
                    <th className="px-4 py-3 text-right font-semibold">Transactions</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Debit</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Credit</th>
                    <th className="px-4 py-3 text-right font-semibold">Net Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {insights.stanley_classification.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3 font-medium">{row.Normalized_Type}</td>
                      <td className="px-4 py-3 text-right">{row.Transaction_Count}</td>
                      <td className="px-4 py-3 text-right font-mono">{formatCurrency(row.Total_Debit)}</td>
                      <td className="px-4 py-3 text-right font-mono">{formatCurrency(row.Total_Credit)}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-green-600">{formatCurrency(row.Net_Amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* STANLEY Doc Type Mapping */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-green-400 to-green-500 px-6 py-4">
              <h3 className="text-xl font-semibold text-white">{insights.files.stanley.company_name} - Document Type Mapping</h3>
              <p className="text-green-100 text-sm">How each Doc Type was classified</p>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Original Doc Type</th>
                    <th className="px-4 py-3 text-left font-semibold">Mapped Category</th>
                    <th className="px-4 py-3 text-right font-semibold">Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {insights.stanley_doc_types.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3 font-mono text-sm">{row["Doc Type"]}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${row.Normalized_Type === "INVOICE" ? "bg-blue-100 text-blue-800" :
                            row.Normalized_Type === "PAYMENT" ? "bg-green-100 text-green-800" :
                              row.Normalized_Type === "CREDIT NOTE" ? "bg-purple-100 text-purple-800" :
                                row.Normalized_Type === "JOURNAL" ? "bg-yellow-100 text-yellow-800" :
                                  "bg-gray-100 text-gray-800"
                          }`}>
                          {row.Normalized_Type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">{row.Count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Classification Rules Tab */}
      {activeTab === "rules" && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* ADAM Rules */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
                <h3 className="text-xl font-semibold text-white">{insights.files.adam.company_name} Classification Rules</h3>
                <p className="text-blue-100 text-sm">Based on &quot;Vch Type&quot; column</p>
              </div>
              <div className="p-6 space-y-3">
                {insights.classification_rules.adam.map((rule, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-2xl">➡️</span>
                    <div className="flex-1">
                      <code className="text-sm bg-blue-100 dark:bg-blue-800 px-2 py-1 rounded">{rule.pattern}</code>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${rule.category === "INVOICE" ? "bg-blue-500 text-white" :
                        rule.category === "PAYMENT" ? "bg-green-500 text-white" :
                          rule.category === "CREDIT NOTE" ? "bg-purple-500 text-white" :
                            rule.category === "JOURNAL" ? "bg-yellow-500 text-white" :
                              rule.category === "TDS" ? "bg-red-500 text-white" :
                                "bg-gray-500 text-white"
                      }`}>
                      {rule.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* STANLEY Rules */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
                <h3 className="text-xl font-semibold text-white">{insights.files.stanley.company_name} Classification Rules</h3>
                <p className="text-green-100 text-sm">Based on &quot;Doc Type&quot; column</p>
              </div>
              <div className="p-6 space-y-3">
                {insights.classification_rules.stanley.map((rule, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-2xl">➡️</span>
                    <div className="flex-1">
                      <code className="text-sm bg-green-100 dark:bg-green-800 px-2 py-1 rounded">{rule.pattern}</code>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${rule.category === "INVOICE" ? "bg-blue-500 text-white" :
                        rule.category === "PAYMENT" ? "bg-green-500 text-white" :
                          rule.category === "CREDIT NOTE" ? "bg-purple-500 text-white" :
                            rule.category === "DEBIT NOTE" ? "bg-orange-500 text-white" :
                              rule.category === "JOURNAL" ? "bg-yellow-500 text-white" :
                                rule.category === "TDS" ? "bg-red-500 text-white" :
                                  "bg-gray-500 text-white"
                      }`}>
                      {rule.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Process Flow */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
              <span className="text-2xl">🔄</span> Reconciliation Process Flow
            </h3>
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {[
                { step: 1, title: "Upload Files", desc: "ADAM & STANLEY Excel files", icon: "📤" },
                { step: 2, title: "Classify", desc: "Map transaction types", icon: "🏷️" },
                { step: 3, title: "Aggregate", desc: "Sum by category", icon: "📊" },
                { step: 4, title: "Compare", desc: "Calculate differences", icon: "⚖️" },
                { step: 5, title: "Results", desc: "View reconciliation", icon: "✅" },
              ].map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center text-2xl mb-2 mx-auto">
                      {item.icon}
                    </div>
                    <p className="font-bold text-gray-800 dark:text-white">{item.title}</p>
                    <p className="text-xs text-gray-500">{item.desc}</p>
                  </div>
                  {index < 4 && (
                    <div className="hidden md:block text-3xl text-gray-300">→</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex flex-wrap justify-center gap-4">
        <a
          href="/results"
          className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-blue-600 hover:to-blue-700 transition font-semibold"
        >
          View Results
        </a>
        <a
          href="/reference-check"
          className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-purple-600 hover:to-purple-700 transition font-semibold"
        >
          Reference Check
        </a>
        <a
          href="/upload"
          className="bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-green-600 hover:to-green-700 transition font-semibold"
        >
          Upload New Files
        </a>
      </div>
    </div>
  );
}

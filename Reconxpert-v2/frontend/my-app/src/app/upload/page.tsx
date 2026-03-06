"use client";

import { useState, useRef, useEffect } from "react";

interface ClassificationRule {
  pattern: string;
  category: string;
}

const DEFAULT_CATEGORIES = [
  "INVOICE",
  "PAYMENT",
  "JOURNAL",
  "CREDIT NOTE",
  "DEBIT NOTE",
  "TDS",
  "UNKNOWN",
  "OPENING BALANCE",
  "CLOSING BALANCE"
];

const DEFAULT_ADAM_RULES: ClassificationRule[] = [
  { pattern: "INV BGL - SPARES", category: "INVOICE" },
  { pattern: "INV BGL - SERVICE", category: "INVOICE" },
  { pattern: "INV-BGL - SPS/SER", category: "INVOICE" },
  { pattern: "INV-BGL -SPS/SER", category: "INVOICE" },
  { pattern: "RECEIPT - BGL", category: "PAYMENT" },
  { pattern: "JOURNAL", category: "JOURNAL" },
  { pattern: "CREDIT NOTE - BGL", category: "CREDIT NOTE" },
  { pattern: "TDS", category: "TDS" },
];

const DEFAULT_STANLEY_RULES: ClassificationRule[] = [
  { pattern: "PU", category: "INVOICE" },
  { pattern: "BT", category: "PAYMENT" },
  { pattern: "JOURNAL", category: "JOURNAL" },
  { pattern: "CN", category: "CREDIT NOTE" },
  { pattern: "DN", category: "DEBIT NOTE" },
  { pattern: "TDS", category: "TDS" },
];

export default function UploadPage() {
  const [adamFile, setAdamFile] = useState<File | null>(null);
  const [stanleyFile, setStanleyFile] = useState<File | null>(null);
  const [adamCompanyName, setAdamCompanyName] = useState<string>("Company A");
  const [stanleyCompanyName, setStanleyCompanyName] = useState<string>("Company B");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");

  // Classification rules state
  const [adamRules, setAdamRules] = useState<ClassificationRule[]>(DEFAULT_ADAM_RULES);
  const [stanleyRules, setStanleyRules] = useState<ClassificationRule[]>(DEFAULT_STANLEY_RULES);
  const [showRulesConfig, setShowRulesConfig] = useState(false);
  // Editable categories state
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const initialCategoriesRef = useRef<string[]>(DEFAULT_CATEGORIES.slice());

  // Column name configuration
  const [adamConfig, setAdamConfig] = useState({
    typeColumn: "Vch Type",
    debitColumn: "Debit",
    creditColumn: "Credit",
    referenceColumn: ""
  });
  const [stanleyConfig, setStanleyConfig] = useState({
    typeColumn: "Doc Type",
    debitColumn: "Debitt",
    creditColumn: "Credit",
    referenceColumn: ""
  });

  // Load saved configuration from localStorage on mount
  useEffect(() => {
    const savedAdamCompanyName = localStorage.getItem("adamCompanyName");
    const savedStanleyCompanyName = localStorage.getItem("stanleyCompanyName");
    const savedAdamRules = localStorage.getItem("adamRules");
    const savedStanleyRules = localStorage.getItem("stanleyRules");
    const savedCategories = localStorage.getItem("categories");
    const savedAdamConfig = localStorage.getItem("adamConfig");
    const savedStanleyConfig = localStorage.getItem("stanleyConfig");

    if (savedAdamCompanyName) setAdamCompanyName(savedAdamCompanyName);
    if (savedStanleyCompanyName) setStanleyCompanyName(savedStanleyCompanyName);
    if (savedAdamRules) setAdamRules(JSON.parse(savedAdamRules));
    if (savedStanleyRules) setStanleyRules(JSON.parse(savedStanleyRules));
    if (savedCategories) setCategories(JSON.parse(savedCategories));
    if (savedAdamConfig) setAdamConfig(JSON.parse(savedAdamConfig));
    if (savedStanleyConfig) setStanleyConfig(JSON.parse(savedStanleyConfig));
  }, []);

  // Save configuration to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("adamCompanyName", adamCompanyName);
  }, [adamCompanyName]);

  useEffect(() => {
    localStorage.setItem("stanleyCompanyName", stanleyCompanyName);
  }, [stanleyCompanyName]);

  useEffect(() => {
    localStorage.setItem("adamRules", JSON.stringify(adamRules));
  }, [adamRules]);

  useEffect(() => {
    localStorage.setItem("stanleyRules", JSON.stringify(stanleyRules));
  }, [stanleyRules]);

  useEffect(() => {
    localStorage.setItem("categories", JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem("adamConfig", JSON.stringify(adamConfig));
  }, [adamConfig]);

  useEffect(() => {
    localStorage.setItem("stanleyConfig", JSON.stringify(stanleyConfig));
  }, [stanleyConfig]);

  const handleAdamFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAdamFile(e.target.files[0]);
    }
  };

  const handleStanleyFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setStanleyFile(e.target.files[0]);
    }
  };

  const addRule = (type: "adam" | "stanley") => {
    const newRule = { pattern: "", category: "UNKNOWN" };
    if (type === "adam") {
      setAdamRules([...adamRules, newRule]);
    } else {
      setStanleyRules([...stanleyRules, newRule]);
    }
  };

  const updateCategory = (index: number, value: string) => {
    const updated = [...categories];
    updated[index] = value;
    setCategories(updated);
  };

  const addCategory = () => {
    setCategories([...categories, ""]);
    initialCategoriesRef.current = [...initialCategoriesRef.current, ""];
  };

  const applyCategoriesToRules = () => {
    const oldCats = initialCategoriesRef.current;
    const newCats = categories;

    const mapOldToNew = new Map<string, string>();
    for (let i = 0; i < Math.max(oldCats.length, newCats.length); i++) {
      const oldVal = oldCats[i] ?? "";
      const newVal = newCats[i] ?? oldVal ?? "";
      if (oldVal && oldVal !== newVal) mapOldToNew.set(oldVal, newVal);
    }

    const mapRule = (rules: ClassificationRule[]) =>
      rules.map((r) => ({ ...r, category: mapOldToNew.get(r.category) ?? r.category }));

    setAdamRules((rs) => mapRule(rs));
    setStanleyRules((rs) => mapRule(rs));

    // Update the initial reference for future edits
    initialCategoriesRef.current = newCats.slice();
  };

  const removeRule = (type: "adam" | "stanley", index: number) => {
    if (type === "adam") {
      setAdamRules(adamRules.filter((_, i) => i !== index));
    } else {
      setStanleyRules(stanleyRules.filter((_, i) => i !== index));
    }
  };

  const updateRule = (type: "adam" | "stanley", index: number, field: "pattern" | "category", value: string) => {
    if (type === "adam") {
      const updated = [...adamRules];
      updated[index][field] = value;
      setAdamRules(updated);
    } else {
      const updated = [...stanleyRules];
      updated[index][field] = value;
      setStanleyRules(updated);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adamFile || !stanleyFile) {
      alert("Please select both ADAM and STANLEY ledger files");
      return;
    }

    setUploading(true);
    setUploadStatus("Uploading files...");

    try {
      // Do not automatically reset stored reconciliation data; keep uploaded data until user resets

      const formData = new FormData();
      formData.append("adamFile", adamFile);
      formData.append("stanleyFile", stanleyFile);

      // Add company names
      formData.append("adamCompanyName", adamCompanyName);
      formData.append("stanleyCompanyName", stanleyCompanyName);

      // Add classification rules and column config as JSON
      formData.append("adamRules", JSON.stringify(adamRules));
      formData.append("stanleyRules", JSON.stringify(stanleyRules));
      formData.append("adamConfig", JSON.stringify(adamConfig));
      formData.append("stanleyConfig", JSON.stringify(stanleyConfig));

      const response = await fetch("http://127.0.0.1:8005/upload", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        setUploadStatus("Files uploaded and processed successfully!");
        setTimeout(() => {
          window.location.href = "/results";
        }, 1500);
      } else {
        const error = await response.json();
        setUploadStatus(`Upload failed: ${error.detail || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Upload error:", error);
      setUploadStatus("An error occurred during upload. Make sure the backend server is running.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-2 text-center text-gray-800 dark:text-white">
          Upload Reconciliation Files
        </h1>
        <p className="text-center text-gray-600 dark:text-gray-300 mb-8">
          Upload separate Excel files for your company ledgers
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Upload Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">📁 Select Files</h2>

            <div className="grid md:grid-cols-2 gap-6">
              {/* ADAM File Upload */}
              <div className="border-2 border-blue-200 dark:border-blue-800 rounded-lg p-4 bg-blue-50 dark:bg-blue-900/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    1
                  </div>
                  <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200">
                    {adamCompanyName} Ledger File
                  </h3>
                </div>
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Company Name</label>
                  <input
                    type="text"
                    value={adamCompanyName}
                    onChange={(e) => setAdamCompanyName(e.target.value)}
                    placeholder="Enter company name"
                    className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                  />
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleAdamFileChange}
                  className="w-full p-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none bg-white dark:bg-gray-700 dark:border-gray-600 text-sm"
                />
                {adamFile && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="truncate">{adamFile.name}</span>
                  </div>
                )}
              </div>

              {/* STANLEY File Upload */}
              <div className="border-2 border-green-200 dark:border-green-800 rounded-lg p-4 bg-green-50 dark:bg-green-900/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    2
                  </div>
                  <h3 className="text-lg font-semibold text-green-800 dark:text-green-200">
                    {stanleyCompanyName} Ledger File
                  </h3>
                </div>
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Company Name</label>
                  <input
                    type="text"
                    value={stanleyCompanyName}
                    onChange={(e) => setStanleyCompanyName(e.target.value)}
                    placeholder="Enter company name"
                    className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                  />
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleStanleyFileChange}
                  className="w-full p-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none bg-white dark:bg-gray-700 dark:border-gray-600 text-sm"
                />
                {stanleyFile && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="truncate">{stanleyFile.name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Configuration Toggle */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <button
              type="button"
              onClick={() => setShowRulesConfig(!showRulesConfig)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">⚙️</span>
                <div>
                  <h2 className="text-xl font-bold text-gray-800 dark:text-white">Classification Configuration</h2>
                  <p className="text-sm text-gray-500">Configure column names and classification rules</p>
                </div>
              </div>
              <svg
                className={`w-6 h-6 transform transition-transform ${showRulesConfig ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showRulesConfig && (
              <div className="mt-6 space-y-8">
                {/* Editable Categories */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold">Edit Categories</h3>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={addCategory} className="text-xs bg-gray-200 px-2 py-1 rounded">+ Add Category</button>
                      <button type="button" onClick={applyCategoriesToRules} className="text-xs bg-blue-500 text-white px-2 py-1 rounded">Apply to Rules</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {categories.map((cat, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={cat}
                          onChange={(e) => updateCategory(idx, e.target.value)}
                          className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Edit category names (e.g., rename &quot;INVOICE&quot; to &quot;Sales Invoice&quot;). Click <strong>Apply to Rules</strong> to update existing rule mappings.</p>
                </div>
                {/* Column Configuration */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* ADAM Column Config */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">{adamCompanyName} Column Names</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Type Column</label>
                        <input
                          type="text"
                          value={adamConfig.typeColumn}
                          onChange={(e) => setAdamConfig({ ...adamConfig, typeColumn: e.target.value })}
                          className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Debit Column</label>
                          <input
                            type="text"
                            value={adamConfig.debitColumn}
                            onChange={(e) => setAdamConfig({ ...adamConfig, debitColumn: e.target.value })}
                            className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Credit Column</label>
                          <input
                            type="text"
                            value={adamConfig.creditColumn}
                            onChange={(e) => setAdamConfig({ ...adamConfig, creditColumn: e.target.value })}
                            className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                          Reference Column (for matching)
                        </label>
                        <input
                          type="text"
                          value={adamConfig.referenceColumn}
                          onChange={(e) => setAdamConfig({ ...adamConfig, referenceColumn: e.target.value })}
                          placeholder="e.g., Reference No, Invoice No"
                          className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                        />
                      </div>
                    </div>
                  </div>

                  {/* STANLEY Column Config */}
                  <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                    <h3 className="font-semibold text-green-800 dark:text-green-200 mb-3">{stanleyCompanyName} Column Names</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Type Column</label>
                        <input
                          type="text"
                          value={stanleyConfig.typeColumn}
                          onChange={(e) => setStanleyConfig({ ...stanleyConfig, typeColumn: e.target.value })}
                          className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Debit Column</label>
                          <input
                            type="text"
                            value={stanleyConfig.debitColumn}
                            onChange={(e) => setStanleyConfig({ ...stanleyConfig, debitColumn: e.target.value })}
                            className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Credit Column</label>
                          <input
                            type="text"
                            value={stanleyConfig.creditColumn}
                            onChange={(e) => setStanleyConfig({ ...stanleyConfig, creditColumn: e.target.value })}
                            className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Reference Column (for matching)</label>
                        <input
                          type="text"
                          value={stanleyConfig.referenceColumn}
                          onChange={(e) => setStanleyConfig({ ...stanleyConfig, referenceColumn: e.target.value })}
                          placeholder="e.g., Reference No, Invoice No"
                          className="w-full p-2 border rounded text-sm bg-white dark:bg-gray-700"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Classification Rules */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* ADAM Rules */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-blue-800 dark:text-blue-200">{adamCompanyName} Classification Rules</h3>
                      <button
                        type="button"
                        onClick={() => addRule("adam")}
                        className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                      >
                        + Add Rule
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {adamRules.map((rule, index) => (
                        <div key={index} className="flex items-center gap-2 bg-white dark:bg-gray-700 p-2 rounded">
                          <input
                            type="text"
                            value={rule.pattern}
                            onChange={(e) => updateRule("adam", index, "pattern", e.target.value)}
                            placeholder="Pattern (e.g., INV BGL)"
                            className="flex-1 p-1 border rounded text-xs bg-gray-50 dark:bg-gray-600"
                          />
                          <span className="text-gray-400">→</span>
                          <select
                            value={rule.category}
                            onChange={(e) => updateRule("adam", index, "category", e.target.value)}
                            className="p-1 border rounded text-xs bg-gray-50 dark:bg-gray-600"
                          >
                            {categories.map((cat, ci) => (
                              <option key={ci} value={cat}>{cat}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => removeRule("adam", index)}
                            className="text-red-500 hover:text-red-700 p-1"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* STANLEY Rules */}
                  <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-green-800 dark:text-green-200">{stanleyCompanyName} Classification Rules</h3>
                      <button
                        type="button"
                        onClick={() => addRule("stanley")}
                        className="text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600"
                      >
                        + Add Rule
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {stanleyRules.map((rule, index) => (
                        <div key={index} className="flex items-center gap-2 bg-white dark:bg-gray-700 p-2 rounded">
                          <input
                            type="text"
                            value={rule.pattern}
                            onChange={(e) => updateRule("stanley", index, "pattern", e.target.value)}
                            placeholder="Pattern (e.g., PU)"
                            className="flex-1 p-1 border rounded text-xs bg-gray-50 dark:bg-gray-600"
                          />
                          <span className="text-gray-400">→</span>
                          <select
                            value={rule.category}
                            onChange={(e) => updateRule("stanley", index, "category", e.target.value)}
                            className="p-1 border rounded text-xs bg-gray-50 dark:bg-gray-600"
                          >
                            {categories.map((cat, ci) => (
                              <option key={ci} value={cat}>{cat}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => removeRule("stanley", index)}
                            className="text-red-500 hover:text-red-700 p-1"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Info Box */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    <strong>💡 Tip:</strong> Rules are matched in order. If a value contains the pattern, it will be assigned to that category.
                    Values not matching any rule will be classified as &quot;UNKNOWN&quot;.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Upload Status */}
          {uploadStatus && (
            <div className={`p-4 rounded-lg ${uploadStatus.includes("success")
              ? "bg-green-100 text-green-800 border border-green-200"
              : uploadStatus.includes("failed") || uploadStatus.includes("error")
                ? "bg-red-100 text-red-800 border border-red-200"
                : "bg-blue-100 text-blue-800 border border-blue-200"
              }`}>
              {uploadStatus}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={uploading || !adamFile || !stanleyFile}
              className="flex-1 bg-gradient-to-r from-blue-500 to-green-500 text-white px-6 py-4 rounded-lg shadow-lg hover:from-blue-600 hover:to-green-600 transition disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed font-semibold text-lg"
            >
              {uploading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </span>
              ) : (
                "Upload & Reconcile"
              )}
            </button>
            <a
              href="/"
              className="bg-gray-500 text-white px-6 py-4 rounded-lg shadow-lg hover:bg-gray-600 transition text-center font-semibold"
            >
              Cancel
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}

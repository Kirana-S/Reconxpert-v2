"use client";

import Image from "next/image";

export default function Home() {
  const handleReset = async () => {
    const confirmed = confirm("This will clear all reconciliation data and saved configurations. Are you sure?");
    if (!confirmed) return;

    try {
      // Clear backend data
      const resp = await fetch("http://127.0.0.1:8005/reset");
      if (resp.ok) {
        // Clear localStorage (saved form configurations)
        localStorage.removeItem("adamCompanyName");
        localStorage.removeItem("stanleyCompanyName");
        localStorage.removeItem("adamRules");
        localStorage.removeItem("stanleyRules");
        localStorage.removeItem("categories");
        localStorage.removeItem("adamConfig");
        localStorage.removeItem("stanleyConfig");

        alert("All data and configurations cleared successfully!");
      } else {
        alert("Failed to reset data.");
      }
    } catch (e) {
      alert("Failed to reset data.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      {/* Hero Section */}
      <section className="py-16 px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-6">
            <span className="text-6xl">📊</span>
          </div>
          <h1 className="text-5xl font-extrabold text-gray-800 dark:text-white mb-4">
            Reconciliation App
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Streamline your financial reconciliation process. Upload ledger files from two companies,
            compare transactions, and identify discrepancies with ease.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="/upload"
              className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-lg shadow-lg hover:from-blue-700 hover:to-blue-800 transition font-semibold text-lg flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Start Reconciliation
            </a>
            <a
              href="/results"
              className="bg-white dark:bg-gray-700 text-gray-800 dark:text-white px-8 py-4 rounded-lg shadow-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition font-semibold text-lg border border-gray-200 dark:border-gray-600 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              View Results
            </a>
            <button
              onClick={handleReset}
              className="bg-red-600 text-white px-6 py-4 rounded-lg shadow-lg hover:bg-red-700 transition font-semibold text-lg flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6h18M8 6v12a2 2 0 002 2h4a2 2 0 002-2V6" />
              </svg>
              Reset Data
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-8 bg-white dark:bg-gray-800">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-800 dark:text-white mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📤</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                1. Upload Files
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Upload Excel ledger files from both companies. Configure column mappings and classification rules as needed.
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">⚙️</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                2. Auto Processing
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                The system automatically classifies transactions, aggregates totals, and calculates differences between ledgers.
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📊</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                3. View Results
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Review detailed comparison reports, identify mismatches, and export results to Excel for further analysis.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-8">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-800 dark:text-white mb-12">
            Key Features
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">🔄</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-1">
                    Flexible Classification
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">
                    Customize classification rules to match your transaction types. Add, edit, or remove mapping rules easily.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">📈</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-1">
                    Detailed Insights
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">
                    View comprehensive breakdown of how calculations were performed, including transaction counts and totals.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">⚡</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-1">
                    Instant Processing
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">
                    Upload your files and get results instantly. No waiting for manual processing or complex setups.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">📥</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-1">
                    Export to Excel
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">
                    Download reconciliation results as Excel files for record-keeping, sharing, or further analysis.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-8 bg-gradient-to-r from-blue-600 to-green-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Reconcile?
          </h2>
          <p className="text-blue-100 mb-8 text-lg">
            Start your reconciliation process now and identify discrepancies in minutes.
          </p>
          <a
            href="/upload"
            className="inline-block bg-white text-blue-600 px-8 py-4 rounded-lg shadow-lg hover:bg-gray-100 transition font-semibold text-lg"
          >
            Get Started Now
          </a>
        </div>
      </section>
    </div>
  );
}

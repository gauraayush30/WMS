import React, { useState } from "react";
import { Bar } from "react-chartjs-2";
import "./ProductMetricsTab.css";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const API = "http://127.0.0.1:8000";

function ProductMetricsTab() {
  const today = new Date().toISOString().split("T")[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const [startDate, setStartDate] = useState(thirtyDaysAgo);
  const [endDate, setEndDate] = useState(today);
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fetched, setFetched] = useState(false);

  const fetchMetrics = async () => {
    if (!startDate || !endDate) {
      setError("Please select both start and end dates.");
      return;
    }
    if (startDate > endDate) {
      setError("Start date cannot be after end date.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `${API}/product-metrics?start_date=${startDate}&end_date=${endDate}`
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to fetch metrics");
      }
      const data = await res.json();
      setMetrics(data.metrics || []);
      setFetched(true);
    } catch (e) {
      setError(e.message || "Error fetching metrics");
    } finally {
      setLoading(false);
    }
  };

  // Compute highlights
  const mostSold =
    metrics.length > 0
      ? metrics.reduce((a, b) => (b.total_sales > a.total_sales ? b : a))
      : null;

  const leastSold =
    metrics.length > 0
      ? metrics.reduce((a, b) => (b.total_sales < a.total_sales ? b : a))
      : null;

  const totalSalesAll = metrics.reduce((sum, m) => sum + (m.total_sales || 0), 0);
  const totalPurchasesAll = metrics.reduce(
    (sum, m) => sum + (m.total_purchases || 0),
    0
  );

  const chartData = {
    labels: metrics.map((m) => m.sku_id),
    datasets: [
      {
        label: "Total Sales",
        data: metrics.map((m) => m.total_sales),
        backgroundColor: "rgba(25, 118, 210, 0.75)",
        borderColor: "#1976d2",
        borderWidth: 1,
        borderRadius: 6,
      },
      {
        label: "Total Purchases",
        data: metrics.map((m) => m.total_purchases),
        backgroundColor: "rgba(46, 125, 50, 0.7)",
        borderColor: "#2e7d32",
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  const chartOpts = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      tooltip: {
        callbacks: {
          title: (items) => {
            const idx = items[0].dataIndex;
            return `${metrics[idx].sku_id} — ${metrics[idx].sku_name}`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1 },
      },
    },
  };

  return (
    <div className="metrics-container">
      {/* Title bar */}
      <div className="metrics-title-bar">
        <div>
          <h2 className="metrics-title">Product Metrics</h2>
          <p className="metrics-subtitle">
            Analyse total sales &amp; purchases across all SKUs for a date range
          </p>
        </div>
      </div>

      {/* Date picker controls */}
      <div className="metrics-controls">
        <div className="control-group">
          <label htmlFor="metrics-start">Start Date</label>
          <input
            id="metrics-start"
            type="date"
            className="metrics-date-input"
            value={startDate}
            max={endDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div className="control-group">
          <label htmlFor="metrics-end">End Date</label>
          <input
            id="metrics-end"
            type="date"
            className="metrics-date-input"
            value={endDate}
            min={startDate}
            max={today}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <button
          className="refresh-btn"
          onClick={fetchMetrics}
          disabled={loading}
          style={{ alignSelf: "flex-end" }}
        >
          {loading ? "Loading\u2026" : "Generate Report"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading && <p className="loading">Fetching metrics&hellip;</p>}

      {!loading && fetched && metrics.length === 0 && (
        <p className="no-data">No transactions found for the selected period.</p>
      )}

      {!loading && metrics.length > 0 && (
        <>
          {/* Summary cards */}
          <div className="status-cards">
            <div className="card">
              <span className="card-label">Period</span>
              <span className="card-value" style={{ fontSize: "1rem" }}>
                {startDate} &rarr; {endDate}
              </span>
            </div>
            <div className="card">
              <span className="card-label">Total Sales (all SKUs)</span>
              <span className="card-value">{totalSalesAll}</span>
            </div>
            <div className="card">
              <span className="card-label">Total Purchases (all SKUs)</span>
              <span className="card-value">{totalPurchasesAll}</span>
            </div>
          </div>

          {/* Most / Least sold highlight cards */}
          <div className="metrics-highlight-row">
            {mostSold && (
              <div className="metrics-highlight-card metrics-highlight-top">
                <div className="metrics-highlight-icon">🏆</div>
                <div className="metrics-highlight-body">
                  <span className="metrics-highlight-label">Most Sold</span>
                  <span className="metrics-highlight-sku">
                    {mostSold.sku_id} — {mostSold.sku_name}
                  </span>
                  <span className="metrics-highlight-qty">
                    {mostSold.total_sales} units sold
                  </span>
                </div>
              </div>
            )}

            {leastSold && metrics.length > 1 && (
              <div className="metrics-highlight-card metrics-highlight-bottom">
                <div className="metrics-highlight-icon">📉</div>
                <div className="metrics-highlight-body">
                  <span className="metrics-highlight-label">Least Sold</span>
                  <span className="metrics-highlight-sku">
                    {leastSold.sku_id} — {leastSold.sku_name}
                  </span>
                  <span className="metrics-highlight-qty">
                    {leastSold.total_sales} units sold
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Bar chart */}
          <div className="chart-box">
            <Bar data={chartData} options={chartOpts} />
          </div>

          {/* Data table */}
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>SKU ID</th>
                  <th>SKU Name</th>
                  <th>Total Sales</th>
                  <th>Total Purchases</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((m, i) => (
                  <tr
                    key={i}
                    className={
                      mostSold && m.sku_id === mostSold.sku_id
                        ? "metrics-row-top"
                        : leastSold &&
                          m.sku_id === leastSold.sku_id &&
                          metrics.length > 1
                          ? "metrics-row-bottom"
                          : ""
                    }
                  >
                    <td>{m.sku_id}</td>
                    <td>{m.sku_name}</td>
                    <td>{m.total_sales}</td>
                    <td>{m.total_purchases}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!fetched && !loading && (
        <div className="metrics-empty-state">
          <div className="metrics-empty-icon">📊</div>
          <p>Select a date range and click <strong>Generate Report</strong> to view metrics.</p>
        </div>
      )}
    </div>
  );
}

export default ProductMetricsTab;


/* ==========================================
   CLOUDOPS 360 - REAL SYSTEM MONITORING
   Data source: Flask API + Python psutil
   Features: Metrics, Alerts and Incidents
========================================== */

const API_URL = "/api/metrics";
const UPDATE_INTERVAL = 5000;
const MAX_READINGS = 10;

// Dashboard elements
const cpuElement = document.getElementById("cpuValue");
const memoryElement = document.getElementById("memoryValue");

const cpuRing = document.getElementById("cpuRing");
const memoryRing = document.getElementById("memoryRing");

const cpuStatus = document.getElementById("cpuStatus");
const memoryStatus = document.getElementById("memoryStatus");

const cpuChartValue = document.getElementById("cpuChartValue");
const memoryChartValue = document.getElementById("memoryChartValue");

const diskRing = document.querySelector(".disk-ring");
const networkRing = document.querySelector(".network-ring");

const storageRows = document.querySelectorAll(".storage-row");
const networkBars = document.querySelectorAll(".bandwidth-bars span");

const networkPanel = document.querySelector(
    ".charts-grid .chart-panel:nth-child(4)"
);

// Dynamic alert and incident containers
const alertsList = document.getElementById("alertsList");
const incidentsList = document.getElementById("incidentsList");

// Chart history
const labels = [];
const cpuReadings = [];
const memoryReadings = [];


// ==========================================
// CHART CONFIGURATION
// ==========================================

function createChartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,

        interaction: {
            intersect: false,
            mode: "index"
        },

        plugins: {
            legend: {
                display: false
            }
        },

        scales: {
            x: {
                ticks: {
                    color: "#9293a8",
                    font: { size: 10 },
                    maxTicksLimit: 5,
                    autoSkip: true,
                    maxRotation: 0
                },
                grid: {
                    display: false
                }
            },

            y: {
                min: 0,
                max: 100,
                ticks: {
                    color: "#9293a8",
                    stepSize: 25,
                    callback: value => value + "%"
                },
                grid: {
                    color: "#242536"
                }
            }
        }
    };
}


// CPU chart
const cpuChart = new Chart(
    document.getElementById("cpuChart"),
    {
        type: "line",
        data: {
            labels: [...labels],
            datasets: [{
                label: "CPU Usage",
                data: [...cpuReadings],
                borderColor: "#b9a5ff",
                backgroundColor: "rgba(185, 165, 255, 0.12)",
                borderWidth: 2,
                fill: true,
                tension: 0.35,
                pointRadius: 2,
                pointHoverRadius: 5
            }]
        },
        options: createChartOptions()
    }
);


// Memory chart
const memoryChart = new Chart(
    document.getElementById("memoryChart"),
    {
        type: "line",
        data: {
            labels: [...labels],
            datasets: [{
                label: "Memory Usage",
                data: [...memoryReadings],
                borderColor: "#20d5cc",
                backgroundColor: "rgba(32, 213, 204, 0.12)",
                borderWidth: 2,
                fill: true,
                tension: 0.35,
                pointRadius: 2,
                pointHoverRadius: 5
            }]
        },
        options: createChartOptions()
    }
);


// ==========================================
// RESOURCE GAUGES AND STATUS
// ==========================================

function updateGauge(element, value, color) {
    if (!element) return;

    const safeValue = Math.max(0, Math.min(100, value));

    element.style.background =
        `conic-gradient(${color} ${safeValue}%, #292a35 ${safeValue}%)`;
}


function updateStatus(element, value, warning, critical) {
    if (!element) return;

    if (value >= critical) {
        element.textContent = "Critical";
        element.style.color = "#fb5368";
    } else if (value >= warning) {
        element.textContent = "Warning";
        element.style.color = "#fbbf24";
    } else {
        element.textContent = "Normal";
        element.style.color = "#4ade80";
    }
}


// ==========================================
// CHART UPDATES
// ==========================================

function updateChart(chart, value, timestamp) {
    chart.data.labels.push(timestamp);
    chart.data.datasets[0].data.push(value);

    while (chart.data.labels.length > MAX_READINGS) {
        chart.data.labels.shift();
        chart.data.datasets[0].data.shift();
    }

    chart.update("none");
}


// ==========================================
// DISK MONITORING
// ==========================================

function updateDisk(diskUsage) {
    if (!diskRing || storageRows.length === 0) return;

    const diskValue = Math.max(0, Math.min(100, diskUsage));

    updateGauge(diskRing, diskValue, "#fbbf24");

    const diskNumber = diskRing.querySelector("span");
    const diskStatus = diskRing.parentElement.querySelector("strong");

    if (diskNumber) {
        diskNumber.textContent = diskValue.toFixed(1) + "%";
    }

    if (diskStatus) {
        updateStatus(diskStatus, diskValue, 90, 95);
    }

    // Display actual C: drive usage
    const firstRow = storageRows[0];

    firstRow.children[0].textContent = "C: Drive";

    const fill = firstRow.querySelector(".storage-fill");
    const percentage = firstRow.querySelector("strong");

    if (fill) {
        fill.style.width = diskValue + "%";
    }

    if (percentage) {
        percentage.textContent = diskValue.toFixed(1) + "%";
    }

    // Hide fictional storage categories
    storageRows.forEach((row, index) => {
        if (index > 0) {
            row.style.display = "none";
        }
    });
}


// ==========================================
// NETWORK MONITORING
// ==========================================

function updateNetwork(upload, download) {
    const totalTraffic = upload + download;

    if (networkRing) {
        const networkNumber = networkRing.querySelector("span");
        const networkStatus = networkRing.parentElement.querySelector("strong");

        if (networkNumber) {
            networkNumber.textContent = "LIVE";
        }

        if (networkStatus) {
            networkStatus.textContent = "Monitoring";
            networkStatus.style.color = "#20d5cc";
        }
    }

    if (networkPanel) {
        const value = networkPanel.querySelector(".chart-value");

        if (value) {
            value.textContent =
                `↓ ${download.toFixed(2)} KB/s  ↑ ${upload.toFixed(2)} KB/s`;
        }
    }

    // Visual representation of current traffic
    const trafficScale = Math.min(totalTraffic / 100, 1);

    networkBars.forEach((bar, index) => {
        const variation =
            0.35 + (index / Math.max(networkBars.length, 1)) * 0.65;

        const height = Math.max(4, trafficScale * variation * 100);

        bar.style.height = height + "%";
    });
}


// ==========================================
// DYNAMIC ALERTS
// ==========================================

function renderAlerts(alerts) {
    if (!alertsList) return;

    alertsList.replaceChildren();

    if (!alerts || alerts.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "muted-text";
        emptyMessage.textContent =
            "No active alerts. All monitored resources are within thresholds.";

        alertsList.appendChild(emptyMessage);
        return;
    }

    alerts.forEach(alert => {
        const row = document.createElement("div");
        row.className = "alert-row";

        const indicator = document.createElement("span");
        indicator.className = "alert-indicator";

        indicator.classList.add(
            alert.severity === "Critical"
                ? "critical-indicator"
                : "warning-indicator"
        );

        const details = document.createElement("div");

        const title = document.createElement("strong");
        title.textContent = alert.title;

        const message = document.createElement("p");
        message.textContent = alert.message;

        details.appendChild(title);
        details.appendChild(message);

        const time = document.createElement("span");
        time.className = "alert-time";
        time.textContent = alert.timestamp || "Just now";

        row.appendChild(indicator);
        row.appendChild(details);
        row.appendChild(time);

        alertsList.appendChild(row);
    });
}


// ==========================================
// DYNAMIC INCIDENTS
// ==========================================

function renderIncidents(incidents) {
    if (!incidentsList) return;

    incidentsList.replaceChildren();

    if (!incidents || incidents.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "muted-text";
        emptyMessage.textContent =
            "No incidents recorded. Your monitoring system is stable.";

        incidentsList.appendChild(emptyMessage);
        return;
    }

    // Keep the latest version of each incident.
    // A resolved incident may have an older Investigating entry.
    const uniqueIncidents = [];
    const seenIds = new Set();

    incidents.forEach(incident => {
        if (!seenIds.has(incident.id)) {
            seenIds.add(incident.id);
            uniqueIncidents.push(incident);
        }
    });

    uniqueIncidents.forEach(incident => {
        const row = document.createElement("div");
        row.className = "incident-row";

        const details = document.createElement("div");

        const title = document.createElement("strong");
        title.textContent = `${incident.id} · ${incident.title}`;

        const message = document.createElement("p");
        message.textContent = incident.message || incident.metric || "";

        details.appendChild(title);
        details.appendChild(message);

        const status = document.createElement("span");
        status.className = "incident-status";

        const incidentStatus = incident.status || "Open";

        status.textContent = incidentStatus;

        const statusClass = incidentStatus
            .toLowerCase()
            .replace(/\s+/g, "-");

        status.classList.add(statusClass);

        row.appendChild(details);
        row.appendChild(status);

        incidentsList.appendChild(row);
    });
}


// ==========================================
// ENVIRONMENT LABELS
// ==========================================

function updateEnvironmentLabels() {
    const badge = document.querySelector(".environment-badge");
    const footer = document.querySelector(".dashboard-footer span");
    const systemStatus = document.querySelector(".system-status");

    if (badge) {
        badge.textContent = "● LOCAL SYSTEM · LIVE";
    }

    if (footer) {
        footer.textContent =
            "Live metrics from this Windows computer · Dynamic alerts and incidents";
    }

    if (systemStatus) {
        systemStatus.textContent = "● System Monitoring Active";
    }

    const serverCategory = document.querySelector(".server-category");

    if (serverCategory) {
        serverCategory.textContent = "LOCAL SYSTEM / MONITORING";
    }

    const serverHeading = document.querySelector(".ip-address");

    if (serverHeading) {
        serverHeading.textContent = "Windows Host";
    }

    const ipPanel = document.querySelector(".ip-panel");
    const description = ipPanel?.querySelector(".muted-text");

    if (description) {
        description.textContent = "Local computer monitoring";
    }
}


// ==========================================
// FETCH LIVE DATA FROM FLASK
// ==========================================

let requestInProgress = false;

async function fetchMonitoringData() {
    if (requestInProgress) return;

    requestInProgress = true;

    try {
        const response = await fetch(API_URL, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        // Validate metric values
        const values = [
            data.cpu,
            data.memory,
            data.disk,
            data.network_upload,
            data.network_download
        ];

        if (!values.every(value =>
            typeof value === "number" && Number.isFinite(value)
        )) {
            throw new Error("Invalid monitoring data received");
        }

        // CPU
        if (cpuElement) {
            cpuElement.textContent = data.cpu.toFixed(1) + "%";
        }

        updateGauge(cpuRing, data.cpu, "#b9a5ff");
        updateStatus(cpuStatus, data.cpu, 80, 90);

        if (cpuChartValue) {
            cpuChartValue.textContent = data.cpu.toFixed(1) + "%";
        }

        // Memory
        if (memoryElement) {
            memoryElement.textContent = data.memory.toFixed(1) + "%";
        }

        updateGauge(memoryRing, data.memory, "#33b7b1");
        updateStatus(memoryStatus, data.memory, 85, 95);

        if (memoryChartValue) {
            memoryChartValue.textContent = data.memory.toFixed(1) + "%";
        }

        // Disk and Network
        updateDisk(data.disk);
        updateNetwork(data.network_upload, data.network_download);

        // Charts
        updateChart(cpuChart, data.cpu, data.timestamp);
        updateChart(memoryChart, data.memory, data.timestamp);

        // Dynamic alerts and incidents
        renderAlerts(data.alerts || []);
        renderIncidents(data.incidents || []);

        console.log("Live monitoring data received:", data);

    } catch (error) {
        console.error("Monitoring API connection failed:", error);

        const systemStatus = document.querySelector(".system-status");

        if (systemStatus) {
            systemStatus.textContent = "● Monitoring Connection Lost";
            systemStatus.style.color = "#fb5368";
        }

    } finally {
        requestInProgress = false;
    }
}


// ==========================================
// INITIALIZE DASHBOARD
// ==========================================

updateEnvironmentLabels();

// First reading immediately
fetchMonitoringData();

// Refresh every 5 seconds
setInterval(fetchMonitoringData, UPDATE_INTERVAL);

console.log("CloudOps 360 monitoring initialized.");

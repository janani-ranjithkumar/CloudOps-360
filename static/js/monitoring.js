
const chartLabels = [];
const cpuHistory = [];
const memoryHistory = [];


const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,

    plugins: {
        legend: {
            display: false
        }
    },

    scales: {
        y: {
            min: 0,
            max: 100,

            ticks: {
                color: "#9293a8",
                callback: value => value + "%"
            },

            grid: {
                color: "#242536"
            }
        },

        x: {
            ticks: {
                color: "#9293a8",
                maxTicksLimit: 6
            },

            grid: {
                display: false
            }
        }
    }
};


// CPU CHART

const cpuChart = new Chart(
    document.getElementById("monitorCpuChart"),
    {
        type: "line",

        data: {
            labels: chartLabels,

            datasets: [{
                label: "CPU",
                data: cpuHistory,
                borderColor: "#b9a5ff",
                backgroundColor: "rgba(185, 165, 255, 0.12)",
                fill: true,
                tension: 0.35,
                pointRadius: 2
            }]
        },

        options: chartOptions
    }
);


// MEMORY CHART

const memoryChart = new Chart(
    document.getElementById("monitorMemoryChart"),
    {
        type: "line",

        data: {
            labels: chartLabels,

            datasets: [{
                label: "Memory",
                data: memoryHistory,
                borderColor: "#20d5cc",
                backgroundColor: "rgba(32, 213, 204, 0.10)",
                fill: true,
                tension: 0.35,
                pointRadius: 2
            }]
        },

        options: chartOptions
    }
);


// METRIC STATUS

function updateMetricStatus(value, elementId) {

    const element = document.getElementById(elementId);

    element.className = "metric-card-status";

    if (value >= 90) {

        element.textContent = "Critical utilization";
        element.classList.add("critical");

    } else if (value >= 80) {

        element.textContent = "High utilization";
        element.classList.add("warning");

    } else {

        element.textContent = "Within normal range";

    }
}


// NETWORK SPEED FORMAT

function formatSpeed(speed) {

    if (speed >= 1024) {
        return (speed / 1024).toFixed(2) + " MB/s";
    }

    return speed.toFixed(2) + " KB/s";
}


// FETCH LIVE METRICS

async function updateMonitoring() {

    try {

        const response = await fetch("/api/metrics");

        if (!response.ok) {
            throw new Error("Metrics API returned an error");
        }

        const data = await response.json();


        // RESOURCE VALUES

        document.getElementById("monitorCpu").textContent =
            data.cpu.toFixed(1) + "%";

        document.getElementById("monitorMemory").textContent =
            data.memory.toFixed(1) + "%";

        document.getElementById("monitorDisk").textContent =
            data.disk.toFixed(1) + "%";


        // LIVE CHART VALUES

        document.getElementById("cpuLiveValue").textContent =
            data.cpu.toFixed(1) + "%";

        document.getElementById("memoryLiveValue").textContent =
            data.memory.toFixed(1) + "%";


        // CONNECTION STATUS

        document.getElementById("monitorConnection").textContent =
            "LIVE";

        document.getElementById("monitorLastUpdate").textContent =
            "Updated at " + data.timestamp;

        document.getElementById("monitoringStatus").textContent =
            "● Monitoring Active";


        // RESOURCE HEALTH

        updateMetricStatus(data.cpu, "monitorCpuStatus");

        updateMetricStatus(data.memory, "monitorMemoryStatus");

        updateMetricStatus(data.disk, "monitorDiskStatus");


        // NETWORK SPEED

        document.getElementById("uploadSpeed").textContent =
            formatSpeed(data.network_upload);

        document.getElementById("downloadSpeed").textContent =
            formatSpeed(data.network_download);


        // UPDATE CHART DATA

        chartLabels.push(data.timestamp);

        cpuHistory.push(data.cpu);

        memoryHistory.push(data.memory);


        // KEEP ONLY LAST 20 READINGS

        if (chartLabels.length > 20) {

            chartLabels.shift();
            cpuHistory.shift();
            memoryHistory.shift();

        }


        cpuChart.update();
        memoryChart.update();


    } catch (error) {

        console.error("Monitoring error:", error);

        document.getElementById("monitoringStatus").textContent =
            "● Connection Error";

        document.getElementById("monitorConnection").textContent =
            "ERROR";

        document.getElementById("monitorLastUpdate").textContent =
            "Unable to retrieve metrics";

    }

}


// INITIALIZE MONITORING

updateMonitoring();

setInterval(updateMonitoring, 5000);

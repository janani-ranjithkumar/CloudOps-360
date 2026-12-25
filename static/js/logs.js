// ------------------------------------
// CLOUDOPS 360 - SYSTEM LOGS
// ------------------------------------

// DOM ELEMENTS

const totalLogs = document.getElementById("totalLogs");
const errorLogs = document.getElementById("errorLogs");
const warningLogs = document.getElementById("warningLogs");
const infoLogs = document.getElementById("infoLogs");

const logTableBody = document.getElementById("logTableBody");
const logSearch = document.getElementById("logSearch");

const logSeverityFilter = document.getElementById(
    "logSeverityFilter"
);

const logResourceFilter = document.getElementById(
    "logResourceFilter"
);

const logConnectionStatus = document.getElementById(
    "logConnectionStatus"
);

const logLastUpdated = document.getElementById(
    "logLastUpdated"
);

const logEmptyState = document.getElementById(
    "logEmptyState"
);


// ------------------------------------
// LOG DATA
// ------------------------------------

let allLogs = [];


// ------------------------------------
// FETCH LOGS FROM FLASK API
// ------------------------------------

async function fetchLogs() {

    try {

        const response = await fetch("/api/logs");

        if (!response.ok) {
            throw new Error("Unable to fetch system logs");
        }

        const data = await response.json();

        allLogs = data.logs || [];

        // UPDATE SUMMARY CARDS

        totalLogs.textContent = data.total ?? 0;
        errorLogs.textContent = data.errors ?? 0;
        warningLogs.textContent = data.warnings ?? 0;
        infoLogs.textContent = data.info ?? 0;

        // UPDATE CONNECTION STATUS

        logConnectionStatus.textContent = "Connected";

        logLastUpdated.textContent =
            "Last updated: " + data.timestamp;

        // DISPLAY LOGS

        applyLogFilters();

    }

    catch (error) {

        console.error("Logs API Error:", error);

        logConnectionStatus.textContent = "Disconnected";

        logTableBody.innerHTML = "";

        logEmptyState.style.display = "block";

        logEmptyState.textContent =
            "Unable to load system logs. Please check the server.";

    }

}


// ------------------------------------
// FILTER LOGS
// ------------------------------------

function applyLogFilters() {

    const searchValue = logSearch.value.toLowerCase();

    const severityValue = logSeverityFilter.value;

    const resourceValue = logResourceFilter.value;

    const filteredLogs = allLogs.filter(log => {

        const matchesSearch =
            log.id.toLowerCase().includes(searchValue) ||
            log.message.toLowerCase().includes(searchValue) ||
            log.resource.toLowerCase().includes(searchValue);

        const matchesSeverity =
            severityValue === "all" ||
            log.severity === severityValue;

        const matchesResource =
            resourceValue === "all" ||
            log.resource === resourceValue;

        return (
            matchesSearch &&
            matchesSeverity &&
            matchesResource
        );

    });

    renderLogs(filteredLogs);

}


// ------------------------------------
// RENDER LOG TABLE
// ------------------------------------

function renderLogs(logs) {

    logTableBody.innerHTML = "";

    if (logs.length === 0) {

        logEmptyState.style.display = "block";

        logEmptyState.textContent =
            allLogs.length === 0
                ? "No system logs available yet."
                : "No logs match your search or filters.";

        return;

    }

    logEmptyState.style.display = "none";

    logs.forEach(log => {

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        const timeCell = document.createElement("td");
        const severityCell = document.createElement("td");
        const resourceCell = document.createElement("td");
        const messageCell = document.createElement("td");

        idCell.textContent = log.id;
        timeCell.textContent = log.timestamp;

        // SEVERITY BADGE

        const severityBadge = document.createElement("span");

        severityBadge.textContent = log.severity;

        severityBadge.className =
            "log-severity " + log.severity.toLowerCase();

        severityCell.appendChild(severityBadge);

        resourceCell.textContent = log.resource;
        messageCell.textContent = log.message;

        row.appendChild(idCell);
        row.appendChild(timeCell);
        row.appendChild(severityCell);
        row.appendChild(resourceCell);
        row.appendChild(messageCell);

        logTableBody.appendChild(row);

    });

}


// ------------------------------------
// SEARCH AND FILTER EVENTS
// ------------------------------------

logSearch.addEventListener(
    "input",
    applyLogFilters
);

logSeverityFilter.addEventListener(
    "change",
    applyLogFilters
);

logResourceFilter.addEventListener(
    "change",
    applyLogFilters
);


// ------------------------------------
// AUTOMATIC LIVE REFRESH
// ------------------------------------

fetchLogs();

setInterval(fetchLogs, 5000);

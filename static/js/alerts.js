
// --------------------------------
// ALERT MANAGEMENT
// --------------------------------

let allAlerts = [];


// --------------------------------
// FETCH ALERT DATA
// --------------------------------

async function fetchAlerts() {

    try {

        const response = await fetch("/api/alerts");

        if (!response.ok) {
            throw new Error("Unable to retrieve alert data");
        }

        const data = await response.json();

        allAlerts = data.alerts || [];

        // UPDATE SUMMARY

        document.getElementById("totalAlerts").textContent =
            data.total;

        document.getElementById("activeAlerts").textContent =
            data.active;

        document.getElementById("criticalAlerts").textContent =
            data.critical;

        document.getElementById("resolvedAlerts").textContent =
            data.resolved;


        // UPDATE CONNECTION STATUS

        document.getElementById("alertConnectionStatus").textContent =
            "● Alerts Monitoring Active";

        document.getElementById("alertLastUpdated").textContent =
            "Last updated: " + data.timestamp;


        // DISPLAY ALERT TABLE

        filterAndDisplayAlerts();


    } catch (error) {

        console.error("Alerts error:", error);

        document.getElementById("alertConnectionStatus").textContent =
            "● Connection Error";

        document.getElementById("alertLastUpdated").textContent =
            "Unable to retrieve alerts";

    }

}


// --------------------------------
// DISPLAY ALERT TABLE
// --------------------------------

function displayAlerts(alerts) {

    const tableBody =
        document.getElementById("alertTableBody");

    const emptyState =
        document.getElementById("alertEmptyState");


    tableBody.innerHTML = "";


    if (alerts.length === 0) {

        emptyState.hidden = false;

        tableBody.innerHTML = "";

        return;

    }


    emptyState.hidden = true;


    alerts.forEach(alert => {

        const row = document.createElement("tr");

        const severityClass =
            alert.severity.toLowerCase();

        const statusClass =
            alert.status.toLowerCase();


        row.innerHTML = `

            <td class="alert-id">
                ${alert.id}
            </td>

            <td>
                <div class="alert-title">
                    ${alert.title}
                </div>

                <div class="alert-description">
                    ${alert.message}
                </div>
            </td>

            <td>
                ${alert.metric.toUpperCase()}
            </td>

            <td>
                <span class="alert-severity ${severityClass}">
                    ${alert.severity}
                </span>
            </td>

            <td>
                ${Number(alert.value).toFixed(1)}%
            </td>

            <td>
                <span class="alert-status ${statusClass}">
                    ${alert.status}
                </span>
            </td>

            <td>
                ${alert.timestamp}
            </td>

        `;


        tableBody.appendChild(row);

    });

}


// --------------------------------
// SEARCH AND FILTER ALERTS
// --------------------------------

function filterAndDisplayAlerts() {

    const searchValue =
        document.getElementById("alertSearch")
        .value.toLowerCase();

    const severityValue =
        document.getElementById("severityFilter")
        .value;

    const statusValue =
        document.getElementById("statusFilter")
        .value;

    const metricValue =
        document.getElementById("metricFilter")
        .value;


    const filteredAlerts = allAlerts.filter(alert => {

        const matchesSearch =

            alert.id.toLowerCase().includes(searchValue) ||

            alert.title.toLowerCase().includes(searchValue) ||

            alert.message.toLowerCase().includes(searchValue) ||

            alert.metric.toLowerCase().includes(searchValue);


        const matchesSeverity =

            severityValue === "all" ||

            alert.severity === severityValue;


        const matchesStatus =

            statusValue === "all" ||

            alert.status === statusValue;


        const matchesMetric =

            metricValue === "all" ||

            alert.metric === metricValue;


        return (

            matchesSearch &&

            matchesSeverity &&

            matchesStatus &&

            matchesMetric

        );

    });


    displayAlerts(filteredAlerts);

}


// --------------------------------
// EVENT LISTENERS
// --------------------------------

document.getElementById("alertSearch")
    .addEventListener("input", filterAndDisplayAlerts);


document.getElementById("severityFilter")
    .addEventListener("change", filterAndDisplayAlerts);


document.getElementById("statusFilter")
    .addEventListener("change", filterAndDisplayAlerts);


document.getElementById("metricFilter")
    .addEventListener("change", filterAndDisplayAlerts);


// --------------------------------
// INITIALIZE ALERTS
// --------------------------------

fetchAlerts();

setInterval(fetchAlerts, 5000);

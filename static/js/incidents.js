
// --------------------------------
// INCIDENT MANAGEMENT
// --------------------------------

let allIncidents = [];


// --------------------------------
// FETCH INCIDENT DATA
// --------------------------------

async function fetchIncidents() {

    try {

        const response = await fetch("/api/incidents");

        if (!response.ok) {
            throw new Error("Unable to retrieve incident data");
        }

        const data = await response.json();

        allIncidents = data.incidents || [];


        // UPDATE SUMMARY CARDS

        document.getElementById("totalIncidents").textContent =
            data.total;

        document.getElementById("openIncidents").textContent =
            data.open;

        document.getElementById("criticalIncidents").textContent =
            data.critical;

        document.getElementById("resolvedIncidents").textContent =
            data.resolved;


        // UPDATE CONNECTION STATUS

        document.getElementById("incidentConnectionStatus").textContent =
            "● Incident Monitoring Active";

        document.getElementById("incidentLastUpdated").textContent =
            "Last updated: " + data.timestamp;


        // DISPLAY INCIDENTS

        filterAndDisplayIncidents();


    } catch (error) {

        console.error("Incident error:", error);

        document.getElementById("incidentConnectionStatus").textContent =
            "● Connection Error";

        document.getElementById("incidentLastUpdated").textContent =
            "Unable to retrieve incidents";

    }

}


// --------------------------------
// DISPLAY INCIDENT TABLE
// --------------------------------

function displayIncidents(incidents) {

    const tableBody =
        document.getElementById("incidentTableBody");

    const emptyState =
        document.getElementById("incidentEmptyState");


    tableBody.innerHTML = "";


    if (incidents.length === 0) {

        emptyState.hidden = false;

        return;

    }


    emptyState.hidden = true;


    incidents.forEach(incident => {

        const row = document.createElement("tr");


        // CREATE TABLE CELLS SAFELY

        const values = [

            incident.id,

            incident.title + " — " + incident.message,

            incident.metric.toUpperCase(),

            incident.severity,

            incident.status,

            incident.created_at,

            incident.resolved_at || "--"

        ];


        values.forEach((value, index) => {

            const cell = document.createElement("td");

            cell.textContent = value;


            if (index === 0) {
                cell.classList.add("incident-id");
            }

            if (index === 3) {
                cell.classList.add(
                    "incident-severity",
                    incident.severity.toLowerCase()
                );
            }

            if (index === 4) {
                cell.classList.add(
                    "incident-status",
                    incident.status.toLowerCase()
                );
            }

            row.appendChild(cell);

        });


        tableBody.appendChild(row);

    });

}


// --------------------------------
// SEARCH AND FILTER INCIDENTS
// --------------------------------

function filterAndDisplayIncidents() {

    const searchValue =
        document.getElementById("incidentSearch")
        .value.toLowerCase();

    const severityValue =
        document.getElementById("incidentSeverityFilter")
        .value;

    const statusValue =
        document.getElementById("incidentStatusFilter")
        .value;

    const metricValue =
        document.getElementById("incidentMetricFilter")
        .value;


    const filteredIncidents = allIncidents.filter(incident => {

        const matchesSearch =

            incident.id.toLowerCase().includes(searchValue) ||

            incident.title.toLowerCase().includes(searchValue) ||

            incident.message.toLowerCase().includes(searchValue) ||

            incident.metric.toLowerCase().includes(searchValue);


        const matchesSeverity =

            severityValue === "all" ||

            incident.severity === severityValue;


        const matchesStatus =

            statusValue === "all" ||

            incident.status === statusValue;


        const matchesMetric =

            metricValue === "all" ||

            incident.metric === metricValue;


        return (

            matchesSearch &&

            matchesSeverity &&

            matchesStatus &&

            matchesMetric

        );

    });


    displayIncidents(filteredIncidents);

}


// --------------------------------
// EVENT LISTENERS
// --------------------------------

document.getElementById("incidentSearch")
    .addEventListener("input", filterAndDisplayIncidents);


document.getElementById("incidentSeverityFilter")
    .addEventListener("change", filterAndDisplayIncidents);


document.getElementById("incidentStatusFilter")
    .addEventListener("change", filterAndDisplayIncidents);


document.getElementById("incidentMetricFilter")
    .addEventListener("change", filterAndDisplayIncidents);


// --------------------------------
// INITIALIZE INCIDENTS
// --------------------------------

fetchIncidents();

setInterval(fetchIncidents, 5000);

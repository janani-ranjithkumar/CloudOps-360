# CloudOps 360

A local system monitoring and cloud-operations dashboard built with
Python, Flask, JavaScript, Chart.js, and psutil.

CloudOps 360 collects live resource metrics from the computer running
the Flask application and presents them through a multi-page operations
dashboard. It includes CPU, memory, disk, and network monitoring,
threshold-based alerts, critical incident tracking, and system event
logs.

> **Project scope:** This version monitors the local host. It is not
> connected to AWS infrastructure and does not use Amazon CloudWatch.
> The dashboard has a cloud-operations-inspired interface, but cloud
> instance details shown as static/sample content must not be presented
> as real AWS resources.

## Features

-   **Dashboard:** Live CPU and memory readings, resource gauges,
    charts, network activity, active alerts, and recent incidents.
-   **Servers:** Local host name, IP address, operating system,
    processor, CPU, memory, and disk information.
-   **Monitoring:** Live CPU, memory, disk, upload, and download metrics
    with performance charts.
-   **Alerts:** Warning and critical alerts based on configurable
    resource thresholds, with searchable and filterable history.
-   **Incidents:** Critical-condition incident records, investigation
    status, and resolution tracking.
-   **Logs:** INFO, WARNING, and ERROR event records with search and
    filters.
-   **Settings and Support:** Informational pages describing the current
    local monitoring configuration and project.

## Technology stack

-   Python
-   Flask
-   psutil
-   HTML and CSS
-   JavaScript
-   Chart.js

## Project structure

``` text
cloudops360/
├── app.py
├── requirements.txt
├── README.md
├── CloudOps360_Documentation.md
├── templates/
│   ├── dashboard.html
│   ├── servers.html
│   ├── monitoring.html
│   ├── alerts.html
│   ├── incidents.html
│   ├── logs.html
│   ├── settings.html
│   └── support.html
└── static/
    ├── css/
    │   └── style.css
    └── js/
        ├── script.js
        ├── monitoring.js
        ├── alerts.js
        ├── incidents.js
        └── logs.js
```

## Run locally

1.  Install Python.
2.  Open a terminal in the project directory.
3.  Create and activate a virtual environment (recommended).
4.  Install dependencies:

``` bash
pip install -r requirements.txt
```

5.  Start the application:

``` bash
python app.py
```

6.  Open `http://127.0.0.1:5000/` in your browser.

If you do not yet have a `requirements.txt`, create one with:

``` text
Flask
psutil
```

Chart.js is loaded by the frontend through its CDN reference in the HTML
templates, so an internet connection may be required for charts to load.

## Monitoring thresholds

  Resource               Warning   Critical
  -------------------- --------- ----------
  CPU utilization            80%        90%
  Memory utilization         85%        95%
  Disk utilization           90%        95%

When a resource crosses a warning or critical threshold, the backend
creates or updates an alert. A critical condition also creates an
incident. When the resource returns below the warning threshold, its
alert is resolved. An incident is resolved when the resource is no
longer at critical level.

## API endpoints

  -----------------------------------------------------------------------
  Endpoint                            Purpose
  ----------------------------------- -----------------------------------
  `GET /api/metrics`                  Returns current resource/network
                                      metrics and recent event data;
                                      evaluates thresholds

  `GET /api/alerts`                   Evaluates current metrics and
                                      returns alert records and counts

  `GET /api/incidents`                Returns incident records and counts

  `GET /api/logs`                     Returns recorded system logs and
                                      severity counts
  -----------------------------------------------------------------------

The browser-side JavaScript requests data from these endpoints and
refreshes the live views approximately every five seconds.

## Important limitations

-   Metrics are collected from the machine running the Flask
    application, not from a remote server or AWS account.
-   Alerts, incidents, and logs are stored in application memory. They
    are not persisted to a database and are lost when the application
    process restarts.
-   The in-memory histories are bounded: up to 50 alert-history entries,
    50 incident-history entries, and 200 system-log entries.
-   The dashboard includes cloud-style sample/static presentation
    elements. They do not prove that an AWS instance or AWS region is
    being monitored.
-   The Flask development server is configured with debug mode for local
    development. Do not deploy it publicly as-is.

## Future improvements

-   Integrate AWS services such as CloudWatch using an appropriately
    configured AWS account and IAM permissions.
-   Add persistent storage for alerts, incidents, and logs.
-   Add authentication and role-based access control.
-   Add configurable thresholds and refresh intervals.
-   Add automated tests and production deployment configuration.

## Resume description

**CloudOps 360 -- Local System Monitoring and Cloud Operations
Dashboard**

Built a multi-page monitoring dashboard using Python, Flask, psutil,
JavaScript, and Chart.js to collect and visualize local CPU, memory,
disk, and network metrics. Implemented threshold-based warning/critical
alerts, critical incident lifecycle tracking, system event logging,
REST-style JSON endpoints, and live dashboard updates.

**Be transparent in interviews:** Explain that the current
implementation monitors a local Windows host and that AWS CloudWatch
integration is a planned enhancement, not an implemented feature.

# CloudOps 360 -- Project Documentation

## 1. Project overview

CloudOps 360 is a local system monitoring and cloud-operations
dashboard. It uses Python and the `psutil` library to collect resource
information from the computer running the Flask application. Flask
exposes pages and JSON API endpoints. JavaScript requests the API data,
updates the page, and renders charts with Chart.js.

The project demonstrates several common operations concepts:

-   Observing system resource utilization
-   Comparing metrics with warning and critical thresholds
-   Creating and resolving alerts
-   Recording critical incidents
-   Recording operational events in logs
-   Displaying current status and historical records

### Scope and honesty statement

The current project is **local system monitoring**, not an AWS
monitoring deployment. It does not currently connect to EC2, CloudWatch,
or another AWS service. The dashboard has a cloud-operations visual
theme and includes some static/sample cloud-style labels. Treat those as
presentation/sample content, not live AWS infrastructure data.

## 2. Technology stack

  -----------------------------------------------------------------------
  Technology                          Role in the project
  ----------------------------------- -----------------------------------
  Python                              Backend programming language

  Flask                               Web application, page routes, and
                                      JSON APIs

  psutil                              Reads CPU, memory, disk, and
                                      network statistics

  HTML                                Page structure

  CSS                                 Shared dark dashboard styling and
                                      responsive layout

  JavaScript                          Fetches API data, updates the
                                      interface, filters records

  Chart.js                            Renders CPU and memory line charts
  -----------------------------------------------------------------------

## 3. Folder structure

``` text
cloudops360/
├── app.py
├── venv/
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

### What each folder does

-   `app.py`: Flask application, metric collection, alert/incident
    logic, in-memory event storage, page routes, and API routes.
-   `templates/`: Jinja HTML templates rendered by Flask.
-   `static/css/style.css`: Shared visual styling.
-   `static/js/`: Page-specific browser logic.
-   `venv/`: Local Python virtual environment. It should not be
    committed to GitHub.

## 4. Application architecture

``` text
Local Windows computer
        |
        v
Python psutil
(CPU / memory / disk / network)
        |
        v
Flask backend (app.py)
        |
        +---- Metric threshold evaluation
        |         |
        |         +---- Alerts
        |         +---- Incidents
        |         +---- System logs
        |
        v
JSON API endpoints
        |
        v
JavaScript fetch() calls
        |
        +---- Update metric cards and status
        +---- Update charts
        +---- Render alert / incident / log tables
        +---- Apply search and filters
        |
        v
Browser dashboard
```

The browser sends requests to Flask endpoints. Flask collects or
retrieves the data and returns JSON. JavaScript reads the JSON response
and updates the relevant HTML elements.

## 5. Backend explanation -- app.py

### 5.1 Imports

-   `Flask`, `render_template`, `jsonify`, and `request` provide the web
    application, template rendering, JSON responses, and request
    context.
-   `psutil` collects local system metrics.
-   `time` is used to calculate elapsed time for network throughput.
-   `platform` and `socket` provide operating-system, processor,
    hostname, and IP information.
-   `datetime` formats timestamps.
-   `deque` stores a limited rolling history of events.

### 5.2 Flask application and active navigation

The application is created with `Flask(__name__)`.

A context processor adds `active_page` to template context using
`request.endpoint`. The templates can use this value to apply an active
CSS class to the current navigation link.

### 5.3 Alert thresholds

The `THRESHOLDS` dictionary defines warning and critical levels:

  Metric     Warning   Critical
  -------- --------- ----------
  CPU            80%        90%
  Memory         85%        95%
  Disk           90%        95%

These are project configuration values in the Python code.

### 5.4 In-memory event storage

The backend uses dictionaries and bounded deques:

-   `active_alerts`: current active alert for each metric.
-   `alert_history`: up to 50 historical alert records.
-   `active_incidents`: current critical incident for each metric.
-   `incident_history`: up to 50 incident records.
-   `system_logs`: up to 200 log records.

The counters generate readable IDs such as `ALT-001`, `INC-002`, and
`LOG-003`.

**Important:** These are in-memory structures, not database tables.
Their contents reset when the Flask process restarts.

### 5.5 Helper functions

-   `current_time()` returns the current time as `HH:MM:SS`.
-   `create_event_id(prefix)` increments the event counter and creates a
    unique-looking sequential ID for the current process.
-   `get_disk_usage()` tries to read the Windows `C:\` drive and falls
    back to `/` if the Windows path is unavailable.
-   `collect_system_metrics()` returns CPU, memory, and disk
    utilization.
-   `create_system_log(severity, resource, message)` creates a
    timestamped log record and adds it to the front of the log deque.

### 5.6 Alert and incident engine

`evaluate_metric(metric, value)` is the central event-processing
function.

It performs these operations:

1.  Reads the warning and critical thresholds for the metric.
2.  Determines whether the metric is normal, warning, or critical.
3.  Creates an alert when a metric first crosses a threshold.
4.  Updates an active alert when the measured value changes.
5.  Records a severity change when an alert changes between Warning and
    Critical.
6.  Resolves an alert when the metric returns below its warning
    threshold.
7.  Creates an incident when the metric reaches Critical and no incident
    is already active for that metric.
8.  Resolves an active incident when the metric is no longer Critical.
9.  Creates corresponding system log entries for important transitions.

An alert and an incident are not the same thing: - An alert reports a
threshold condition. - An incident records a critical condition for
investigation and resolution tracking.

### 5.7 Record-building functions

-   `get_alert_records()` combines alert history and active alerts,
    deduplicates by alert ID, and sorts by generated ID.
-   `get_incident_records()` combines incident history and active
    incidents, deduplicates by incident ID, and sorts by generated ID.
-   `get_log_summary()` counts total logs and the ERROR, WARNING, and
    INFO categories.

### 5.8 Page routes

  Route           Template
  --------------- -------------------
  `/`             `dashboard.html`
  `/servers`      `servers.html`
  `/monitoring`   `monitoring.html`
  `/alerts`       `alerts.html`
  `/incidents`    `incidents.html`
  `/logs`         `logs.html`
  `/settings`     `settings.html`
  `/support`      `support.html`

These routes render the page templates. The Servers route also gathers
host information and passes it to `servers.html`.

### 5.9 JSON API routes

  -----------------------------------------------------------------------
  API                                 Main responsibility
  ----------------------------------- -----------------------------------
  `/api/metrics`                      Collects current CPU, memory, disk
                                      and network throughput; evaluates
                                      all three resource thresholds;
                                      returns metrics and recent events

  `/api/alerts`                       Collects metrics, evaluates
                                      thresholds, builds alert records,
                                      and returns alert summary counts

  `/api/incidents`                    Returns incident records and
                                      total/open/critical/resolved counts

  `/api/logs`                         Returns log records and severity
                                      counts
  -----------------------------------------------------------------------

The `/api/metrics` endpoint calculates upload and download throughput
from the difference between current and previous network byte counters
divided by elapsed time. The values are converted to KB/s for the
response.

The first network sample establishes a baseline. A meaningful speed
reading is available after a subsequent sample.

## 6. Frontend explanation

### 6.1 dashboard.html and script.js

The dashboard is the main overview.

`script.js`: - Requests `/api/metrics`. - Updates CPU and memory values
and gauges. - Updates disk usage and network traffic presentation. -
Updates CPU and memory charts. - Renders current alerts and recent
incidents. - Changes environment labels to identify the local system. -
Refreshes the data every five seconds. - Keeps the chart history limited
to the latest 10 readings.

The dashboard template includes cloud-style/sample presentation content.
The script changes key labels to local monitoring and replaces selected
values with local readings. Static sample metadata should not be
described as actual AWS resource metadata.

### 6.2 servers.html

The Servers page presents information passed from the Flask `/servers`
route: - Hostname and IP address - Operating system and version -
Processor - CPU and memory utilization - Total memory - Disk
utilization, used capacity, and total capacity - Status and last update
time

The page explicitly identifies the monitored host as the local Windows
computer.

### 6.3 monitoring.html and monitoring.js

`monitoring.js`: - Requests `/api/metrics`. - Displays CPU, memory, and
disk utilization. - Updates CPU and memory line charts. - Displays
upload and download speed. - Assigns Normal, Warning, or Critical status
labels. - Retains the latest 20 readings in its chart arrays. -
Refreshes every five seconds.

The status labels in this page use the thresholds defined in the
JavaScript function: CPU warning at 80% and critical at 90%; memory
warning at 80% and critical at 90% in the shared `updateMetricStatus`
function; disk is passed through the same function. The backend alert
thresholds are different for memory and disk. For consistency, consider
aligning the monitoring-page status thresholds with the backend values
(CPU 80/90, memory 85/95, disk 90/95) in a future refinement.

### 6.4 alerts.html and alerts.js

`alerts.js`: - Requests `/api/alerts`. - Updates total, active,
critical, and resolved alert counts. - Renders alert ID, title, message,
resource, severity, value, status, and time. - Supports text search and
severity, status, and resource filters. - Refreshes every five seconds.

### 6.5 incidents.html and incidents.js

`incidents.js`: - Requests `/api/incidents`. - Updates total, open,
critical, and resolved counts. - Renders incident records. - Supports
text search and severity, status, and resource filters. - Displays
creation and resolution timestamps. - Refreshes every five seconds.

### 6.6 logs.html and logs.js

`logs.js`: - Requests `/api/logs`. - Updates total, error, warning, and
information counts. - Renders log ID, timestamp, severity, resource, and
message. - Supports text search, severity filtering, and resource
filtering. - Refreshes every five seconds.

### 6.7 settings.html

The Settings page is informational. It displays the current project
configuration, including local monitoring mode, refresh interval, log
and alert history limits, thresholds, and the fact that CloudWatch
integration is not configured. It does not currently provide interactive
configuration controls.

### 6.8 support.html

The Support page is a static informational page. It is part of the
application navigation but does not currently implement a ticketing or
external support workflow.

## 7. Data flow example: CPU reaches a critical level

1.  The browser requests `/api/metrics`.
2.  Flask reads CPU utilization using `psutil`.
3.  `evaluate_metric("cpu", value)` compares the reading with the
    configured thresholds.
4.  If CPU is at or above 90%, the backend creates a Critical alert if
    one is not already active.
5.  The backend creates a critical incident if one is not already active
    for CPU.
6.  The event engine records log entries.
7.  Flask returns the current metrics and recent event data as JSON.
8.  `script.js` updates dashboard values, charts, alerts, and incidents.
9.  The Alerts, Incidents, and Logs pages request their own endpoints
    and show the recorded records.

When CPU drops below the critical threshold, the incident is resolved.
When it drops below the warning threshold, the alert is resolved.

## 8. How to run the project

From the project directory:

``` bash
# Create a virtual environment (first time only)
python -m venv venv

# Windows PowerShell activation
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install Flask psutil

# Start Flask
python app.py
```

Open:

``` text
http://127.0.0.1:5000/
```

If PowerShell blocks activation, use Command Prompt:

``` bat
venv\Scripts\activate
```

Chart.js is loaded through the frontend's CDN reference, so browser
internet access may be needed for charts.

## 9. Testing checklist

-   [ ] Start the Flask application without a terminal error.
-   [ ] Open the dashboard.
-   [ ] Navigate to all eight pages from the sidebar.
-   [ ] Confirm the Servers page displays local host information.
-   [ ] Confirm monitoring metrics refresh.
-   [ ] Confirm CPU and memory charts update.
-   [ ] Confirm network upload/download values are displayed.
-   [ ] Confirm alert search and filters work.
-   [ ] Confirm incident search and filters work.
-   [ ] Confirm log search and filters work.
-   [ ] Check browser developer console for JavaScript errors.
-   [ ] Check Flask terminal output for server errors.

Threshold transitions can be tested in a controlled development setup,
but avoid changing the user's system load aggressively just to force a
critical event.

## 10. Known limitations

1.  **Local only:** The metrics represent the host running Flask.
2.  **No AWS connection:** No EC2 or CloudWatch integration is
    implemented.
3.  **In-memory history:** Alerts, incidents, and logs are lost on
    application restart.
4.  **Fixed thresholds:** Thresholds are defined in Python; the Settings
    page is not an editor.
5.  **Fixed refresh interval:** JavaScript refresh intervals are set in
    code.
6.  **Development server:** `app.run(debug=True)` is intended for local
    development, not public production deployment.
7.  **Sample dashboard elements:** Some cloud-style metadata in the
    dashboard template is static/sample content.

## 11. Future development

Possible future improvements: - Connect to AWS CloudWatch and retrieve
metrics from an authorized AWS environment. - Use IAM roles and
least-privilege permissions for AWS access. - Persist alert, incident,
and log records in SQLite or another database. - Add authentication and
role-based access. - Make thresholds and refresh intervals
configurable. - Add automated unit and integration tests. - Use a
production WSGI server and deployment configuration. - Add monitoring
for multiple authorized hosts.

These are future enhancements, not features of the current
implementation.

## 12. Interview preparation

### 30-second project explanation

"CloudOps 360 is a local system monitoring and cloud-operations
dashboard I built using Python, Flask, psutil, JavaScript, and Chart.js.
It collects CPU, memory, disk, and network metrics from the local
machine. I implemented threshold-based alerts, critical incident
tracking, and system logs, and exposed Flask JSON APIs so the frontend
can refresh the dashboard every five seconds. The current version
monitors a local Windows host; AWS CloudWatch integration is a planned
future enhancement."

### Questions you should be able to answer

**1. What is psutil?**\
A Python library used to retrieve system and process information such as
CPU, memory, disk, and network statistics.

**2. What is Flask used for?**\
Flask serves the HTML pages and exposes JSON endpoints that the browser
JavaScript calls.

**3. What is the difference between an alert and an incident in this
project?**\
An alert is created when a metric crosses a warning or critical
threshold. An incident is created when a metric reaches its critical
threshold and is tracked until it leaves the critical state.

**4. How are metrics sent to the frontend?**\
The browser uses JavaScript `fetch()` to request a Flask API endpoint.
Flask returns JSON, and JavaScript updates the page.

**5. How is network speed calculated?**\
The backend compares current network byte counters with the previous
sample and divides the difference by elapsed time. It converts the
result to KB/s.

**6. Where are alerts and logs stored?**\
In Python dictionaries and bounded `deque` collections in application
memory. They are not persistent across application restarts.

**7. Is this connected to AWS CloudWatch?**\
No. The current implementation collects local host metrics using psutil.
CloudWatch integration is a future enhancement.

**8. What would you improve next?**\
Add persistent storage, configurable settings, authentication, automated
tests, and a properly secured AWS CloudWatch integration.

## 13. Suggested resume entry

**CloudOps 360 -- Local System Monitoring and Cloud Operations
Dashboard**

-   Developed a multi-page monitoring dashboard using Python, Flask,
    psutil, JavaScript, and Chart.js.
-   Collected and visualized local CPU, memory, disk, and network
    utilization.
-   Implemented threshold-based warning and critical alerts, incident
    lifecycle tracking, and severity-based system logs.
-   Built JSON API endpoints and browser-side live updates with search
    and filtering features.

**Interview accuracy note:** State clearly that this version monitors a
local Windows host and does not yet integrate with AWS CloudWatch.

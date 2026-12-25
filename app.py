from flask import Flask, render_template, jsonify, request
import psutil
import time
import platform
import socket
from datetime import datetime
from collections import deque

app = Flask(__name__)
@app.context_processor
def inject_active_page():
    return {
        "active_page": request.endpoint
    }
# --------------------------------
# ALERT THRESHOLDS
# --------------------------------

THRESHOLDS = {
    "cpu": {
        "warning": 80,
        "critical": 90,
        "name": "CPU Utilization"
    },
    "memory": {
        "warning": 85,
        "critical": 95,
        "name": "Memory Utilization"
    },
    "disk": {
        "warning": 90,
        "critical": 95,
        "name": "Disk Space"
    }
}


# --------------------------------
# GLOBAL EVENT STORAGE
# --------------------------------

active_alerts = {}
alert_history = deque(maxlen=50)

active_incidents = {}
incident_history = deque(maxlen=50)

system_logs = deque(maxlen=200)

event_counter = 0
log_counter = 0


# --------------------------------
# HELPER FUNCTIONS
# --------------------------------

def current_time():
    return datetime.now().strftime("%H:%M:%S")


def create_event_id(prefix):

    global event_counter

    event_counter += 1

    return f"{prefix}-{event_counter:03d}"


def get_disk_usage():

    """Get Windows C drive usage, with a fallback."""

    try:
        return psutil.disk_usage("C:\\")
    except OSError:
        return psutil.disk_usage("/")


def collect_system_metrics():

    """Collect current CPU, memory and disk utilization."""

    return {
        "cpu": psutil.cpu_percent(interval=0.2),
        "memory": psutil.virtual_memory().percent,
        "disk": get_disk_usage().percent
    }


# --------------------------------
# SYSTEM LOG GENERATOR
# --------------------------------

def create_system_log(severity, resource, message):

    global log_counter

    log_counter += 1

    log_entry = {

        "id": f"LOG-{log_counter:03d}",

        "timestamp": datetime.now().strftime(
            "%Y-%m-%d %H:%M:%S"
        ),

        "severity": severity,

        "resource": resource,

        "message": message

    }

    system_logs.appendleft(log_entry)

    return log_entry


# --------------------------------
# ALERT AND INCIDENT ENGINE
# --------------------------------

def evaluate_metric(metric, value):

    config = THRESHOLDS[metric]

    if value >= config["critical"]:
        severity = "Critical"

    elif value >= config["warning"]:
        severity = "Warning"

    else:
        severity = None

    previous = active_alerts.get(metric)

    # No alert condition
    if previous is None and severity is None:
        return

    # CREATE NEW ALERT
    if previous is None and severity is not None:

        alert = {

            "id": create_event_id("ALT"),
            "metric": metric,
            "title": f"{config['name']} {severity}",
            "message": f"{config['name']} reached {value:.1f}%",
            "severity": severity,
            "value": round(value, 1),
            "timestamp": current_time(),
            "status": "Active"

        }

        active_alerts[metric] = alert

        alert_history.appendleft(alert.copy())

        # CREATE LOG
        create_system_log(
            "ERROR" if severity == "Critical" else "WARNING",
            metric.upper(),
            f"{config['name']} reached {value:.1f}%"
        )

    # UPDATE EXISTING ALERT
    elif previous is not None and severity is not None:

        previous["value"] = round(value, 1)

        previous["message"] = (
            f"{config['name']} reached {value:.1f}%"
        )

        previous["status"] = "Active"

        if previous["severity"] != severity:

            previous["severity"] = severity

            previous["title"] = (
                f"{config['name']} {severity}"
            )

            previous["timestamp"] = current_time()

            alert_history.appendleft(previous.copy())

            # LOG SEVERITY CHANGE
            create_system_log(
                "ERROR" if severity == "Critical" else "WARNING",
                metric.upper(),
                f"{config['name']} severity changed to {severity}"
            )

    # RESOLVE ALERT
    elif previous is not None and severity is None:

        resolved = previous.copy()

        resolved["status"] = "Resolved"

        resolved["timestamp"] = current_time()

        alert_history.appendleft(resolved)

        del active_alerts[metric]

        # LOG RESOLUTION
        create_system_log(
            "INFO",
            metric.upper(),
            f"{config['name']} returned to normal"
        )

    # CREATE CRITICAL INCIDENT
    if severity == "Critical":

        if metric not in active_incidents:

            incident = {

                "id": create_event_id("INC"),
                "metric": metric,
                "title": f"{config['name']} Critical",
                "message": (
                    f"Critical usage detected: {value:.1f}%"
                ),
                "status": "Investigating",
                "severity": "Critical",
                "created_at": current_time(),
                "resolved_at": None

            }

            active_incidents[metric] = incident

            incident_history.appendleft(incident.copy())

            # LOG INCIDENT CREATION
            create_system_log(
                "ERROR",
                metric.upper(),
                f"Critical incident created: {config['name']}"
            )

    # RESOLVE INCIDENT WHEN BELOW CRITICAL
    else:

        if metric in active_incidents:

            incident = active_incidents.pop(metric)

            incident["status"] = "Resolved"

            incident["resolved_at"] = current_time()

            incident_history.appendleft(incident.copy())

            # LOG INCIDENT RESOLUTION
            create_system_log(
                "INFO",
                metric.upper(),
                f"Incident resolved: {config['name']}"
            )


# --------------------------------
# ALERT HISTORY BUILDER
# --------------------------------

def get_alert_records():

    alert_records = {}

    for alert in reversed(list(alert_history)):

        alert_records[alert["id"]] = alert.copy()

    for alert in active_alerts.values():

        current = alert.copy()

        current["status"] = "Active"

        alert_records[current["id"]] = current

    return sorted(
        alert_records.values(),
        key=lambda alert: int(alert["id"].split("-")[1]),
        reverse=True
    )


# --------------------------------
# INCIDENT HISTORY BUILDER
# --------------------------------

def get_incident_records():

    incident_records = {}

    for incident in reversed(list(incident_history)):

        incident_records[incident["id"]] = incident.copy()

    for incident in active_incidents.values():

        incident_records[incident["id"]] = incident.copy()

    return sorted(
        incident_records.values(),
        key=lambda incident: int(incident["id"].split("-")[1]),
        reverse=True
    )


# --------------------------------
# LOG SUMMARY BUILDER
# --------------------------------

def get_log_summary():

    records = list(system_logs)

    return {

        "total": len(records),

        "errors": sum(
            1 for log in records
            if log["severity"] == "ERROR"
        ),

        "warnings": sum(
            1 for log in records
            if log["severity"] == "WARNING"
        ),

        "info": sum(
            1 for log in records
            if log["severity"] == "INFO"
        )

    }


# --------------------------------
# DASHBOARD ROUTE
# --------------------------------

@app.route("/")
def home():

    return render_template("dashboard.html")


# --------------------------------
# SERVERS ROUTE
# --------------------------------

@app.route("/servers")
def servers():

    try:

        ip_address = socket.gethostbyname(
            socket.gethostname()
        )

    except OSError:

        ip_address = "Unavailable"

    memory = psutil.virtual_memory()

    disk = get_disk_usage()

    server_details = {

        "hostname": socket.gethostname(),

        "ip_address": ip_address,

        "operating_system": platform.system(),

        "os_version": platform.release(),

        "processor": platform.processor() or "Not available",

        "cpu": psutil.cpu_percent(interval=0.2),

        "memory": memory.percent,

        "memory_total": round(
            memory.total / (1024 ** 3), 2
        ),

        "disk": disk.percent,

        "disk_total": round(
            disk.total / (1024 ** 3), 2
        ),

        "disk_used": round(
            disk.used / (1024 ** 3), 2
        ),

        "status": "Online",

        "updated_at": current_time()

    }

    return render_template(
        "servers.html",
        server=server_details
    )


# --------------------------------
# MONITORING ROUTE
# --------------------------------

@app.route("/monitoring")
def monitoring():

    return render_template("monitoring.html")

# --------------------------------
# ALERTS ROUTE
# --------------------------------

@app.route("/alerts")
def alerts():

    return render_template("alerts.html")

# --------------------------------
# INCIDENTS ROUTE
# --------------------------------

@app.route("/incidents")
def incidents():

    return render_template("incidents.html")

# --------------------------------
# LOGS ROUTE
# --------------------------------
@app.route("/logs")
def logs():

    return render_template("logs.html")
@app.route("/settings")
def settings():
    return render_template("settings.html")
@app.route("/support")
def support():
    return render_template("support.html")
# --------------------------------
# ALERTS API
# --------------------------------

@app.route("/api/alerts")
def get_alerts():

    metrics = collect_system_metrics()

    for metric, value in metrics.items():

        evaluate_metric(metric, value)

    records = get_alert_records()

    active_count = len(active_alerts)

    critical_count = sum(
        1 for alert in active_alerts.values()
        if alert["severity"] == "Critical"
    )

    resolved_count = sum(
        1 for alert in records
        if alert["status"] == "Resolved"
    )

    return jsonify({

        "alerts": records,

        "total": len(records),

        "active": active_count,

        "critical": critical_count,

        "resolved": resolved_count,

        "timestamp": current_time()

    })


# --------------------------------
# INCIDENTS API
# --------------------------------

@app.route("/api/incidents")
def get_incidents():

    records = get_incident_records()

    total_count = len(records)

    open_count = sum(
        1 for incident in records
        if incident["status"] != "Resolved"
    )

    critical_count = sum(
        1 for incident in records
        if incident["severity"] == "Critical"
        and incident["status"] != "Resolved"
    )

    resolved_count = sum(
        1 for incident in records
        if incident["status"] == "Resolved"
    )

    return jsonify({

        "incidents": records,

        "total": total_count,

        "open": open_count,

        "critical": critical_count,

        "resolved": resolved_count,

        "timestamp": current_time()

    })


# --------------------------------
# LOGS API
# --------------------------------

@app.route("/api/logs")
def get_logs():

    records = list(system_logs)

    summary = get_log_summary()

    return jsonify({

        "logs": records,

        "total": summary["total"],

        "errors": summary["errors"],

        "warnings": summary["warnings"],

        "info": summary["info"],

        "timestamp": current_time()

    })


# --------------------------------
# LIVE METRICS API
# --------------------------------

@app.route("/api/metrics")
def get_metrics():

    cpu_usage = psutil.cpu_percent(interval=0.5)

    memory = psutil.virtual_memory()

    disk = get_disk_usage()

    network = psutil.net_io_counters()

    current_timestamp = time.time()

    # INITIALIZE NETWORK READINGS
    if not hasattr(app, "previous_network"):

        app.previous_network = {

            "time": current_timestamp,

            "sent": network.bytes_sent,

            "received": network.bytes_recv

        }

    previous = app.previous_network

    elapsed = max(
        current_timestamp - previous["time"],
        0.001
    )

    # CALCULATE NETWORK SPEED
    upload_speed = (
        network.bytes_sent - previous["sent"]
    ) / elapsed

    download_speed = (
        network.bytes_recv - previous["received"]
    ) / elapsed

    app.previous_network = {

        "time": current_timestamp,

        "sent": network.bytes_sent,

        "received": network.bytes_recv

    }

    # COLLECT METRICS
    metrics = {

        "cpu": cpu_usage,

        "memory": memory.percent,

        "disk": disk.percent,

        "network_upload": round(
            upload_speed / 1024, 2
        ),

        "network_download": round(
            download_speed / 1024, 2
        ),

        "timestamp": current_time()

    }

    # EVALUATE ALERT THRESHOLDS
    evaluate_metric("cpu", metrics["cpu"])

    evaluate_metric("memory", metrics["memory"])

    evaluate_metric("disk", metrics["disk"])

    # RETURN LIVE METRICS AND EVENTS
    return jsonify({

        **metrics,

        "alerts": list(active_alerts.values()),

        "incidents": list(incident_history)[:10],

        "alert_history": list(alert_history)[:10],

        "logs": list(system_logs)[:10]

    })


# --------------------------------
# APPLICATION START
# --------------------------------

if __name__ == "__main__":

    app.run(debug=True)

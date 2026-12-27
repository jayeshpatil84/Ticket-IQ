"""Synthetic seed dataset and domain vocabulary for TicketIQ.

Replace or extend `D` and `VOCAB` with real, labeled support tickets
from your organization to improve classification accuracy.
"""

D = {
    "Software Development": (
        "build pipeline fails after merging the branch|"
        "git merge conflict blocks the release|"
        "unit tests fail randomly in CI|"
        "code review tool will not load the pull request|"
        "release package is missing compiled files|"
        "dependency versions conflict during build|"
        "IDE crashes while refactoring the project|"
        "API contract change broke the client app"
    ),
    "Java": (
        "NullPointerException thrown in Spring service|"
        "JVM runs out of heap memory|"
        "Maven cannot resolve the jar artifact|"
        "ClassNotFoundException when starting Tomcat|"
        "Java threads deadlock under load|"
        "Hibernate LazyInitializationException on fetch|"
        "garbage collection pauses freeze the JVM|"
        "Gradle compile error after JDK upgrade"
    ),
    "Python": (
        "pip install fails with wheel build error|"
        "ModuleNotFoundError after activating virtualenv|"
        "Django migration raises an exception|"
        "pandas script raises KeyError on column|"
        "asyncio coroutine never awaited warning|"
        "PySpark job fails with Python worker crash|"
        "Flask app returns traceback on startup|"
        "Python script has IndentationError"
    ),
    "Web Development": (
        "CSS layout breaks on mobile browsers|"
        "React component does not re-render|"
        "browser shows CORS error calling the API|"
        "JavaScript form validation is not working|"
        "website returns 404 after deployment|"
        "images do not load on the home page|"
        "HTML page renders blank in Safari|"
        "frontend bundle makes the site load slowly"
    ),
    "Database": (
        "SQL query takes minutes to finish|"
        "database connection pool exhausted|"
        "deadlock detected between transactions|"
        "PostgreSQL replication lag keeps growing|"
        "Oracle tablespace is full|"
        "accidentally deleted rows need restore from backup|"
        "index is not used by the query planner|"
        "MySQL table is corrupted"
    ),
    "Networking": (
        "VPN disconnects every few minutes|"
        "office Wi-Fi keeps dropping|"
        "DNS resolution fails for internal hosts|"
        "switch port is not passing traffic|"
        "high packet loss to the branch office|"
        "DHCP is not assigning IP addresses|"
        "router firmware update lost the routes|"
        "cannot ping the server across subnets"
    ),
    "Cloud": (
        "AWS EC2 instance is unreachable|"
        "Kubernetes pods stuck in CrashLoopBackOff|"
        "S3 bucket access denied by IAM policy|"
        "Azure VM autoscaling does not trigger|"
        "cloud bill spiked unexpectedly|"
        "Lambda function times out|"
        "Terraform apply fails on state lock|"
        "load balancer marks all targets unhealthy"
    ),
    "Cybersecurity": (
        "received a phishing email asking for password|"
        "ransomware note found on a shared drive|"
        "suspicious login from an unknown country|"
        "malware alert from antivirus|"
        "SSL certificate has expired|"
        "SQL injection attempt seen in the logs|"
        "user account appears to be compromised|"
        "sensitive customer data was exposed publicly"
    ),
    "Hardware": (
        "laptop battery drains very fast|"
        "monitor shows no display|"
        "printer paper jam and will not print|"
        "keyboard keys stopped responding|"
        "server hard disk is making clicking noises|"
        "desktop overheats and shuts down|"
        "docking station does not detect devices|"
        "RAM module failure beeps on boot"
    ),
    "General IT Support": (
        "forgot my password and need a reset|"
        "need software installed on my computer|"
        "Outlook mailbox is not syncing|"
        "request access to the shared folder|"
        "new employee needs an account setup|"
        "meeting room projector booking help|"
        "Microsoft Office license activation message|"
        "how do I set up email on my phone"
    ),
}

FRAMES = [
    "{}",
    "Help: {}",
    "{} since this morning",
    "We noticed that {}, please check",
    "Issue: {} for our team",
]


def rows() -> list[tuple[str, str, str]]:
    """Expand seed phrases into (text, category, group_id) tuples."""
    return [
        (frame.format(issue), category, f"{category}{idx}")
        for category, issues in D.items()
        for idx, issue in enumerate(issues.split("|"))
        for frame in FRAMES
    ]


VOCAB = {
    "Software Development": "git branch merge commit release build CI CD pipeline code review test version repository",
    "Java": "java JVM JDK Spring Boot Maven Gradle Tomcat Hibernate jar exception thread heap",
    "Python": "python pip virtualenv conda Django Flask FastAPI pandas numpy PySpark traceback module",
    "Web Development": "website browser HTML CSS JavaScript React Angular frontend page button form CORS 404",
    "Database": "database SQL query table index PostgreSQL MySQL Oracle MongoDB backup replication transaction",
    "Networking": "network VPN Wi-Fi internet DNS DHCP router switch firewall IP packet latency connection",
    "Cloud": "cloud AWS Azure GCP Kubernetes Docker pod S3 EC2 IAM Lambda Terraform instance",
    "Cybersecurity": "security phishing malware ransomware virus attack breach suspicious hacked vulnerability certificate MFA",
    "Hardware": "laptop desktop monitor printer keyboard mouse battery disk RAM fan screen device",
    "General IT Support": "password reset account access install software license email Outlook Teams onboarding request",
}

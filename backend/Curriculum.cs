using Microsoft.EntityFrameworkCore;

public static class Curriculum
{
    // Apply once so later administrator edits and deletions survive restarts.
    public static void Install(Db db)
    {
        using var tx = db.Database.BeginTransaction();
        if (db.Database.ExecuteSqlRaw("""INSERT INTO "ContentVersions" VALUES ('courses-v1') ON CONFLICT DO NOTHING""") == 0)
            return;
        foreach (var (name, modules) in Plans)
        {
            var course = db.Records.OrderBy(c => c.Id).FirstOrDefault(c => c.Kind == "Courses" && c.Name == name);
            if (course == null)
                continue;
            int n = 0;
            foreach (var (topic, description) in modules)
                db.AddRow("Syllabus", $"{++n:00} · {topic}", status: "Published", link: course.Id, notes: description);
        }
        tx.Commit();
    }

    static readonly Dictionary<string, (string, string)[]> Plans = new()
    {
        ["DevOps Engineering"] = [
        ("Linux operations","Trace a request from DNS to the listening process. Use shell pipelines, permissions, systemd and journal logs to diagnose a failed service. Lab — repair a service with an incorrect working directory and write a health check."),
        ("Git and automated tests","Model a change as a branch, review and merge. Resolve a conflict and compare revert with reset. Lab — require a passing unit test and lint check before merging a small API change."),
        ("Containers and Compose","Explain image layers, build contexts, networks and persistent volumes. Build a multi-stage image with a non-root runtime. Lab — connect an API to PostgreSQL and demonstrate persistence after recreation."),
        ("Continuous delivery","Separate build, test and deployment jobs. Pass an immutable artifact between stages and keep secrets out of logs. Lab — tag a release, deploy to staging and roll back a failing health check."),
        ("Kubernetes workloads","Compare Pods, Deployments and Services. Configure readiness probes, resource requests and ConfigMaps. Lab — roll out two replicas in a local cluster and diagnose an unavailable endpoint."),
        ("Infrastructure as code","Use Terraform variables, outputs, state and plan review. Explain drift and locking. Lab — provision a local sandbox resource, change its configuration and review the resulting plan."),
        ("Capstone · Reliable releases","Instrument latency and error rates. Deploy a sample service through the pipeline, introduce a controlled configuration error and recover the previous release. Submit a repository, monitoring evidence and an incident report.")],
        ["AWS Cloud Computing"] = [
        ("Cloud architecture and cost","Compare regions, Availability Zones and edge locations. Identify customer responsibilities for EC2 and managed databases. Lab — diagram a two-zone design and estimate its monthly cost before provisioning."),
        ("Identity and access","Distinguish users, roles and temporary sessions. Evaluate policy actions, resources, conditions and explicit denies. Lab — use the IAM policy simulator to check a read-only bucket policy."),
        ("VPC networking","Allocate non-overlapping CIDR blocks, create public and private subnet plans and trace traffic through route tables. Lab — document each hop from an internet-facing load balancer to a private application."),
        ("Compute and scaling","Choose an instance family, storage type and launch template. Compare vertical scaling with target tracking. Lab — design a health check and calculate capacity after losing one zone."),
        ("Storage and databases","Choose S3, EBS or EFS by access pattern. Compare RDS snapshots and point-in-time recovery. Lab — design object lifecycle rules and document a sample database restore check."),
        ("Observability and automation","Distinguish CloudWatch metrics, logs and alarms from CloudTrail events. Define infrastructure in CloudFormation. Lab — validate a template and specify thresholds for high latency and unhealthy targets."),
        ("Capstone · Resilient web app","Present a private application tier with managed storage, least-privilege roles, alarms and a recovery plan. Submit the architecture, cost estimate, test results and cleanup checklist. Use a sandbox or a paper design.")],
        ["Java Full Stack"] = [
        ("Core Java","Use classes, interfaces, immutability and exceptions to model enrolments. Choose collections by lookup and ordering needs. Lab — build a command-line registration tool and test duplicate entries with JUnit."),
        ("Relational data","Model students, courses and enrolments with keys and constraints. Compare joins, grouping and indexes. Lab — write a PostgreSQL query that lists course capacity and remaining seats."),
        ("Spring Boot APIs","Separate controllers, services and repositories using dependency injection. Validate DTOs and map errors to HTTP responses. Lab — expose paginated course search and a validated registration endpoint."),
        ("Persistence and transactions","Map entity relationships with JPA. Compare lazy and eager loading and inspect generated SQL. Lab — roll back a failed enrolment and verify seat counts with an integration test."),
        ("React and TypeScript","Build typed components, controlled forms and route-based views. Handle asynchronous requests and validation errors. Lab — display live courses with loading, empty and retry states."),
        ("Security and testing","Define Spring Security roles and enforce record ownership in the service layer. Lab — test an authorized edit, an unauthenticated request and a denied cross-user read using MockMvc."),
        ("Capstone · Registration portal","Connect React to a Spring Boot service and PostgreSQL. Package with Compose and document the API. Demonstrate enrolment, cancellation and a conflicting request with repeatable tests.")],
        ["Cyber Security"] = [
        ("Risk and governance","Distinguish assets, threats, vulnerabilities and business impact. Define scope and authorization. Lab — build a risk register for a fictional training centre and prioritize three controls."),
        ("Identity and endpoint protection","Compare authentication factors, role policies and device hardening. Lab — review sample access lists, remove unnecessary privileges in a mock policy and plan an MFA rollout."),
        ("Network defence","Explain segmentation, DNS resolution, TLS certificates and boundary controls. Lab — annotate a supplied network diagram with permitted flows and review synthetic firewall logs."),
        ("Secure application design","Map trust boundaries, data retention and server-side validation. Lab — prepare a privacy checklist for a student registration form and define acceptance tests for authorization."),
        ("Logging and detection","Normalize timestamps and correlate identity, endpoint and application events. Lab — reconstruct a timeline from fictional alerts and distinguish benign activity from an incident requiring triage."),
        ("Incident response","Plan containment, evidence preservation, communication and recovery. Lab — run a tabletop exercise for a lost staff laptop and produce a decision log with owners."),
        ("Capstone · Security review","Assess a fictional institute using the course checklist. Deliver a prioritized remediation plan, recovery objectives and a report for management. Explain how each recommended control will be verified.")],
        ["Networking"] = [
        ("Packet journeys","Relate Ethernet frames, IP packets and transport segments to the TCP/IP model. Lab — annotate a supplied packet trace from address resolution through a completed web request."),
        ("Addressing and subnetting","Calculate IPv4 masks, network and broadcast addresses, usable host ranges and IPv6 prefixes. Lab — divide a /24 into subnets for three departments and justify spare capacity."),
        ("Switching and VLANs","Explain MAC learning, access and trunk ports and spanning-tree loop prevention. Lab — build two isolated VLANs in a simulator and record expected reachability."),
        ("Routing and services","Compare connected, static and dynamic routes. Apply longest-prefix matching and explain DHCP, NAT and DNS. Lab — trace a failed lookup to an incorrect DHCP option in a simulation."),
        ("Wireless planning","Compare channel width, interference, coverage and roaming. Lab — prepare a small office access-point layout with a separate guest network and document security settings."),
        ("Monitoring and troubleshooting","Use interface counters, latency measurements and route tables to localize faults. Lab — distinguish a cabling fault, a missing route and a DNS issue from supplied diagnostic outputs."),
        ("Capstone · Campus network","Design a two-floor campus with staff, lab and guest segments. Submit a topology, IP plan and access policy. Demonstrate expected connectivity and recovery from a simulated uplink failure.")]
    };
}

"""Read-only IBM Quantum Open Plan check. No primitive, job or paid fallback."""

import datetime

from qiskit_ibm_runtime import QiskitRuntimeService


def now():
    return datetime.datetime.now(datetime.UTC).isoformat()


def discover(name=None):
    service = QiskitRuntimeService()
    instances = [i for i in service.instances() if i["plan"].lower() in ("open", "open-plan")]
    if len(instances) != 1:
        raise ValueError("Expected one open instance")
    crn = instances[0]["crn"]
    service = QiskitRuntimeService(instance=crn)
    if service.active_instance() != crn:
        raise ValueError("Wrong active instance")
    usage = {
        k: v
        for k, v in service.usage().items()
        if k.startswith("usage_") and isinstance(v, (int, float, bool))
    }
    snapshot = {"queried_utc": now(), "plan": instances[0]["plan"], "usage": usage, "backends": []}
    choices = {}
    for backend in service.backends(instance=crn, simulator=False, min_num_qubits=2):
        status = backend.status()
        snapshot["backends"].append(
            {
                "name": backend.name,
                "operational": status.operational,
                "pending": status.pending_jobs,
            }
        )
        if status.operational and not backend.is_mock and (not name or name == backend.name):
            choices[status.pending_jobs, backend.name] = backend
    if service.active_instance() != crn or not choices:
        raise ValueError("No eligible backend")
    backend = choices[min(choices)]
    snapshot["backend"] = backend.name
    return backend, snapshot

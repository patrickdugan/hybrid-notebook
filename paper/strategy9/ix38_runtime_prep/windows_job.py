"""Run an IX-38 phase in a Windows Job Object with a 6 GiB job commit limit."""

import argparse
import ctypes as ct
from ctypes import wintypes as wt
import json
import msvcrt
import os
from pathlib import Path
import shutil
import subprocess
import time


HANDLE, DWORD, BOOL = wt.HANDLE, wt.DWORD, wt.BOOL
SIZE, TIME = ct.c_size_t, ct.c_int64
JOB_MEMORY = 0x200
KILL_ON_CLOSE = 0x2000
EXTENDED_LIMITS, BASIC_ACCOUNTING, ASSOCIATE_PORT = 9, 1, 7
JOB_MEMORY_NOTIFICATION = 10
SUSPENDED, USE_STD_HANDLES = 0x4, 0x100
WAIT_OK, INFINITE, WAIT_TIMEOUT = 0, 0xFFFFFFFF, 258
LIMIT = 6 * (1 << 30)


class BasicLimits(ct.Structure):
    _fields_ = [
        ("process_time", TIME), ("job_time", TIME), ("flags", DWORD),
        ("min_working_set", SIZE), ("max_working_set", SIZE),
        ("active_limit", DWORD), ("affinity", SIZE), ("priority", DWORD), ("scheduling", DWORD),
    ]


class ExtendedLimits(ct.Structure):
    _fields_ = [
        ("basic", BasicLimits), ("io_counters", ct.c_uint64 * 6),
        ("process_limit", SIZE), ("job_limit", SIZE),
        ("peak_process_commit", SIZE), ("peak_job_commit", SIZE),
    ]


class Accounting(ct.Structure):
    _fields_ = [
        ("user", TIME), ("kernel", TIME), ("period_user", TIME), ("period_kernel", TIME),
        ("faults", DWORD), ("processes", DWORD), ("active", DWORD), ("terminated", DWORD),
    ]


class Association(ct.Structure):
    _fields_ = [("key", ct.c_void_p), ("port", HANDLE)]


class Startup(ct.Structure):
    _fields_ = [
        ("size", DWORD), ("reserved", wt.LPWSTR), ("desktop", wt.LPWSTR), ("title", wt.LPWSTR),
        *((name, DWORD) for name in ("x", "y", "width", "height", "cols", "rows", "fill", "flags")),
        ("show_window", wt.WORD), ("reserved_size", wt.WORD), ("reserved_bytes", ct.c_void_p),
        ("stdin", HANDLE), ("stdout", HANDLE), ("stderr", HANDLE),
    ]


class Process(ct.Structure):
    _fields_ = [("process", HANDLE), ("thread", HANDLE), ("pid", DWORD), ("tid", DWORD)]


def api(name, result, *args):
    fn = getattr(ct.WinDLL("kernel32", use_last_error=True), name)
    fn.restype, fn.argtypes = result, args
    return fn


create_job = api("CreateJobObjectW", HANDLE, ct.c_void_p, wt.LPCWSTR)
set_job = api("SetInformationJobObject", BOOL, HANDLE, ct.c_int, ct.c_void_p, DWORD)
query_job = api("QueryInformationJobObject", BOOL, HANDLE, ct.c_int, ct.c_void_p, DWORD, ct.c_void_p)
create_port = api("CreateIoCompletionPort", HANDLE, HANDLE, HANDLE, SIZE, DWORD)
poll_port = api("GetQueuedCompletionStatus", BOOL, HANDLE, ct.POINTER(DWORD), ct.POINTER(SIZE),
                ct.POINTER(ct.c_void_p), DWORD)
create_process = api("CreateProcessW", BOOL, wt.LPCWSTR, wt.LPWSTR, ct.c_void_p, ct.c_void_p,
                     BOOL, DWORD, ct.c_void_p, wt.LPCWSTR, ct.POINTER(Startup), ct.POINTER(Process))
assign = api("AssignProcessToJobObject", BOOL, HANDLE, HANDLE)
in_job = api("IsProcessInJob", BOOL, HANDLE, HANDLE, ct.POINTER(BOOL))
resume = api("ResumeThread", DWORD, HANDLE)
wait = api("WaitForSingleObject", DWORD, HANDLE, DWORD)
exit_code = api("GetExitCodeProcess", BOOL, HANDLE, ct.POINTER(DWORD))
terminate = api("TerminateProcess", BOOL, HANDLE, ct.c_uint)
close = api("CloseHandle", BOOL, HANDLE)


def check(ok, operation):
    if not ok:
        raise OSError(f"{operation}: {ct.WinError(ct.get_last_error())}")


def inspect_job(job, cls, data):
    check(query_job(job, cls, ct.byref(data), ct.sizeof(data), None), "QueryInformationJobObject")
    return data


def apply_job(job, cls, data):
    check(set_job(job, cls, ct.byref(data), ct.sizeof(data)), "SetInformationJobObject")


def notifications(port):
    rows = []
    message, key, data = DWORD(), SIZE(), ct.c_void_p()
    while poll_port(port, ct.byref(message), ct.byref(key), ct.byref(data), 0):
        rows.append(message.value)
    check(ct.get_last_error() == WAIT_TIMEOUT, "GetQueuedCompletionStatus")
    return rows


def launch(argv, log):
    command = shutil.which(argv[0])
    if command is None:
        raise FileNotFoundError(argv[0])
    job = create_job(None, None)
    check(job, "CreateJobObjectW")
    port = None
    proc = Process()
    assigned = False
    t = time.perf_counter_ns()
    try:
        port = create_port(HANDLE(-1), None, 0, 1)
        check(port, "CreateIoCompletionPort")
        apply_job(job, ASSOCIATE_PORT, Association(1, port))
        limits = ExtendedLimits()
        limits.basic.flags = JOB_MEMORY | KILL_ON_CLOSE
        limits.job_limit = LIMIT
        apply_job(job, EXTENDED_LIMITS, limits)
        confirmed = inspect_job(job, EXTENDED_LIMITS, ExtendedLimits())
        if confirmed.basic.flags != limits.basic.flags or confirmed.job_limit != LIMIT:
            raise RuntimeError("The kernel did not confirm the required job limit and flags")

        with log.open("xb") as output, open(os.devnull, "rb") as source:
            inp, out = (msvcrt.get_osfhandle(f.fileno()) for f in (source, output))
            os.set_handle_inheritable(inp, True)
            os.set_handle_inheritable(out, True)
            startup = Startup()
            startup.size, startup.flags = ct.sizeof(startup), USE_STD_HANDLES
            startup.stdin, startup.stdout, startup.stderr = inp, out, out
            line = ct.create_unicode_buffer(subprocess.list2cmdline([command, *argv[1:]]))
            check(create_process(command, line, None, None, True, SUSPENDED,
                                 None, None, ct.byref(startup), ct.byref(proc)), "CreateProcessW")
            check(assign(job, proc.process), "AssignProcessToJobObject")
            assigned = True
            member = BOOL()
            check(in_job(proc.process, job, ct.byref(member)) and member.value, "IsProcessInJob")
            check(resume(proc.thread) != 0xFFFFFFFF, "ResumeThread")
            check(wait(proc.process, INFINITE) == WAIT_OK, "WaitForSingleObject")

        code = DWORD()
        check(exit_code(proc.process, ct.byref(code)), "GetExitCodeProcess")
        totals = inspect_job(job, BASIC_ACCOUNTING, Accounting())
        peaks = inspect_job(job, EXTENDED_LIMITS, ExtendedLimits())
        messages = notifications(port)
        return {
            "method": "Windows Job Object, assign before resume, child inheritance, kill on close",
            "limit_scope": "tree-wide committed virtual memory; resident working set measured separately",
            "job_commit_limit_bytes": confirmed.job_limit,
            "kernel_confirmed_limit_flags": confirmed.basic.flags,
            "peak_job_commit_bytes": peaks.peak_job_commit,
            "peak_single_process_commit_bytes": peaks.peak_process_commit,
            "job_memory_limit_notifications": messages.count(JOB_MEMORY_NOTIFICATION),
            "notification_delivery": "best effort for the Windows hard job memory limit",
            "total_processes": totals.processes,
            "active_processes_after_root_exit": totals.active,
            "job_user_cpu_us": totals.user // 10,
            "job_system_cpu_us": totals.kernel // 10,
            "supervised_phase_wall_ns": time.perf_counter_ns() - t,
            "return_code": code.value,
        }
    finally:
        if proc.process and not assigned:
            terminate(proc.process, 1)
        close(job)
        for handle in (proc.thread, proc.process, port):
            if handle:
                close(handle)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("log", type=Path)
    parser.add_argument("receipt", type=Path)
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    with args.receipt.open("x", encoding="utf-8", newline="\n") as receipt:
        try:
            result = launch(args.command, args.log)
        except Exception as exc:
            receipt.write(json.dumps({"error": str(exc)}, indent=2) + "\n")
            raise
        receipt.write(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result))
    raise SystemExit(result["return_code"])

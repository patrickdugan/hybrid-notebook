# TG-SHOR-07 Fez execution

IBM Fez completed job `dcbl754aia7s73et4hf0` on 8 December 2026. The user authorized one frozen 16-PUB job at 512 shots per PUB with a nine-second requested limit and a 64-second reserve, then approved proceeding before a provider schedule or conservative timing bound was available. The balance was **73 seconds before submission** and **69 seconds after the finalized four-second charge**.

The [original Actions ZIP](../live_fez_gate/tg-shor-07-original.zip) contains the frozen QPY and registry. The provider's stored Executor parameters match the submitted parameters. All 16 barrier-aware and native fingerprints verified, including all 48 ordering directives and all physical-to-classical measurement maps. The [raw counts](counts.json) include all 8,192 shots and retain four-bit outcomes. There was one guarded submission, one provider chunk, and no additional job. [Submission intent](submission-intent.json) · [Finalized billing](billing.json) · [Execution summary](execution-summary.json)

IBM returned instruction-level timing for all 16 PUBs. The first spectator SX finished by the start of prefix readout in all eight early PUBs. In all eight late PUBs it began after prefix reset and target-gate execution completed, including both conditional RZ branches in the dynamic PUBs. The final spectator SX finished before spectator readout in every PUB. The trace describes the compiled schedule, including concurrency between disjoint physical operations. Phase accumulation and the source of any observed loss remain unresolved. [Scheduler timing](scheduler-timing.json) · [Ordering audit](scheduler-ordering.json)

The provider chunk spanned 6.236440 wall seconds. IBM reported 2.148737280 seconds of circuit execution time and billed four QPU seconds. The Fez calibration snapshot was timestamped 08:12:13 UTC+08:00. [Chunk timing](execution-chunks.json) · [Calibration](fez-backend-properties.json.gz) · [Receipt hashes](artifact-sha256.json)

The coordinating assistant handles statistical analysis. From the bundle directory, the original artifact, serialized circuits and scheduled ordering can be verified offline:

```sh
python verify_payload.py live_fez_gate/tg-shor-07-original.zip
python run_fez.py selftest
python check_schedule.py hardware_execution/scheduler-timing.json /tmp/tg-shor07-ordering.json
```

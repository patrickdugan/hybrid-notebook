# Runtime option audit clarification

The first native-candidate CI run failed at a compound options comparison. A second run separated the execution cap (outer job-envelope field) and the encoded scheduler_timing request from decoded Sampler options, and failed at the decoded scheduler_timing check. In Runtime 0.52.0 the decoder does not reproduce that option. This does not license a scheduler-timing omission: verify the outgoing wire field is exactly true, retain the decoded value as a diagnostic, and check the requested five-second envelope separately. Continue to require identical decoded circuits, classical registers, native delays and their dt units, conditions, and barriers. A future live gate must inspect the actual outgoing serialized options and request, and require returned schedule metadata for interpretation.

Failed source runs: 47965469244 and 47965661527. These are CPU-only and their partial artifacts must not be used for execution. No hardware authorization.

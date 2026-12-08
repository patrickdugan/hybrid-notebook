<!-- BEGIN EVIDENCE TABLES -->
### Table 1. Hardware campaign, including controls

| Study | Jobs | Shots | Billed QPU s | Registered result |
|---|---:|---:|---:|---|
| SHOR-01 | 2 | 8192 | 6 | Synthesis comparison passes |
| TG-SHOR-04 | 2 | 12288 | 8 | Recycling advancement fails |
| TG-SHOR-05 | 1 | 32768 | 11 | Both aggregate contrasts unresolved |
| TG-SHOR-07 | 1 | 8192 | 4 | Both X exposure losses resolved |
| TG-SHOR-08 | 1 | 4096 | 3 | Both transverse responses resolved; norm loss unresolved |
| SHOR-FINAL10 | 1 | 3072 | 3 | Ten-wire feasibility fails |
| FINAL10 confirmation | 1 | 6144 | 4 | Residual period-five confirmation fails |
| **Total** | **9** | **74752** | **39** | Complete campaign |

### Table 2. Finite structural synthesis comparison

| Arm | Active sites | Native CZ | Depth | Accepted / 2048 | Recovery | Simultaneous 95% interval |
|---|---:|---:|---:|---:|---:|---|
| Generic exact | 7 | 340 | 1223 | 398 | 19.43% | [16.01%, 22.85%] |
| Structured exact | 7 | 143 | 348 | 691 | 33.74% | [30.32%, 37.16%] |

### Table 3. Recycling pilot

| Arm | Active sites | Native CZ | Accepted / 2048 | Recovery | Simultaneous 95% interval | TV to ideal |
|---|---:|---:|---:|---:|---|---:|
| Coherent | 7 | 157 | 672 | 32.81% | [29.10%, 36.52%] | 0.4627 |
| Block 3 | 6 | 157 | 560 | 27.34% | [23.63%, 31.05%] | 0.4774 |
| Block 2 | 5 | 128 | 580 | 28.32% | [24.61%, 32.03%] | 0.4127 |
| Recycle 1 | 4 | 127 | 465 | 22.71% | [19.00%, 26.41%] | 0.5216 |

### Table 4. Calibration contrasts

| Study | Contrast | Estimate | Simultaneous 95% interval | Decision |
|---|---|---:|---|---|
| TG05 | Dynamic minus static X | -0.0193 | [-0.0655, 0.0270] | Unresolved |
| TG05 | Dynamic minus static Y | -0.0212 | [-0.0675, 0.0250] | Unresolved |
| TG07 | Static early minus late X | -0.4951 | [-0.5876, -0.4026] | Loss resolved |
| TG07 | Dynamic early minus late X | -0.6016 | [-0.6941, -0.5090] | Loss resolved |
| TG08 | Static transverse | -0.6409 | [-0.8654, -0.3331] | Resolved |
| TG08 | Dynamic transverse | -0.6561 | [-0.8814, -0.3342] | Resolved |
| TG08 | Static late minus early norm | 0.2466 | [-0.1099, 0.4678] | Unresolved |
| TG08 | Dynamic late minus early norm | 0.1998 | [-0.1591, 0.4353] | Unresolved |
### Table 5. Ten-wire order-finding follow-up and independent confirmation

| Run | Accepted / selected shots | Recovery | 95% interval | TV to ideal | TV to uniform | Registered result |
|---|---:|---:|---|---:|---:|---|
| Feasibility | 210 / 1024 | 20.51% | [16.26%, 24.75%] | 0.62636 | 0.09277 | Feasibility fails |
| Confirmation | 746 / 4096 | 18.21% | [16.09%, 20.33%] | 0.67421 | 0.04224 | Period replication fails |

The confirmation recovery interval is a secondary descriptive quantity; its primary decision uses the full-scan statistic. Both runs use the same physical circuit and a uniform acceptance reference of 18.75%.

<!-- END EVIDENCE TABLES -->

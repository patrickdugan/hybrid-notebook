# IX-43q-R2: exploratory cross-job heterogeneity

Source: [frozen counts at 61b440c](https://github.com/patrickdugan/hybrid-notebook/blob/61b440c9c7027fa90eaad12b3ae059a222eb216d/paper/strategy9/ix43q_r2_attenuation/results/counts.json); [registered analysis at b6e6311](https://github.com/patrickdugan/hybrid-notebook/blob/b6e6311b64d618dc16101a9710c151c10a3695c1/paper/strategy9/ix43q_r2_attenuation/RESULTS.md). The registered result is unchanged. No new QPU use.

Define each job's antipodal coordinate as (number of zero outcomes in positive-anchor PUB minus number in negative-anchor PUB)/1024. We examine six coordinate differences (job 2 minus job 1, two axes at each of three depths) and two differences of depth increments (60 minus 30 CZ). This family was selected after observing the data, so results are exploratory.

For a fixed coordinate difference, four groups of 1024 independent bounded Bernoulli draws have coefficient magnitude 1/1024. The sum of squared ranges is 4/1024. Hoeffding with Bonferroni over eight two-sided contrasts gives radius sqrt(2 log(16/0.05)/1024) = 0.106143. Increment contrasts use eight groups and radius sqrt(2) times larger = 0.150108. Coverage is conditional on independent bounded shots, and simultaneous for this specified family, without adjustment for the post-hoc choice of family.

| Contrast | Estimate | Conditional 95% simultaneous interval | Excludes zero |
|---|---:|---:|---|
| X at 0 CZ | 0.001953 | [-0.104189, 0.108096] | no |
| Y at 0 CZ | -0.004883 | [-0.111025, 0.101260] | no |
| X at 30 CZ | -0.006836 | [-0.112979, 0.099307] | no |
| Y at 30 CZ | -0.019531 | [-0.125674, 0.086611] | no |
| X at 60 CZ | -0.126953 | [-0.233096, -0.020811] | yes |
| Y at 60 CZ | -0.029297 | [-0.135439, 0.076846] | no |
| X increment, 60 minus 30 CZ | -0.120117 | [-0.270225, 0.029991] | no |
| Y increment, 60 minus 30 CZ | -0.009766 | [-0.159874, 0.140343] | no |

Only the 60-CZ X difference excludes zero. The direct depth interaction (difference of increments) does not exclude zero. This supports a between-window response discrepancy in the measured X coordinate under the sampling model, with no proof of a depth-specific interaction, drift mechanism, or general channel. Reported calibration properties and similar readout gains do not identify the cause. Circuit order, phase schedule, correlated shots, and systematics remain possible explanations.

For the hybrid notebook, treat the response estimated in one execution window as insufficient to establish reliable cross-window performance. Two-axis antipodal tomography on matched templates plus randomized or counterbalanced order would be useful before adopting a fixed response model; this is a proposal only. Preserve the remaining 110 QPU seconds pending a separately authorized design.

Replay from repository root: `node paper/strategy9/ix43q_r2_attenuation/heterogeneity.mjs`. The independent JS calculation and malformed-count check passed in the connector execution runtime. The standalone Node CLI and JSON receipt equality are provided for hosted/local replay; they have not yet been executed in Node at the time of this commit.

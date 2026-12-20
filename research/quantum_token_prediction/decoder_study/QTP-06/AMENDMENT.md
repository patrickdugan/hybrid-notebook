The vocabulary check stopped before any model fit. Byte 36 is absent from
Shakespeare's first 60%. To preserve the original bytes, splits and a shared
alphabet without learning the test vocabulary, fix both models to the 95
printable ASCII symbols plus tab, LF and CR (98 total). This replaces the
base-only vocabulary rule. Keep the stop condition for anything outside this
fixed set. No other planned analysis changes.

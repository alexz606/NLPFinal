# `nltk.metrics` (NLTK HOWTO › Metrics)

```python
from nltk.metrics import *
reference = "DET NN VB DET JJ NN NN IN DET NN".split()
test      = "DET VB VB DET NN NN NN IN DET NN".split()
accuracy(reference, test)                    # fraction of positions that match
reference_set = set(reference); test_set = set(test)
precision(reference_set, test_set)
recall(reference_set, test_set)
f_measure(reference_set, test_set)           # alpha=0.5 → F1
cm = ConfusionMatrix(reference, test)
print(cm)                                    # text table
cm.pretty_format(sort_by_count=True, show_percents=True)
```

Notes:
- `accuracy` takes two **lists** of equal length.
- `precision`, `recall`, `f_measure` take **sets**. For per-class scores in classification, build sets of item indexes:
  ```python
  from collections import defaultdict
  refsets, testsets = defaultdict(set), defaultdict(set)
  for i, (r, t) in enumerate(zip(ref, test)):
      refsets[r].add(i); testsets[t].add(i)
  precision(refsets["pos"], testsets["pos"]); recall(refsets["pos"], testsets["pos"])
  ```
- `ConfusionMatrix` rows are reference labels, columns are test labels.

## Reporting rules
- Report accuracy plus per-class precision/recall (VADER may lean positive).
- Give the dataset size (n) next to every number.
- Round to 3 decimals in tables, whole percents in prose ("about 68%").

## Sources
- https://www.nltk.org/howto/metrics.html
- https://www.nltk.org/api/nltk.metrics.scores.html
- https://www.nltk.org/api/nltk.metrics.confusionmatrix.html

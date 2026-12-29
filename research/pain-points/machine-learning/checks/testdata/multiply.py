# Multiplies two tables of n by n numbers with NumPy, and prints the seconds of
# the fastest of five rounds and the last number of the result.
import sys, time
import numpy as np

n = int(sys.argv[1])
a = (np.arange(n * n, dtype=np.float32) % 7).reshape(n, n)
b = (np.arange(n * n, dtype=np.float32) % 5).reshape(n, n)
best = 1e9
for _ in range(5):
    start = time.perf_counter()
    c = a @ b
    best = min(best, time.perf_counter() - start)
print(best, int(c[n - 1, n - 1]))

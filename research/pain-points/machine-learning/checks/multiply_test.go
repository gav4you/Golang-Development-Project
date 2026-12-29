package checks

import (
	"fmt"
	"os"
	"os/exec"
	"runtime"
	"strconv"
	"sync"
	"testing"
	"time"
)

const n = 1024

// Rows from first to last of a times b. In this order of the loops, the numbers
// are read one after the other, which is the fastest way without tricks.
func multiply(c, a, b []float32, first, last int) {
	for i := first; i < last; i++ {
		row := c[i*n : (i+1)*n]
		for k, x := range a[i*n : (i+1)*n] {
			for j, y := range b[k*n : (k+1)*n] {
				row[j] += x * y
			}
		}
	}
}

// Go without a package, against NumPy, which has a library for this.
func TestMultiply(t *testing.T) {
	a, b := make([]float32, n*n), make([]float32, n*n)
	for i := range a {
		a[i], b[i] = float32(i%7), float32(i%5)
	}
	for _, cores := range []int{1, runtime.NumCPU()} {
		fastest, last := time.Hour, 0
		for range 5 {
			c := make([]float32, n*n)
			var wait sync.WaitGroup
			start := time.Now()
			for part := range cores {
				wait.Go(func() { multiply(c, a, b, part*n/cores, (part+1)*n/cores) })
			}
			wait.Wait()
			fastest, last = min(fastest, time.Since(start)), int(c[n*n-1])
		}

		cmd := exec.Command("python3", "testdata/multiply.py", fmt.Sprint(n))
		cmd.Env = append(os.Environ(), "OPENBLAS_NUM_THREADS="+strconv.Itoa(cores), "OMP_NUM_THREADS="+strconv.Itoa(cores), "MKL_NUM_THREADS="+strconv.Itoa(cores))
		out, err := cmd.Output()
		if err != nil {
			t.Skip("it needs Python with NumPy")
		}
		var seconds float64
		var same int
		if _, err := fmt.Sscan(string(out), &seconds, &same); err != nil {
			t.Fatal(err)
		}
		if same != last {
			t.Errorf("Go says %d, NumPy %d", last, same)
		}
		t.Logf("%d cores: Go %.0f ms, NumPy %.1f ms, %.0f times as long", cores, fastest.Seconds()*1000, seconds*1000, fastest.Seconds()/seconds)
	}
}

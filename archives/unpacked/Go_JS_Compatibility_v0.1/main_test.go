package main

import "testing"

func TestPort(t *testing.T) {
	for c, want := range map[Case]int{
		{"openpost", "youtube", " \ufeffשלום\ufeff"}: 8,
		{"openpost", "youtube", "\u0085a"}:           3,
		{"openpost", "tiktok", "\u0085a"}:            2,
		{"openpost", "tiktok", "\uFEFF😀"}:            2,
		{"openpost", "tiktok", "x\uFEFFy"}:           3,
		{"postiz", "threads", "👍🏽"}:                  2,
		{"postiz", "linkedin", "👍🏽"}:                 4,
	} {
		if got := measure(c).Candidate; got != want {
			t.Errorf("%+v got %d want %d", c, got, want)
		}
	}
}

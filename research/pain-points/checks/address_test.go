package checks

import (
	"net/netip"
	"testing"
)

// looksInternal is the check that net/netip's methods suggest to a server that
// fetches an address a user typed and must not reach its own network.
func looksInternal(a netip.Addr) bool {
	return a.IsPrivate() || a.IsLoopback() || a.IsLinkLocalUnicast() || a.IsLinkLocalMulticast() ||
		a.IsInterfaceLocalMulticast() || a.IsMulticast() || a.IsUnspecified()
}

// None of these is globally reachable, say IANA's registries of
// special-purpose addresses.
func TestInternalAddressesThatLookPublic(t *testing.T) {
	missed := 0
	for _, a := range []struct{ addr, block string }{
		{"10.0.0.1", "10.0.0.0/8, private use"},
		{"127.0.0.1", "127.0.0.0/8, loopback"},
		{"169.254.169.254", "169.254.0.0/16, link local"},
		{"fd00::1", "fc00::/7, unique local"},
		{"0.1.2.3", "0.0.0.0/8, this network"},
		{"100.64.0.1", "100.64.0.0/10, shared address space"},
		{"192.0.0.1", "192.0.0.0/24, protocol assignments"},
		{"198.18.0.1", "198.18.0.0/15, benchmarking"},
		{"240.0.0.1", "240.0.0.0/4, reserved"},
		{"64:ff9b:1::1", "64:ff9b:1::/48, translation"},
	} {
		caught := looksInternal(netip.MustParseAddr(a.addr))
		if !caught {
			missed++
		}
		t.Logf("caught %-5v %-16s %s", caught, a.addr, a.block)
	}
	if missed != 6 {
		t.Errorf("missed %d, not 6", missed)
	}
}

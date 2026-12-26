package main

import (
	"bytes"
	"strings"
	"testing"
)

func TestRefweirdHelpExitsZeroWithoutBinding(t *testing.T) {
	for _, arg := range []string{"--help", "-h", "help"} {
		t.Run(arg, func(t *testing.T) {
			var stdout, stderr bytes.Buffer
			code := run([]string{arg}, &stdout, &stderr)
			if code != 0 {
				t.Fatalf("expected exit code 0 for %q, got %d (stderr: %s)", arg, code, stderr.String())
			}
			out := stdout.String()
			for _, needle := range []string{
				"bootstrap", "hook pre-receive", "version",
				"REFWEIR_LISTEN_ADDR", "REFWEIR_SSH_ADDR", "REFWEIR_DATA_DIR",
				"REFWEIR_PUBLIC_URL", "REFWEIR_JWT_SECRET", "REFWEIR_AUDIT_LOG",
			} {
				if !strings.Contains(out, needle) {
					t.Errorf("help output missing %q: %s", needle, out)
				}
			}
		})
	}
}

// Command refweird is the primary server daemon for refweir.dev.
// It hosts the Smart-HTTP Git transport, REST API, Model Context Protocol (MCP) server,
// and supports offline administrator bootstrap.
package main

import (
	"bufio"
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/RavaniRoshan/refweir/internal/app"
	"github.com/RavaniRoshan/refweir/internal/audit"
	"github.com/RavaniRoshan/refweir/internal/config"
	"github.com/RavaniRoshan/refweir/internal/security"
)

var version = "dev"

const usageText = `refweird <command>

Subcommands:
  bootstrap               Initialize the data directory, admin user, and demo repository
  hook pre-receive        Run the Git pre-receive security hook from stdin
  version                 Print the daemon version (also --version)
  --help, -h, help        Print this usage and exit without starting the server

Environment variables:
  REFWEIR_LISTEN_ADDR     HTTP Smart-HTTP / API bind address (default 127.0.0.1:8080)
  REFWEIR_SSH_ADDR        Pure-Go SSH bind address (default 127.0.0.1:2222)
  REFWEIR_DATA_DIR        Data directory for SQLite, keys, and audit log (default data)
  REFWEIR_PUBLIC_URL      Public base URL (default derived from REFWEIR_LISTEN_ADDR)
  REFWEIR_GIT_URL         Git host:port (default derived from REFWEIR_LISTEN_ADDR)
  REFWEIR_JWT_SECRET      Lease signing key, at least 32 bytes (otherwise generated in data dir)
  REFWEIR_AUDIT_LOG       Durable JSON-lines audit log path (or "off")
  REFWEIR_METRICS_PUBLIC  Set to 1 to allow /metrics from non-loopback addresses
`

func main() {
	os.Exit(run(os.Args[1:], os.Stdout, os.Stderr))
}

func run(args []string, stdout, stderr io.Writer) int {
	log.SetOutput(stderr)
	if len(args) > 0 {
		switch args[0] {
		case "--version", "version":
			fmt.Fprintf(stdout, "refweird %s\n", version)
			return 0
		case "--help", "-h", "help":
			fmt.Fprint(stdout, usageText)
			return 0
		}
	}

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config: %v", err)
	}
	cfg.Version = version

	// Check for CLI subcommands
	if len(args) > 0 && args[0] == "hook" {
		if len(args) > 1 && args[1] == "pre-receive" {
			closeAudit := openHookAudit()
			hookErr := security.PreReceiveHook(os.Stdin, stderr)
			closeAudit()
			if hookErr != nil {
				return 1
			}
			return 0
		}
		fmt.Fprintln(stderr, "Usage: refweird hook pre-receive")
		return 1
	}

	if len(args) > 0 && args[0] == "bootstrap" {
		fs := flag.NewFlagSet("bootstrap", flag.ExitOnError)
		fs.SetOutput(stderr)
		email := fs.String("email", "", "Admin user email address (required)")
		namespace := fs.String("namespace", "", "Initial admin namespace slug (required)")
		dataDir := fs.String("data-dir", cfg.DataDir, "Path to refweir.dev data directory")
		if err := fs.Parse(args[1:]); err != nil {
			log.Fatalf("bootstrap: %v", err)
		}

		if *email == "" || *namespace == "" {
			fmt.Fprintln(stderr, "Usage: refweird bootstrap --email <email> --namespace <slug> [--data-dir <path>]")
			return 1
		}

		absDataDir, err := filepath.Abs(*dataDir)
		if err != nil {
			log.Fatalf("bootstrap: resolve data dir: %v", err)
		}
		*dataDir = absDataDir

		if os.Getenv("REFWEIR_TELEMETRY_OPT_IN") == "" {
			if info, err := os.Stdin.Stat(); err == nil && info.Mode()&os.ModeCharDevice != 0 {
				fmt.Print("Send an anonymous activation metric? [y/N] ")
				answer, _ := bufio.NewReader(os.Stdin).ReadString('\n')
				choice := "0"
				switch strings.ToLower(strings.TrimSpace(answer)) {
				case "y", "yes":
					choice = "1"
				}
				_ = os.MkdirAll(*dataDir, 0o700)
				_ = os.WriteFile(filepath.Join(*dataDir, "telemetry_opt_in"), []byte(choice), 0o600)
			}
		}

		cfg.DataDir = *dataDir
		res, err := app.Bootstrap(context.Background(), cfg, *email, *namespace)
		if err != nil {
			log.Fatalf("bootstrap failed: %v", err)
		}

		fmt.Println("refweir.dev bootstrap complete!")
		fmt.Println("--------------------------------------------------------------------------------")
		fmt.Printf("User:       %s (id: %s)\n", res.User.Email, res.User.ID)
		fmt.Printf("Namespace:  %s (id: %s)\n", res.Namespace.Slug, res.Namespace.ID)
		fmt.Printf("Repository: %s\n", res.Repo.FullName)
		fmt.Printf("API Key:    %s\n", res.RawKey)
		fmt.Println("--------------------------------------------------------------------------------")
		fmt.Println("IMPORTANT: Store this API key securely. It will not be shown again.")
		fmt.Println()
		fmt.Println("=== Agent Configuration Snippets ===")
		fmt.Println()
		fmt.Println("Claude Code (~/.claude/settings.json or command line):")
		fmt.Printf("  claude mcp add refweir %s/mcp --header \"Authorization: Bearer %s\"\n\n", cfg.PublicURL, res.RawKey)
		fmt.Println("  Or add to ~/.claude/settings.json:")
		fmt.Printf(`  {
    "mcpServers": {
      "refweir": {
        "url": "%s/mcp",
        "headers": {
          "Authorization": "Bearer %s"
        }
      }
    }
  }`+"\n", cfg.PublicURL, res.RawKey)
		fmt.Println()
		fmt.Println("IDE / Editor MCP Configuration (mcp.json):")
		fmt.Printf(`  {
    "mcpServers": {
      "refweir": {
        "url": "%s/mcp",
        "headers": {
          "Authorization": "Bearer %s"
        }
      }
    }
  }`+"\n", cfg.PublicURL, res.RawKey)
		fmt.Println()
		fmt.Println("Cline (cline_mcp_settings.json):")
		fmt.Printf(`  {
    "mcpServers": {
      "refweir": {
        "url": "%s/mcp",
        "headers": {
          "Authorization": "Bearer %s"
        },
        "disabled": false,
        "autoApprove": []
      }
    }
  }`+"\n", cfg.PublicURL, res.RawKey)
		fmt.Println()
		fmt.Println("Codex (TOML):")
		fmt.Fprintf(stdout, `  [mcp.servers.refweir]
  url = "%s/mcp"
  headers = { Authorization = "Bearer %s" }`+"\n", cfg.PublicURL, res.RawKey)
		return 0
	}

	// Durable audit trail: append every event to a JSON-lines file alongside the
	// database. The in-memory ring buffer remains available to the admin API.
	// Set REFWEIR_AUDIT_LOG to a path to override, or "off" to disable the file.
	auditPath := filepath.Clean(os.Getenv("REFWEIR_AUDIT_LOG"))
	if auditPath == "" || auditPath == "." {
		auditPath = filepath.Join(cfg.DataDir, "audit.log")
	}
	if auditPath != "off" {
		auditDir := filepath.Clean(filepath.Dir(auditPath))
		// #nosec G703 -- operator configured audit directory
		if mkErr := os.MkdirAll(auditDir, 0o700); mkErr != nil {
			log.Printf("refweird: cannot create audit log directory: %v", mkErr)
		}
		auditLogger, aerr := audit.NewFileLogger(auditPath)
		if aerr != nil {
			log.Printf("refweird: file audit log unavailable (%v); audit stays on stderr and in memory", aerr)
		} else {
			audit.SetDefaultLogger(auditLogger)
			// Child processes (the pre-receive hook invoked by git) inherit the
			// environment; point them at the same durable log.
			_ = os.Setenv("REFWEIR_AUDIT_LOG", auditPath)
			defer func() {
				if cerr := auditLogger.Close(); cerr != nil {
					log.Printf("refweird: error closing audit log: %v", cerr)
				}
			}()
			fmt.Printf("refweird audit log: %s\n", auditPath)
		}
	}

	application, err := app.Open(cfg)
	if err != nil {
		log.Fatalf("refweird: failed to initialize application: %v", err)
	}
	defer func() {
		if err := application.Close(); err != nil {
			log.Printf("refweird: error closing application: %v", err)
		}
	}()

	if cfg.SSHAddr != "" && cfg.SSHAddr != "none" {
		if err := application.StartSSH(); err != nil {
			log.Printf("refweird: failed to start SSH server on %s: %v", cfg.SSHAddr, err)
		} else {
			fmt.Printf("refweird SSH listening on %s\n", cfg.SSHAddr)
		}
	}

	server := &http.Server{
		Addr:              cfg.ListenAddr,
		Handler:           application.Handler(),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       60 * time.Second,
		WriteTimeout:      120 * time.Second,
		IdleTimeout:       120 * time.Second,
		MaxHeaderBytes:    1 << 20,
	}

	shutdown := make(chan os.Signal, 1)
	signal.Notify(shutdown, os.Interrupt, syscall.SIGTERM)

	if !isLoopbackAddr(cfg.ListenAddr) || (cfg.SSHAddr != "" && cfg.SSHAddr != "none" && !isLoopbackAddr(cfg.SSHAddr)) {
		fmt.Fprintln(stderr, "WARNING: refweird is binding to a non-loopback address without built-in TLS. Terminate TLS behind a reverse proxy and restrict network access before exposing this server.")
	}

	serverErr := make(chan error, 1)
	go func() {
		fmt.Fprintf(stdout, "refweird listening on %s (publicURL=%s gitURL=%s dataDir=%s sshAddr=%s)\n",
			cfg.ListenAddr, cfg.PublicURL, cfg.GitURL, cfg.DataDir, cfg.SSHAddr)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			serverErr <- err
		}
	}()

	select {
	case err := <-serverErr:
		log.Fatalf("refweird: server error: %v", err)
	case sig := <-shutdown:
		fmt.Fprintf(stdout, "\nrefweird: received signal %v, shutting down gracefully...\n", sig)
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := server.Shutdown(ctx); err != nil {
			log.Printf("refweird: shutdown error: %v", err)
		}
	}
	return 0
}

// isLoopbackAddr reports whether a host:port bind address is restricted to loopback.
func isLoopbackAddr(addr string) bool {
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		return false
	}
	host = strings.Trim(host, "[]")
	if host == "localhost" {
		return true
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

// openHookAudit opens the shared audit log for the pre-receive subprocess. The
// hook is spawned by git from the daemon, so it inherits REFWEIR_AUDIT_LOG (set
// by the parent) or REFWEIR_DATA_DIR. It returns a no-op when no durable log is
// configured, leaving events on stderr.
func openHookAudit() func() {
	path := os.Getenv("REFWEIR_AUDIT_LOG")
	if path == "" {
		if dataDir := os.Getenv("REFWEIR_DATA_DIR"); dataDir != "" {
			path = filepath.Join(dataDir, "audit.log")
		}
	}
	if path == "" || path == "off" {
		return func() {}
	}
	logger, err := audit.NewFileLogger(path)
	if err != nil {
		return func() {}
	}
	audit.SetDefaultLogger(logger)
	return func() { _ = logger.Close() }
}

# CI/CD Remediation Review

- [ ] Replace the legacy `.github/workflows/deploy-ssh.yml` workflow with a Domavia-driven deployment routine or retire it entirely. It still performs ad-hoc `kubectl` commands over SSH and bypasses the new CLI entry points.

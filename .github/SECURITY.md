# Security Policy

## Supported Versions

We actively support the following versions with security updates:

| Version | Supported          |
| ------- | ------------------ |
| 1.x.x   | :white_check_mark: |

## Reporting a Vulnerability

We take security vulnerabilities seriously. If you discover a security vulnerability, please follow
these steps:

1. **Do not** create a public GitHub issue for the vulnerability
2. Email us at security@skydrop.com with details of the vulnerability
3. Include steps to reproduce the issue if possible
4. Allow us reasonable time to address the issue before public disclosure

## Security Measures

### Automated Security Scanning

- **Dependency Scanning**: Automated daily scans using `audit-ci` and GitHub's Dependabot
- **Code Analysis**: CodeQL analysis for security vulnerabilities
- **Secret Scanning**: TruffleHog OSS for detecting exposed secrets
- **License Compliance**: Automated license checking to prevent GPL contamination

### Security Best Practices

- All dependencies are regularly updated via Dependabot
- Security patches are prioritized and applied quickly
- Secrets are managed through secure environment variables
- All CI/CD pipelines include security checks
- Code reviews are required for all changes

### Vulnerability Response

When a vulnerability is reported or discovered:

1. We will acknowledge receipt within 24 hours
2. We will provide an initial assessment within 72 hours
3. We will work to resolve critical vulnerabilities within 7 days
4. We will provide regular updates on progress
5. We will coordinate disclosure timing with the reporter

## Security Configuration

### Environment Variables

All sensitive configuration is managed through environment variables:

- Database credentials
- API keys and tokens
- Encryption secrets
- Third-party service credentials

### Kubernetes Security

- Network policies restrict inter-pod communication
- Resource limits prevent resource exhaustion
- Security contexts run containers as non-root users
- Secrets are managed through Kubernetes secrets

## Contact

For security-related questions or concerns, contact:

- Email: security@skydrop.com
- For urgent issues, include "URGENT SECURITY" in the subject line

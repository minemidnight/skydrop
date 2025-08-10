# Requirements Document

## Introduction

This spec focuses on getting the existing SkyDrop application running locally using the current k3d cluster infrastructure. The CLI and Kubernetes setup already exist - we just need to ensure the web application runs properly in development mode and uses appropriate ports.

## Requirements

### Requirement 1

**User Story:** As a developer, I want to run `skydrop setup` and have everything work, so that I can start developing immediately.

#### Acceptance Criteria

1. WHEN I run `skydrop setup` THEN the k3d cluster SHALL start successfully
2. WHEN the cluster is running THEN all Kubernetes services SHALL be deployed and healthy
3. WHEN I check `skydrop status` THEN it SHALL show all services as running
4. WHEN setup completes THEN I SHALL be able to access the application at the configured local domains

### Requirement 2

**User Story:** As a developer, I want the web application to run in development mode, so that I can see changes immediately.

#### Acceptance Criteria

1. WHEN I run the web app in dev mode THEN it SHALL use a non-conflicting port (not 3000)
2. WHEN I make code changes THEN the application SHALL hot-reload automatically
3. WHEN the app starts THEN it SHALL connect to the local database in the cluster
4. WHEN I access the app THEN all API calls SHALL work with the local backend

### Requirement 3

**User Story:** As a developer, I want clear documentation on how to run the system locally, so that I don't have to guess.

#### Acceptance Criteria

1. WHEN I read the documentation THEN it SHALL clearly explain the setup process
2. WHEN I follow the steps THEN they SHALL work without additional configuration
3. WHEN I encounter issues THEN the documentation SHALL provide troubleshooting steps
4. WHEN I want to reset THEN the documentation SHALL explain how to clean up
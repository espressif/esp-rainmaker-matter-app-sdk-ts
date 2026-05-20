# Changelog

All notable changes to this project will be documented in this file.  
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) and follows the [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) format.

## [v2.0.1]

> Supports [@espressif/rainmaker-base-sdk ^3.0.1](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/3.0.1)

### Changed

- **RainMaker Base SDK Dependency Versioning**

  - Updated RainMaker Base SDK dependency from a fixed version to semver caret (`^`) versioning.
  - Allows automatic adoption of compatible minor and patch updates within the same major version.

## [v2.0.0]

> Supports [@espressif/rainmaker-base-sdk v3.0.0](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/3.0.0)

### Changed

- **RainMaker Base SDK Version Upgrade**

  - Updated Matter SDK to maintain compatibility with the latest RainMaker Base SDK.

## [v1.1.0]
 
> Supports [@espressif/rainmaker-base-sdk v2.2.2](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/2.2.2)
 
### Added
 
- **Matter Subscription Channel**:
 
  - Introduced real-time Matter attribute subscriptions.
  - Added a platform-agnostic adapter interface for flexible Matter SDK integrations.
  - Automatically maps Matter cluster updates (e.g., power, brightness, colour attributes) into RainMaker compatible parameters.
 
- **Matter Device Types & Fabric APIs**:
 
  - Added support for standardized Matter device types based on official specifications.
  - Introduced fabric-level APIs to retrieve and manage Matter nodes.
  - Unified Matter device metadata into a consistent and canonical structure.
  - Cleanly separated external API response models from internal SDK models for better maintainability.
 
- **Type Safety & Code Cleanup**:
 
  - Improved commissioning validation and removed unsafe type handling.
  - Simplified discovery and transport management by removing unnecessary stateful components.
  - Fixed adapter interface inconsistencies and aligned documentation.

## [v1.0.2]

> Supports [@espressif/rainmaker-base-sdk v2.0.5](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/2.0.5)

### Changed

- **Improved Error Handling**:
  - Simplified commissioning errors by removing redundant types and using a unified error-handling approach.

- **Improved Device Data Processing**:
  - Enhanced device data parsing with fallback support and more reliable identification of RainMaker-enabled and pure Matter devices.

## [v1.0.1]

> Supports [@espressif/rainmaker-base-sdk v2.0.5](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/2.0.5)

### Added

- **Metadata Support in Commissioning Confirmation**:
  - Metadata is now included in `ESPRMConfirmRequestEventData` interface to support device-specific information.

## [v1.0.0]

> Supports [@espressif/rainmaker-base-sdk v2.0.5](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/2.0.5)

### Added

This is the **initial release** of `@espressif/rainmaker-matter-sdk`, designed to provide comprehensive Matter protocol support for Mobile applications.

#### Core Features:

- **Matter Fabric Management**:
  - Create and manage Matter fabrics with certificate generation
  - Fabric discovery and details retrieval with full certificate authority capabilities
  - Support for fabric-specific Identity Protection Keys (IPK) and Root CA certificates
  - Convert regular RainMaker groups to Matter-enabled fabrics

- **Device Commissioning & Node Management**:
  - Add Matter nodes to fabrics using Certificate Signing Requests (CSR)
  - Support for both pure Matter devices and RainMaker-enabled Matter devices
  - Challenge-response authentication for secure device commissioning
  - Matter node status monitoring and management
  - RainMaker-Matter node ID mapping and synchronization

- **Certificate Management**:
  - Issue Node Operational Certificates (NOCs) for Matter devices
  - Generate user certificates for fabric access control
  - Batch certificate issuance for multiple fabrics
  - Support for certificate metadata and tagging

- **Advanced Fabric Operations**:
  - Retrieve fabric lists with optional node details and Matter node mappings
  - Paginated responses for efficient handling of large datasets
  - Fabric search by ID and name with additional parameter support

- **Cross-Platform Compatibility**:
  - Designed to work with **React Native** and other cross-platform frameworks
  - TypeScript support with comprehensive type definitions
  - ESM and CommonJS module support for maximum compatibility

This release establishes the foundation for Matter protocol integration within the ESP RainMaker ecosystem, enabling developers to build applications that seamlessly bridge cloud-based RainMaker services with local Matter mesh networks while maintaining **scalability**, **security**, and **cross-platform compatibility**.

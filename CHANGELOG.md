# Changelog

All notable changes to this project will be documented in this file.  
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) and follows the [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) format.

## [v3.2.1]

> Supports [@espressif/rainmaker-base-sdk ^3.2.0](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/3.2.0)

### Added

- **Package Exports**

  - Added an `exports` map with ESM, CJS and type entry points for the root and the main classes.

## [v3.2.0]

> Supports [@espressif/rainmaker-base-sdk ^3.2.0](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/3.2.0)

### Added

- **Hue and Saturation on Pure Matter Lights**

  - Color Control endpoints that advertise only the `CurrentX` / `CurrentY` pair now expose `hue` and `saturation` params. Values derive from the XY pair and writes invoke `MoveToColor`.
  - Reads and writes on an endpoint are serialised, and a write takes the sibling component's current value, so consecutive hue and saturation changes compose instead of reverting each other.
  - New exports: `hueSaturationToMatterXy`, `matterXyToHueSaturation`, `MATTER_XY_SCALE`, `MATTER_XY_MAX`, `clearXyColorStateMemory`, the `XyColorComponent` type and the `xyColorComponent` param field.
  - New `MISSING_MATTER_NODE_ID` control error for nodes that have no Matter node id yet.

- **Hybrid RainMaker + Matter Nodes**

  - The cloud Matter node id is preserved on RainMaker nodes that also carry Matter metadata, so every phone can reach them on the local network.

### Fixed

- **Endpoint Device Type Resolution**

  - Endpoint-level `DeviceTypeList` is resolved across iOS (id array) and Android (scalar) metadata shapes before falling back to the legacy node-level `deviceType`. Nodes without a parseable id no longer produce `matter:undefined` device types.

- **Cross-Platform Build**

  - Replaced `rollup-plugin-typescript2` with `@rollup/plugin-typescript`. The ESM and CJS bundles use separate plugin instances, and type declarations are emitted by a dedicated `npm run build:types` step (`tsconfig.types.json`), fixing the CI build across platforms.

## [v3.1.0]

> Supports [@espressif/rainmaker-base-sdk ^3.2.0](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/3.2.0)

### Added

- **Matter Control Transport Manager**

  - Pluggable transport layer routes `getValue()` / `setValue()` through a priority-ordered delegate instead of calling the control adapter directly.
  - Falls back to the next available transport on failure; reports `NODE_UNREACHABLE` when no transport is reachable.
  - Apps can override per-mode handlers via `node.customTransportManagers`.

- **Matter Controller Discovery**

  - Detects Matter controller nodes in group node lists and emits `matterControllerFound` / `matterControllerLost` events as controllers join or leave a fabric.
  - Known controllers are persisted per group so lifecycle events are emitted correctly across app restarts.

- **Matter Controller Transport**

  - Built-in `matter_controller` transport routes read, write, and invoke through a fabric controller node via RainMaker command-response APIs.
  - Apps enable it by registering `availableTransports.matter_controller` with `controllerNodeId` metadata on target nodes.
  - Used as a fallback when local LAN control is unavailable (default order: `matter_local` → `matter_controller`).

## [v3.0.0]

> Supports [@espressif/rainmaker-base-sdk ^3.0.1](https://www.npmjs.com/package/@espressif/rainmaker-base-sdk/v/3.1.0)

### Added

- **Matter Metadata in Node Transformation**

  - Matter metadata from API responses is parsed into structured endpoints, clusters, devices, and params.
  - `MatterNodeRegistry` provides an in-memory lookup table mapping `nodeId`, `matterNodeId`, and `fabricId` for registered Matter nodes.

- **Control & Subscription Adapters**

  - Platform-agnostic control and subscription adapter interfaces for flexible Matter SDK integrations.
  - Real-time attribute subscriptions through `EventSubscriptionModel` and the Matter subscription adapter.

- **Matter APIs for Fabric, User & Node**

  - Fabric: `getNodesWithDetails` for enriched node data within a fabric.
  - User: `getGroups`, `getFabricById`, and `getNodeDetails` for unified group, fabric, and node access.
  - Node: Matter metadata and cluster helpers (`getMatterMetadata`, `hasCluster`, `getServerClusters`, etc.).

- **Device Control**

  - Control Matter devices and read/write attributes via `ESPRMMatterDevice` and `ESPRMMatterDeviceParam`.

- **Cluster Config & Param Building**

  - `registerClusterConfig` to map cluster attributes into RainMaker-compatible params with minimal setup.

### Removed

- **Removed APIs**

  - `ESPRMFabric.getMatterNodes` and `ESPRMFabric.getRMMatterNodeList` — superseded by `getNodesWithDetails`.
  - `ESPRMUser.getFabricByName`, `ESPRMUser.getGroupsAndFabrics`, and `ESPRMUser.prepareFabricForCommissioning` — superseded by `getGroups`, `getFabricById`, and the consolidated commissioning flow.
  - Standalone local Matter transport (`ESPMatterLocalTransport`) — Matter device interactions now go through the control and subscription adapters.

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

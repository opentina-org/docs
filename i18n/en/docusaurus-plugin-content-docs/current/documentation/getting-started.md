---
sidebar_position: 3
---

# Getting started

Host dependencies, Docker, and OEM injection are documented in the [build README](https://github.com/opentina-org/build/blob/tina-dev/README.md). The following are the minimal steps.

## 1. Fetch sources

```bash
git clone -b tina-dev https://github.com/opentina-org/build.git
cd build
./build.sh init
```

`init` downloads the manifest projects into `sources/` (including this `docs` tree). Existing git directories are skipped.

Access to private `opentina-org` repositories requires the corresponding read credentials.

## 2. List boards and rootfs types

```bash
./build.sh targets
```

Current `BOARD_NAME` values: `radxa_a7a`, `demo_aiot_a733_v3`.  
Rootfs: `buildroot` (default), `debian`, `ubuntu`, `yocto`, `openwrt`.

## 3. Build

```bash
# Default Buildroot + OP-TEE
./build.sh radxa_a7a build

# Pick a distro
./build.sh radxa_a7a debian build
./build.sh demo_aiot_a733_v3 ubuntu build

# Disable OP-TEE
./build.sh --no-optee radxa_a7a build

# Compile a single component
./build.sh radxa_a7a build linux
./build.sh radxa_a7a debian build debian
```

Artifacts are written to `output/<BOARD_NAME>/`. The full card image is `sdcard.img`.

Optional: `./build.sh --docker …` or `OPENTINA_DOCKER=1` runs inside the Ubuntu 24.04 image from `docker/Dockerfile`. Yocto should be built on the host; do not run bitbake as root.

## 4. Command shape

```text
./build.sh [--docker] [--optee|--no-optee] <BOARD_NAME> [ROOTFS] <build|clean> [COMPONENT…]
```

If `COMPONENT` is omitted, all components are built in the default order. See [Architecture and boot](./architecture.md).

To update existing `sources/` trees (not a first-time init):

```bash
./scripts/repo_clone.sh --sync ./scripts/opentina-manifest.xml
```

---
sidebar_position: 3
---

# 快速开始

完整依赖、Docker、OEM 说明以 [build 仓库 README](https://github.com/opentina-org/build/blob/tina-dev/README.md) 为准。下文给出最简步骤。

## 1. 获取源码

```bash
git clone -b tina-dev https://github.com/opentina-org/build.git
cd build
./build.sh init
```

`init` 依据 `scripts/opentina-manifest.xml` 将子项目下载至 `sources/`（含本 `docs` 仓库）。已存在的 git 目录将被跳过。

访问 `opentina-org` 下的私有仓库须具备相应读取权限。

## 2. 查询支持的开发板与 rootfs

```bash
./build.sh targets
```

当前 `BOARD_NAME`：`radxa_a7a`、`demo_aiot_a733_v3`。  
rootfs：`buildroot`（默认）、`debian`、`ubuntu`、`yocto`、`openwrt`。

## 3. 编译

```bash
# 默认 Buildroot + OP-TEE
./build.sh radxa_a7a build

# 指定发行版
./build.sh radxa_a7a debian build
./build.sh demo_aiot_a733_v3 ubuntu build

# 关闭 OP-TEE
./build.sh --no-optee radxa_a7a build

# 仅编译指定组件
./build.sh radxa_a7a build linux
./build.sh radxa_a7a debian build debian
```

产物在 `output/<BOARD_NAME>/`，完整卡镜像为 `sdcard.img`。

可选：`./build.sh --docker …` 或 `OPENTINA_DOCKER=1` 在 Ubuntu 24.04 构建镜像内执行（与 `docker/Dockerfile` 对齐）。Yocto 建议在宿主机编译，请勿以 root 用户运行 bitbake。

## 4. 常用命令形态

```text
./build.sh [--docker] [--optee|--no-optee] <BOARD_NAME> [ROOTFS] <build|clean> [COMPONENT…]
```

未指定 `COMPONENT` 时按默认顺序编译全部组件。组件名见 [架构与启动链](./architecture.md)。

同步已有 `sources/`（非首次 init）：

```bash
./scripts/repo_clone.sh --sync ./scripts/opentina-manifest.xml
```

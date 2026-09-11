---
sidebar_position: 4
---

# 支持的开发板

板级目录在 `build/configs/<目录>/`。命令行第一个参数必须与该目录 `config` 里的 **`BOARD_NAME`** 一致（不一定等于目录名）。可以通过如下命令列出全部板与 rootfs：

```bash
./build.sh targets
```

## 当前板型

| `BOARD_NAME` | 展示名 | 配置目录 | U-Boot defconfig | 设备树 |
| --- | --- | --- | --- | --- |
| `radxa_a7a` | Radxa A7A | `configs/radxa_a7a` | `radxa-cubie-a7a_defconfig` | `sun60i-a733-radxa-a7a.dtb` |
| `demo_aiot_a733_v3` | Allwinner DEMO AIOT v3 | `configs/demo_aiot_a733_v3` | `allwinner-a733-aiotdemo_defconfig` | `sun60i-a733-demo-aiot.dtb` |

两块板共用：

- 交叉前缀默认 `aarch64-linux-gnu-`（`OPENTINA_CROSS_COMPILE`）
- 内核 `a733_minimal_defconfig`，再按 rootfs / OP-TEE 合并 fragment
- GPT 分区见 [架构与启动链](./architecture.md)
- 串口：`ttyS0,115200`（demo 板为 `115200n8`）
- OpenWrt target / subtarget：`sunxi` / `armv8`
- Yocto `MACHINE` 默认 `a733-aiot`（与 `BOARD_NAME` 独立；内核仍由本项目 `linux` 组件构建）

## 板级 `config` 常用变量

| 变量 | 含义 |
| --- | --- |
| `BOARD_NAME` | 与 `./build.sh` 第一个参数一致 |
| `PRETTY_NAME` | `targets` 列表中的说明 |
| `FDT_NAME` | 复制到 `output/` 与 boot FAT 的 dtb 文件名 |
| `UBOOT_CONFIG` / `LINUX_CONFIG` | defconfig 名 |
| `PARTITION_CONFIG` | `genimage` 配置 |
| `BUILDROOT_DEFCONFIG` | 同目录下的 Buildroot 片段 |
| `OPENWRT_CONFIG` | 同目录下的 OpenWrt `.config` 种子 |
| `EXTLINUX_ROOT` / `EXTLINUX_CONSOLE` | 写入 `extlinux.conf` 的 `append` |
| `OPENTINA_OPTEE` | 板级 OP-TEE 默认；命令行 / 环境变量优先 |

新增板型：复制一套 `configs/<新目录>/`（至少包含 `config` 与 `partitions.cfg`），并保证 `BOARD_NAME` 全局唯一。

---
sidebar_position: 2
---

# 架构与启动链

OpenTina 将固件划分为可独立编译的组件，由 [`build`](https://github.com/opentina-org/build) 按依赖顺序编排。rootfs 仅提供用户空间；内核与 bootloader 始终使用本项目组件。

## 启动链

OP-TEE **开启**（默认，`--optee` / `OPENTINA_OPTEE=1`）：

```text
BROM → boot0 → SPL FIT（BL31 + BL32/OP-TEE + U-Boot）→ TF-A → OP-TEE → U-Boot → Linux
```

OP-TEE **关闭**（`--no-optee` / `OPENTINA_OPTEE=0`）：

```text
BROM → boot0 → SPL FIT（BL31 + U-Boot）→ TF-A → U-Boot → Linux
```

关闭后 ATF 使用 `SPD=none`，U-Boot 不打包 BL32，内核 DTB 将移除 TZDRAM/SHM `reserved-memory` 与 `firmware/optee`，以免 Image 落入 `0x40000000` 处约 32 MiB 的 `no-map` 区域。

在启用与关闭之间切换后，须重新编译 **atf + uboot**（以及 **linux / rootfs**），否则会残留旧的 `SPD=opteed` 或 FIT 中的 BL32。

## 默认构建组件

| 组件 | 作用 |
| --- | --- |
| `optee` | OP-TEE OS（BL32），`tee.bin` 加载到 DRAM `0x40000000`。仅 `OPENTINA_OPTEE=1` 时出现在默认链 |
| `atf` | Trusted Firmware-A（BL31；开启 OP-TEE 时 `SPD=opteed`） |
| `uboot` | U-Boot SPL FIT；依赖 `atf`，开启 OP-TEE 时还依赖 `optee` |
| `linux` | Linux 内核、dtb、模块；开启 OP-TEE 时合并 `linux-optee.fragment` |
| `br2` / `ubuntu` / `debian` / `yocto` / `openwrt` | 当前 `OPENTINA_ROOTFS` 对应的 rootfs，产物统一为 `rootfs.ext2` |
| `bootfs` | FAT 启动目录（`vmlinuz`、dtb、`extlinux.conf`），依赖 `linux` |
| `image` | `genimage` 生成 `sdcard.img` |

内核命令行来自板级 `EXTLINUX_ROOT` + `EXTLINUX_CONSOLE` 写入的 `extlinux/extlinux.conf`（U-Boot distroboot），需与 GPT 根分区序号一致。

## SD 卡 GPT 布局

两块已支持板使用同一套 `partitions.cfg` 结构：

| 分区 | 偏移 | 大小 | 镜像 |
| --- | --- | --- | --- |
| `boot0` | 128 KiB | — | `boot0.fex`（来自 `awbin`） |
| `uboot` | 16400 KiB | — | `u-boot.fex`（SPL FIT + 打包头） |
| `boot` | 20 MiB | 128 MiB | `boot.img`（FAT：内核 / dtb / extlinux） |
| `root` | 148 MiB | 2048 MiB | `rootfs.ext2`（ext4 亦可，文件名沿用 `.ext2`） |

默认 `EXTLINUX_ROOT=root=/dev/mmcblk0p4 rw rootwait`，对应 GPT 上第 4 个分区。Debian / Yocto 还会追加 `systemd.gpt_auto=0`，以免 systemd 将 FAT 启动区误挂载为 `/boot`。

## 源码与产物目录

在 `build` 仓库根目录：

| 路径 | 说明 |
| --- | --- |
| `sources/` | manifest 下载的子项目（本仓库位于 `sources/docs`） |
| `configs/<板>/` | 板级 `config`、`partitions.cfg`、rootfs 片段 |
| `output/<BOARD_NAME>/` | `sdcard.img`、`Image.gz`、dtb、`u-boot.fex`、`rootfs.ext2`、`.done.*` |

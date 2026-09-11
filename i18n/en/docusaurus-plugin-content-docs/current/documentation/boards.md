---
sidebar_position: 4
---

# Supported boards

Board files live under `build/configs/<dir>/`. The first `./build.sh` argument must match **`BOARD_NAME`** in that directory’s `config` (not necessarily the directory name). List boards and rootfs types:

```bash
./build.sh targets
```

## Current boards

| `BOARD_NAME` | Pretty name | Config dir | U-Boot defconfig | Device tree |
| --- | --- | --- | --- | --- |
| `radxa_a7a` | Radxa A7A | `configs/radxa_a7a` | `radxa-cubie-a7a_defconfig` | `sun60i-a733-radxa-a7a.dtb` |
| `demo_aiot_a733_v3` | Allwinner DEMO AIOT v3 | `configs/demo_aiot_a733_v3` | `allwinner-a733-aiotdemo_defconfig` | `sun60i-a733-demo-aiot.dtb` |

Both boards share:

- Cross prefix `aarch64-linux-gnu-` by default (`OPENTINA_CROSS_COMPILE`)
- Kernel `a733_minimal_defconfig`, plus fragments for rootfs / OP-TEE
- The GPT layout in [Architecture and boot](./architecture.md)
- Serial: `ttyS0,115200` (demo board uses `115200n8`)
- OpenWrt target / subtarget: `sunxi` / `armv8`
- Yocto `MACHINE` default `a733-aiot` (independent of `BOARD_NAME`; the kernel is still the OpenTina `linux` component)

## Common board `config` variables

| Variable | Meaning |
| --- | --- |
| `BOARD_NAME` | Must match the first `./build.sh` argument |
| `PRETTY_NAME` | Label in `targets` |
| `FDT_NAME` | dtb copied to `output/` and the boot FAT |
| `UBOOT_CONFIG` / `LINUX_CONFIG` | defconfig names |
| `PARTITION_CONFIG` | `genimage` config |
| `BUILDROOT_DEFCONFIG` | Buildroot fragment in the same directory |
| `OPENWRT_CONFIG` | OpenWrt `.config` seed in the same directory |
| `EXTLINUX_ROOT` / `EXTLINUX_CONSOLE` | `append` line in `extlinux.conf` |
| `OPENTINA_OPTEE` | Board default for OP-TEE; CLI / env win |

To add a board, copy a `configs/<new>/` tree (at least `config` and `partitions.cfg`) and keep `BOARD_NAME` unique.

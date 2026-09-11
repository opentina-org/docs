---
sidebar_position: 2
---

# Architecture and boot

OpenTina splits firmware into independently built components. [`build`](https://github.com/opentina-org/build) runs them in dependency order. A rootfs supplies userspace only; the kernel and bootloader always come from these components.

## Boot chain

OP-TEE **enabled** (default, `--optee` / `OPENTINA_OPTEE=1`):

```text
BROM → boot0 → SPL FIT (BL31 + BL32/OP-TEE + U-Boot) → TF-A → OP-TEE → U-Boot → Linux
```

OP-TEE **disabled** (`--no-optee` / `OPENTINA_OPTEE=0`):

```text
BROM → boot0 → SPL FIT (BL31 + U-Boot) → TF-A → U-Boot → Linux
```

When OP-TEE is off, ATF uses `SPD=none`, U-Boot does not pack BL32, and the kernel DTB drops TZDRAM/SHM `reserved-memory` plus `firmware/optee`. That keeps the kernel Image out of the ~32 MiB `no-map` region at `0x40000000`.

After switching OP-TEE on or off, rebuild **atf + uboot** (and **linux / rootfs**) so leftover `SPD=opteed` or a FIT BL32 node cannot remain.

## Default components

| Component | Role |
| --- | --- |
| `optee` | OP-TEE OS (BL32); `tee.bin` is loaded at DRAM `0x40000000`. Present in the default chain only when `OPENTINA_OPTEE=1` |
| `atf` | Trusted Firmware-A (BL31; `SPD=opteed` when OP-TEE is on) |
| `uboot` | U-Boot SPL FIT; depends on `atf`, and on `optee` when OP-TEE is on |
| `linux` | Kernel, dtb, modules; merges `linux-optee.fragment` when OP-TEE is on |
| `br2` / `ubuntu` / `debian` / `yocto` / `openwrt` | Rootfs for the current `OPENTINA_ROOTFS`; output is always `rootfs.ext2` |
| `bootfs` | FAT boot tree (`vmlinuz`, dtb, `extlinux.conf`); depends on `linux` |
| `image` | `genimage` → `sdcard.img` |

The kernel command line is the `append` line in `extlinux/extlinux.conf` (`EXTLINUX_ROOT` + `EXTLINUX_CONSOLE`) when U-Boot uses distroboot. It must match the GPT root slot.

## SD-card GPT layout

Both supported boards share this `partitions.cfg` layout:

| Partition | Offset | Size | Image |
| --- | --- | --- | --- |
| `boot0` | 128 KiB | — | `boot0.fex` (from `awbin`) |
| `uboot` | 16400 KiB | — | `u-boot.fex` (SPL FIT + pack header) |
| `boot` | 20 MiB | 128 MiB | `boot.img` (FAT: kernel / dtb / extlinux) |
| `root` | 148 MiB | 2048 MiB | `rootfs.ext2` (may be ext4; filename stays `.ext2`) |

Default `EXTLINUX_ROOT=root=/dev/mmcblk0p4 rw rootwait` is GPT partition 4. Debian and Yocto also set `systemd.gpt_auto=0` so systemd does not auto-mount the FAT boot area as `/boot`.

## Trees and artifacts

From the `build` repo root:

| Path | Contents |
| --- | --- |
| `sources/` | Repositories downloaded by the manifest (this repo is `sources/docs`) |
| `configs/<board>/` | Board `config`, `partitions.cfg`, rootfs fragments |
| `output/<BOARD_NAME>/` | `sdcard.img`, `Image.gz`, dtb, `u-boot.fex`, `rootfs.ext2`, `.done.*` |

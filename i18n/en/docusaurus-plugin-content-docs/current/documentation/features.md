---
sidebar_position: 5
---

# Repository features

This page follows the current OpenTina recipes (`a733_minimal_defconfig`, board fragments, rootfs scripts). It is not a full IP catalog from the SoC datasheet. Kernel, device tree, and bootloader always come from OpenTina components; rootfs trees only supply userspace.

## Linux

Tree: [`opentina-org/linux`](https://github.com/opentina-org/linux) **`tina-dev`**, **6.18.14**. Board defconfig: `a733_minimal_defconfig`. Build merges extra fragments for rootfs / OP-TEE.

CPU: **6× Cortex-A55 + 2× Cortex-A76** (PSCI) in `sun60i-a733.dtsi`.

This branch has GMAC, UFS, the peripheral set, PowerVR, remoteproc, OP-TEE DTS, the MMC CD fix, and DEMO USB 2.0 A ports (EHCI/OHCI1). **Not in tree yet:** AIC8800 Wi-Fi/BT, NPU (VIPLite / galcore), Cedar VE, VIN.

### SoC drivers (enabled in the defconfig)

| Subsystem | Kconfig / driver | Notes |
| --- | --- | --- |
| Clock / pins | `SUN60I_A733_CPUPLL_CCU`, `PINCTRL_SUN60I_A733`, `PINCTRL_SUN55I_A523_R` | A733 CCU, main / R-domain pinctrl |
| CPUFreq / thermal | `ARM_ALLWINNER_SUN60I_CPUFREQ_NVMEM`, `ARM_ALLWINNER_SUNXI_DSUFREQ`, `SUN8I_THERMAL` | SID-calibrated OPP, DSU, THS |
| Storage | `MMC_SUNXI`, `SCSI_UFS_SUNXI`, `SPI_SUN6I`, `SPI_SUNXI_SPIF`, `MTD_SPI_NOR` | SD, UFS; SPI controllers are built, no NOR chip in the current board DTS |
| USB | `USB_EHCI_HCD_PLATFORM`, `USB_OHCI_HCD_PLATFORM`, gadget `USB_CONFIGFS_ACM` | Host is now `generic-ehci` / `generic-ohci`; DEMO enables ehci/ohci **0+1**, Radxa **1**. `USB_SUN60I_HCD` remains in the defconfig, but the DTS no longer uses `allwinner,sun60i-a733-ehci/ohci` (ehci0 and ehci1 cannot both run with IOMMU). dtsi also has MUSB OTG (disabled on both boards) |
| Type-C | `TYPEC_TCPCI`, `TYPEC_RT1711H` | HUSB311 on DEMO (`hynetek,husb311`); DP altmode / role-switch not wired yet |
| Ethernet | `STMMAC_ETH`, `DWMAC_SUN55I` (`default ARCH_SUNXI`), `REALTEK_PHY` | GMAC210 (`allwinner,sun60i-a733-gmac210`); DEMO enables RTL8211F |
| GPU | `DRM_POWERVR=m` | Imagination Rogue; firmware `rogue_36.56.104.183_v1.fw` in `/lib/firmware/powervr/` |
| Audio | `SND_SUN60I_A733_CODEC`, `SND_SUN4I_I2S`, `SND_SUN50I_DMIC` | On-die codec, I2S, DMIC (no external AC101B/AC107) |
| IOMMU / NSI | `SUNXI_IOMMU`, `SUNXI_NSI` | Translation; USB hosts currently have no `iommus` property |
| Remote cores | `AW_REMOTEPROC`, `AW_RPMSG_*`, `SUNXI_MSGBOX`, `HWSPINLOCK_SUN6I` | AMP remoteproc + rpmsg; DEMO starts with `echo start > /sys/class/remoteproc/remoteproc0/state` |
| Other | `RTC_DRV_SUN60I`, `PWM_SUNXI`, `SUN20I_GPADC`, `IR_SUNXI_{RX,TX}`, `SUNXI_WATCHDOG`, `NVMEM_SUNXI_SID`, `MFD_AXP20X_*` | RTC, PWM, GPADC, IR, watchdog, SID, AXP318W |
| Input | `KEYBOARD_SUNXI_LRADC`, `INPUT_AXP20X_PEK`; USB HID in distro fragments | LRADC keys, AXP PEK; defconfig leaves `HID_SUPPORT` off, Ubuntu/Debian/Yocto turn on USB HID |

DT fragments: `sun60i-a733.dtsi` plus `cpu-opp` / `gpu` / `nsi` (**no** `npu` / `ve` / `vin` dtsi). Board DTS: `sun60i-a733-radxa-a7a.dts`, `sun60i-a733-demo-aiot.dts`. The SoC dtsi includes `firmware/optee` and TZDRAM/SHM so `--no-optee` can delete them.

Current board `status = "okay"` (a compiled driver will not probe if the node stays disabled):

| Board | Enabled |
| --- | --- |
| DEMO AIOT | UART0, mmc0, UFS, GMAC+RTL8211F, USB ehci/ohci 0+1, Type-C HUSB311, AXP318W, GPU, on-die codec / I2S0 / DMIC, remoteproc, RTC, PWM, GPADC, LRADC, IR, IOMMU, spi0 |
| Radxa A7A | UART0, mmc0, USB ehci/ohci 1, AXP318W, GPU |

### Fragments merged per rootfs

The defconfig already has `CONFIG_NET` / `STMMAC_ETH` / `REALTEK_PHY` / `TMPFS`, so Buildroot also gets on-board GMAC.

| Fragment | When | Extra options |
| --- | --- | --- |
| `linux-optee.fragment` | `OPENTINA_OPTEE=1` | `TEE`, `OPTEE` (SMC to BL32) |
| `linux-systemd.fragment` | ubuntu / debian / yocto | IPv6, explicit `DWMAC_SUN55I`, USB Ethernet (RTL8152 / AX88179), USB HID, `DRM_VKMS` |
| `linux-openwrt.fragment` | openwrt | IPv6, explicit `DWMAC_SUN55I` + `REALTEK_PHY`, USB Ethernet, bridge/VLAN, nftables (firewall4) |

With OP-TEE off, the recipe strips TZDRAM/SHM and `firmware/optee` from the board DTB.

## Buildroot (`br2`)

Tree: [`opentina-org/buildroot`](https://github.com/opentina-org/buildroot). Board `br2_opentina.defconfig`: **no in-tree kernel**, AArch64 glibc rootfs only (Bootlin toolchain, eudev, ~1 GiB ext4).

| Area | Contents |
| --- | --- |
| Base | BusyBox, eudev dynamic nodes |
| OP-TEE userspace (default on) | `optee-client` / `optee-test` / `optee-examples` **4.6.0**: `tee-supplicant`, `libteec`, `xtest`, `optee_example_*`. TAs come from the OpenTina `optee` component, not `BR2_TARGET_OPTEE_OS` |
| Installed into the image | staged `*.ko`, PowerVR firmware, OP-TEE `*.ta` (`br2-post-build.sh`) |
| Login | `tee` user (`/data/tee`) when OP-TEE is on |

`--no-optee` disables those packages and purges leftover `tee-supplicant` / `xtest` from `TARGET_DIR`.

## Ubuntu

Tree: [`opentina-org/ubuntu`](https://github.com/opentina-org/ubuntu). Default **24.04 Noble** / arm64, **systemd**. Kernel is still the OpenTina `linux` component.

**lite** packages (buildx `Dockerfile.rootfs`):

| Area | Packages |
| --- | --- |
| System | `systemd-sysv`, `systemd-timesyncd`, `rsyslog`, `sudo`, `locales` |
| Remote | `openssh-server` (enabled) |
| Network | `ifupdown`, `net-tools`, `inetutils-ping`, `ethtool`, `tcpdump`, `iperf3`, `curl` |
| Board bring-up | `i2c-tools`, `gpiod` / `libgpiod-dev`, `usbutils`, `pciutils`, `evtest`, `strace`, `htop`, `vim` |
| Disk / boot | `u-boot-tools`, `gdisk`, `parted`, `fdisk` |

The legacy `mk-base-ubuntu.sh` path also installs **NetworkManager**, **netplan.io**, **alsa-utils**, **bluez**, **vsftpd**, and **sox**. Default login: `root` / `root`, extra user `cat` / `temppwd`. Kernel modules and PowerVR firmware are overlaid after the rootfs build. Add packages with `EXTRA_DEBS` or OEM `packages/*.deb`.

## Debian

Tree: [`opentina-org/debian`](https://github.com/opentina-org/debian). Default **trixie** slim / arm64, slimmer than Ubuntu lite:

| Area | Packages |
| --- | --- |
| System | `systemd-sysv`, `systemd-timesyncd`, `dbus`, `kmod`, `sudo` |
| Remote | `openssh-server` |
| Network | `ifupdown`, `isc-dhcp-client`, `iproute2`, `iputils-ping` |
| Tools | `vim-tiny`, `curl`, `wget`, `pciutils`, `usbutils` |

No NetworkManager or desktop. Same kernel-module / PowerVR overlay; extend with `EXTRA_DEBS` / OEM.

## Yocto (meta-opentina)

Tree: [`opentina-org/meta-opentina`](https://github.com/opentina-org/meta-opentina). Poky **scarthgap**, machine `a733-aiot`.

| Profile | Image | Key apps |
| --- | --- | --- |
| `minimal` | `opentina-image-minimal` | OpenSSH (root login), SFTP, `iproute2`, `ethtool`, `wpa-supplicant`, `iw`, `bash`, `nano`, e2fsprogs |
| `qt` | `opentina-image-qt` | The above plus **Qt5** (qtbase / declarative / wayland / multimedia), **Weston** (if `wayland`), `mesa`, `libinput`, `tslib`, `evtest` |

Login: `root` / `root`, `opentina` / `opentina`.

## OpenWrt

Upstream [`openwrt/openwrt`](https://github.com/openwrt/openwrt) `openwrt-25.12`, with OpenTina patches for `sunxi/armv8` and A733 placeholders. Only `*-rootfs.tar.gz` is used.

| Area | Contents |
| --- | --- |
| Userspace | Standard OpenWrt: procd, ubus, netifd, firewall4 (nftables), opkg |
| Kernel | OpenWrt kmods are **not used** (ABI mismatch); OpenTina `*.ko` are installed instead |
| Network bring-up | On-board GMAC is in the defconfig and the OpenWrt fragment (`DWMAC_SUN55I` + `REALTEK_PHY`); USB NICs are a fallback when there is no PHY / no cable |

## Firmware trees (short)

| Repository | Capabilities |
| --- | --- |
| [trusted-firmware-a](https://github.com/opentina-org/trusted-firmware-a) | Platform `sun60i_a733`: PSCI, CPU hotplug; `SPD=opteed` or `none` |
| [optee_os](https://github.com/opentina-org/optee_os) | `PLATFORM=sunxi-sun60i_a733`; BL32 `tee.bin` at DRAM `0x40000000`; TA SDK for xtest / examples |
| [u-boot](https://github.com/opentina-org/u-boot) | `MACH_SUN60I_A733`, SPL FIT (BL31 ± BL32), extra MMC slot, `DWC_ETH_QOS_SUNXI`, AXP, USB EHCI/OHCI, MUSB gadget / USB ether; distroboot + extlinux |
| [awbin](https://github.com/opentina-org/awbin) | `boot0_sdcard.fex`, U-Boot pack header, `bootpackage.py` |

Build flags, partitions, and CLI: [Architecture and boot](./architecture.md), [Getting started](./getting-started.md). Paths: [Projects](/docs/projects/list).

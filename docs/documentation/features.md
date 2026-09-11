---
sidebar_position: 5
---

# 各仓库主要特性

以下内容以当前 OpenTina 配方为准（`a733_minimal_defconfig`、板级 fragment、各 rootfs 脚本），不是芯片手册上的全部 IP。内核、设备树、bootloader 始终来自本项目组件；rootfs 仓库只提供用户空间。

## Linux

树：[`opentina-org/linux`](https://github.com/opentina-org/linux) **`tina-dev`**，**6.18.14**。板级 defconfig 为 `a733_minimal_defconfig`。构建时还会按 rootfs / OP-TEE 合并 fragment。

CPU 为 **6× Cortex-A55 + 2× Cortex-A76**（PSCI 启动），`sun60i-a733.dtsi`。

当前树已合入 GMAC、UFS、外设合集、PowerVR、remoteproc、OP-TEE DTS、MMC CD 修复、DEMO USB 2.0 A 口（EHCI/OHCI1）。

### SoC 驱动（defconfig 已开）

| 子系统 | Kconfig / 驱动 | 说明 |
| --- | --- | --- |
| 时钟 / 引脚 | `SUN60I_A733_CPUPLL_CCU`、`PINCTRL_SUN60I_A733`、`PINCTRL_SUN55I_A523_R` | A733 CCU、主/R 域 pinctrl |
| CPUFreq / 热 | `ARM_ALLWINNER_SUN60I_CPUFREQ_NVMEM`、`ARM_ALLWINNER_SUNXI_DSUFREQ`、`SUN8I_THERMAL` | SID 校准 OPP、DSU、THS |
| 存储 | `MMC_SUNXI`、`SCSI_UFS_SUNXI`、`SPI_SUN6I`、`SPI_SUNXI_SPIF`、`MTD_SPI_NOR` | SD、UFS；SPI 控制器已编译，当前板级 DTS 未连接 NOR 芯片 |
| USB | `USB_EHCI_HCD_PLATFORM`、`USB_OHCI_HCD_PLATFORM`、gadget `USB_CONFIGFS_ACM` | Host 现为 `generic-ehci` / `generic-ohci`；DEMO 启用 ehci/ohci **0+1**，Radxa 启用 **1**。`USB_SUN60I_HCD` 仍在 defconfig，但 DTS 已不再使用 `allwinner,sun60i-a733-ehci/ohci`（ehci0 与 ehci1 无法同时启用 IOMMU）。dtsi 另有 MUSB OTG，板级未启用 |
| Type-C | `TYPEC_TCPCI`、`TYPEC_RT1711H` | DEMO 上 HUSB311（`hynetek,husb311`）；DP altmode / role-switch 尚未接 |
| 以太网 | `STMMAC_ETH`、`DWMAC_SUN55I`（`default ARCH_SUNXI`）、`REALTEK_PHY` | GMAC210（`allwinner,sun60i-a733-gmac210`）；DEMO 启用 RTL8211F |
| GPU | `DRM_POWERVR=m` | Imagination Rogue；固件 `rogue_36.56.104.183_v1.fw` 安装至 `/lib/firmware/powervr/` |
| 音频 | `SND_SUN60I_A733_CODEC`、`SND_SUN4I_I2S`、`SND_SUN50I_DMIC` | 片内 codec、I2S、DMIC（无外置 AC101B/AC107） |
| IOMMU / NSI | `SUNXI_IOMMU`、`SUNXI_NSI` | 地址转换；USB host 当前未关联 `iommus` |
| 远程核 | `AW_REMOTEPROC`、`AW_RPMSG_*`、`SUNXI_MSGBOX`、`HWSPINLOCK_SUN6I` | AMP remoteproc + rpmsg；DEMO 手动 `echo start > /sys/class/remoteproc/remoteproc0/state` |
| 其它外设 | `RTC_DRV_SUN60I`、`PWM_SUNXI`、`SUN20I_GPADC`、`IR_SUNXI_{RX,TX}`、`SUNXI_WATCHDOG`、`NVMEM_SUNXI_SID`、`MFD_AXP20X_*` | RTC、PWM、GPADC、IR、看门狗、SID、AXP318W |
| 输入 | `KEYBOARD_SUNXI_LRADC`、`INPUT_AXP20X_PEK`；（发行版 fragment）`USB_HID` | LRADC 键、AXP PEK；defconfig 关闭 `HID_SUPPORT`，Ubuntu/Debian/Yocto 再启用 USB HID |

设备树拆分：`sun60i-a733.dtsi` + `cpu-opp` / `gpu` / `nsi`。板级 DTS：`sun60i-a733-radxa-a7a.dts`、`sun60i-a733-demo-aiot.dts`。SoC dtsi 含 `firmware/optee` 与 TZDRAM/SHM，供 `--no-optee` 时删除。

当前板级 `status = "okay"`（驱动已编译但节点未启用则不会 probe）：

| 板 | 已启用 |
| --- | --- |
| DEMO AIOT | UART0、mmc0、UFS、GMAC+RTL8211F、USB ehci/ohci 0+1、Type-C HUSB311、AXP318W、GPU、片内 codec / I2S0 / DMIC、remoteproc、RTC、PWM、GPADC、LRADC、IR、IOMMU、spi0 |
| Radxa A7A | UART0、mmc0、USB ehci/ohci 1、AXP318W、GPU |

### 按 rootfs 合并的 fragment

defconfig 已含 `CONFIG_NET` / `STMMAC_ETH` / `REALTEK_PHY` / `TMPFS`，Buildroot 亦会编译板载 GMAC。

| Fragment | 何时合并 | 额外打开 |
| --- | --- | --- |
| `linux-optee.fragment` | `OPENTINA_OPTEE=1` | `TEE`、`OPTEE`（SMC 到 BL32） |
| `linux-systemd.fragment` | ubuntu / debian / yocto | IPv6、显式 `DWMAC_SUN55I`、USB 网卡（RTL8152 / AX88179）、USB HID、`DRM_VKMS` |
| `linux-openwrt.fragment` | openwrt | IPv6、显式 `DWMAC_SUN55I` + `REALTEK_PHY`、USB 网卡、bridge/VLAN、nftables（firewall4） |

关闭 OP-TEE 时配方会从板级 DTB 删掉 TZDRAM/SHM 与 `firmware/optee`。

## Buildroot（`br2`）

树：[`opentina-org/buildroot`](https://github.com/opentina-org/buildroot)。板级 `br2_opentina.defconfig`：**不编译内核**，仅生成 AArch64 glibc rootfs（Bootlin 外部工具链，eudev，ext4 约 1 GiB）。

| 类别 | 内容 |
| --- | --- |
| 基础 | BusyBox、eudev 动态设备节点 |
| OP-TEE 用户态（默认启用） | `optee-client` / `optee-test` / `optee-examples` **4.6.0**：`tee-supplicant`、`libteec`、`xtest`、`optee_example_*`；TA 来自本项目 `optee` 组件，不是 `BR2_TARGET_OPTEE_OS` |
| 安装至镜像 | `.staging-linux-modules` 的 `*.ko`、PowerVR 固件、OP-TEE `*.ta`（`br2-post-build.sh`） |
| 登录 | OP-TEE 开启时增加 `tee` 用户（`/data/tee`） |

`--no-optee` 时配方关闭上述 OP-TEE 软件包，并清除 TARGET_DIR 中残留的 `tee-supplicant` / `xtest`。

## Ubuntu

树：[`opentina-org/ubuntu`](https://github.com/opentina-org/ubuntu)。默认 **24.04 Noble** / arm64，**systemd**。内核仍是本项目 `linux`。

当前 **lite**（buildx `Dockerfile.rootfs`）关键软件：

| 类别 | 软件包 |
| --- | --- |
| 系统 | `systemd-sysv`、`systemd-timesyncd`、`rsyslog`、`sudo`、`locales` |
| 远程 | `openssh-server`（默认启用） |
| 网络 | `ifupdown`、`net-tools`、`inetutils-ping`、`ethtool`、`tcpdump`、`iperf3`、`curl` |
| 板级调试 | `i2c-tools`、`gpiod` / `libgpiod-dev`、`usbutils`、`pciutils`、`evtest`、`strace`、`htop`、`vim` |
| 启动 / 磁盘 | `u-boot-tools`、`gdisk`、`parted`、`fdisk` |

非 buildx 的 `mk-base-ubuntu.sh` 还会安装 **NetworkManager**、**netplan.io**、**alsa-utils**、**bluez**、**vsftpd**、**sox** 等。默认登录：`root` / `root`，额外用户 `cat` / `temppwd`。构建后同样将内核模块与 PowerVR 固件安装至镜像。可通过 `EXTRA_DEBS` 或 OEM `packages/*.deb` 追加软件包。

## Debian

树：[`opentina-org/debian`](https://github.com/opentina-org/debian)。默认 **trixie** slim / arm64，比 Ubuntu lite 更瘦：

| 类别 | 软件包 |
| --- | --- |
| 系统 | `systemd-sysv`、`systemd-timesyncd`、`dbus`、`kmod`、`sudo` |
| 远程 | `openssh-server` |
| 网络 | `ifupdown`、`isc-dhcp-client`、`iproute2`、`iputils-ping` |
| 工具 | `vim-tiny`、`curl`、`wget`、`pciutils`、`usbutils` |

不含 NetworkManager / 桌面。同样将内核模块与 PowerVR 固件安装至镜像；可通过 `EXTRA_DEBS` / OEM 扩展。

## Yocto（meta-opentina）

树：[`opentina-org/meta-opentina`](https://github.com/opentina-org/meta-opentina)。Poky **scarthgap**，机器名 `a733-aiot`。

| Profile | 镜像 | 关键应用 |
| --- | --- | --- |
| `minimal` | `opentina-image-minimal` | OpenSSH（允许 root）、SFTP、`iproute2`、`ethtool`、`wpa-supplicant`、`iw`、`bash`、`nano`、e2fsprogs |
| `qt` | `opentina-image-qt` | 上述基础 + **Qt5**（qtbase / declarative / wayland / multimedia 等）、**Weston**（若 `wayland`）、`mesa`、`libinput`、`tslib`、`evtest` |

登录：`root` / `root`，`opentina` / `opentina`。

## OpenWrt

上游 [`openwrt/openwrt`](https://github.com/openwrt/openwrt) `openwrt-25.12`，OpenTina 补丁增加 `sunxi/armv8` 与 A733 设备占位。仅使用 `*-rootfs.tar.gz`。

| 类别 | 内容 |
| --- | --- |
| 用户空间 | 标准 OpenWrt：procd、ubus、netifd、firewall4（nftables）、opkg |
| 内核 | **不采用** OpenWrt 自带 kmod（ABI 与 `sources/linux` 不同），改为叠加本项目 `*.ko` |
| 网络验证 | 板载 GMAC 已在 defconfig 与 OpenWrt fragment 中启用（`DWMAC_SUN55I` + `REALTEK_PHY`）；另编译 USB 网卡，作为无 PHY / 无网线时的后备 |

## 固件仓（简表）

| 仓库 | 主要能力 |
| --- | --- |
| [trusted-firmware-a](https://github.com/opentina-org/trusted-firmware-a) | 平台 `sun60i_a733`：PSCI、CPU 热插拔；`SPD=opteed` 或 `none` |
| [optee_os](https://github.com/opentina-org/optee_os) | `PLATFORM=sunxi-sun60i_a733`；BL32 `tee.bin` @ DRAM `0x40000000`；导出 TA SDK 供 xtest / examples |
| [u-boot](https://github.com/opentina-org/u-boot) | `MACH_SUN60I_A733`、SPL FIT（BL31 ± BL32）、MMC 额外槽、`DWC_ETH_QOS_SUNXI`、AXP、USB EHCI/OHCI、MUSB gadget / USB ether；distroboot + extlinux |
| [awbin](https://github.com/opentina-org/awbin) | `boot0_sdcard.fex`、U-Boot 打包头、`bootpackage.py` |

构建开关、分区与命令行见 [架构与启动链](./architecture.md)、[快速开始](./getting-started.md)。仓库路径见 [项目列表](/docs/projects/list)。

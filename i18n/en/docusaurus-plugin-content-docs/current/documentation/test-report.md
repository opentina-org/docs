---
sidebar_position: 6
---

# Basic support detection report

A basic support checklist for **Allwinner DEMO AIOT A733 v3** (`BOARD_NAME=demo_aiot_a733_v3`). Each enabled device is judged on its own; do not fold several devices into one verdict. It follows the current [`linux`](https://github.com/opentina-org/linux) **`tina-dev`** branch (6.18.14) and `sun60i-a733-demo-aiot.dts`: only drivers that are merged **and** `status = "okay"` on the board.

Serial: `ttyS0,115200n8`. Artifact: `output/demo_aiot_a733_v3/sdcard.img`. See [Repository features](./features.md) for driver coverage.

Screenshots below are from a **Buildroot** run on the DEMO board (kernel `6.18.14-gf39fdfe2249c`). That kernel still bound USB host to `sun60i-ehci` / `sun60i-ohci`; current `tina-dev` uses `generic-ehci` / `generic-ohci`.

**Out of scope:** AIC8800 Wi-Fi/BT, NPU, Cedar VE, and VIN (not on `tina-dev` yet). Radxa A7A was not run against this list.

## 1. Build steps per system

One-time setup:

```bash
./build.sh init
./build.sh targets
```

OP-TEE is enabled by default. Prefix `--no-optee` before the subcommand to disable it, then rebuild **atf + uboot + linux + rootfs**.

Default order when no component list is given:

`optee` → `atf` → `uboot` → `linux` → `<rootfs>` → `bootfs` → `image`

| System | Command | Rootfs component | Extra kernel fragment |
| --- | --- | --- | --- |
| Buildroot | `./build.sh demo_aiot_a733_v3 build` | `br2` | OP-TEE only (`linux-optee.fragment`) |
| Debian | `./build.sh demo_aiot_a733_v3 debian build` | `debian` | OP-TEE + `linux-systemd.fragment` |
| Ubuntu | `./build.sh demo_aiot_a733_v3 ubuntu build` | `ubuntu` | Same as Debian |
| Yocto | `./build.sh demo_aiot_a733_v3 yocto build` | `yocto` | Same (build on the host; do not run bitbake as root) |
| OpenWrt | `./build.sh demo_aiot_a733_v3 openwrt build` | `openwrt` | OP-TEE + `linux-openwrt.fragment` |

`a733_minimal_defconfig` already enables `STMMAC_ETH` / `REALTEK_PHY`, so on-board GMAC can be checked for every rootfs.

Compile a single component:

```bash
./build.sh demo_aiot_a733_v3 build linux
./build.sh demo_aiot_a733_v3 debian build debian
./build.sh --no-optee demo_aiot_a733_v3 ubuntu build
```

Log in after flashing. Buildroot / Debian / Ubuntu / Yocto typically use `root` / `root`. Kernel log: `logread` on OpenWrt, `dmesg` on the other images.

Build results (one row per system):

| System | Result | Notes |
| --- | --- | --- |
| Buildroot | pass | reached login; `sdcard.img` |
| Debian | fail (at the time) | waited for `/dev/mmcblk0p4` (SD not enumerated); not retested after mmc-fix |
| Yocto | fail (at the time) | same class of failure as Debian |

## 2. Pass criteria

Built-in drivers (`=y`) **do not** appear in `lsmod`. Judge **each device separately**: the **platform / i2c device is bound**, **dmesg has no probe failure for that device**, and the matching **`/dev` or sysfs node is usable**.

```bash
cat /proc/device-tree/model
# expected: Allwinner A733 Demo AIOT
ls -l /sys/bus/platform/devices/*/driver 2>/dev/null | sed 's|.*/devices/||'
```

A `status=okay` node without a `driver` symlink is recorded as that device not running (module, firmware, clock, regulator, or compatible mismatch). Do not combine several devices into one result.

Platform bindings from the board run (index only; the sections below stay per-device):

![Buildroot login and platform driver bindings](/img/test-report/01-login-drivers.svg)

## 3. Per-device checks

### UART0

**Result: pass.** Serial output and `root` login succeeded.

```bash
cat /proc/device-tree/model
```

![UART0 login](/img/test-report/01-uart.svg)

### CCU

**Result: pass.** `2002000.ccu` bound to `sun60iw2-ccu`; no probe failure.

```bash
ls -l /sys/bus/platform/devices/2002000.ccu/driver
dmesg | grep -iE 'sun60iw2-ccu|sun60i-a733-ccu'
```

![CCU binding](/img/test-report/01-ccu.svg)

### pinctrl

**Result: pass.** `2000000.pinctrl` bound to `sun60i-a733-pinctrl`. Serial output plus a mounted rootfs is enough to treat pinmux as basically working.

```bash
ls -l /sys/bus/platform/devices/2000000.pinctrl/driver
ls /sys/kernel/debug/pinctrl
```

![pinctrl binding](/img/test-report/01-pinctrl.svg)

### CPU

**Result: pass.** 8 CPUs online (6×A55 + 2×A76).

```bash
nproc
ls /sys/devices/system/cpu/cpu[0-7]
```

### CPUFreq

**Result: pass.** `cpu0` has an OPP table; governor is `schedutil`.

```bash
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_available_frequencies
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor
dmesg | grep -i cpufreq
```

![CPUFreq OPP](/img/test-report/02-cpufreq.svg)

### DSUFreq

**Result: pass.** `8860000.dsufreq` loaded its OPP table.

```bash
dmesg | grep -i dsufreq
```

![DSUFreq](/img/test-report/02-dsufreq.svg)

### THS

**Result: pass.** `2522000.ths` is bound; `cpu-big` / `ddr` / `npu` / `cpu-little` / `gpu` temperatures are readable.

```bash
ls -l /sys/bus/platform/devices/2522000.ths/driver
cat /sys/class/thermal/thermal_zone*/type
cat /sys/class/thermal/thermal_zone*/temp
```

![THS thermal zones](/img/test-report/02-ths.svg)

### MMC (mmc0)

**Result: pass.** SC16G SDHC, root on `root=/dev/mmcblk0p4`. `mmc0` timeout or no SD enumeration is a failure **for this device**.

```bash
dmesg | grep -i mmc
cat /proc/partitions
ls /sys/bus/platform/drivers/sunxi-mmc/
```

![MMC root](/img/test-report/03-mmc.svg)

### UFS

**Result: pass.** FORESEE C2G071 → `/dev/sda`. The controller probes; a block device appears when media is present.

```bash
dmesg | grep -iE 'ufs|ufshcd'
ls /dev/sd*
ls /sys/bus/platform/drivers | grep -i ufs
```

![UFS FORESEE](/img/test-report/03-ufs.svg)

### USB0 (EHCI / OHCI)

**Result: pass.** `4101000.usb` (EHCI) and `4101400.usb` (OHCI) registered. A USB stick or HID device should enumerate.

```bash
dmesg | grep -iE 'ehci|ohci'
lsusb 2>/dev/null || ls /sys/bus/usb/devices
```

![USB0 host](/img/test-report/04-usb0.svg)

### Type-C (HUSB311)

**Result: pass.** `port0` exists: `data_role=host`, `power_role=source`. With no cable, the node plus a clean I2C log is enough.

```bash
dmesg | grep -iE 'tcpci|rt1711|husb311|typec'
ls /sys/class/typec
cat /sys/class/typec/port0/data_role
cat /sys/class/typec/port0/power_role
```

![Type-C port0](/img/test-report/04-typec.svg)

### GMAC (GMAC210 + RTL8211F)

**Result: partial.** `eth0` exists, down by default; no cable and no address in this run. With no cable, the interface plus a clean stmmac probe is enough for the controller; link and DHCP are a separate check.

```bash
dmesg | grep -iE 'dwmac|stmmac|gmac|eth0'
ip link
ip link set eth0 up
ip addr
```

![GMAC eth0](/img/test-report/05-gmac.svg)

### GPU (PowerVR)

**Result: pass.** Firmware loaded; `/dev/dri/card0` exists. Missing firmware is recorded as this device not running.

```bash
ls /lib/firmware/powervr/
modprobe powervr
lsmod | grep powervr
dmesg | grep -iE 'powervr|imagination|firmware'
ls /dev/dri
```

![PowerVR](/img/test-report/06-gpu.svg)

### On-die codec

**Result: pass.** `soc:codec@2530000` bound to `sun60i-a733-codec`. This run’s ALSA card list had no separate codec card; PCM went through I2S0 / DMIC.

```bash
ls -l /sys/bus/platform/devices/soc:codec@2530000/driver
dmesg | grep -iE 'asoc|codec'
cat /proc/asound/cards
```

![On-die codec binding](/img/test-report/01-codec.svg)

### I2S0

**Result: pass.** ALSA card `sunxi-i2s0` with PCM nodes. Playback is not required if `aplay` is missing.

```bash
cat /proc/asound/cards
ls /dev/snd
```

![I2S0](/img/test-report/07-i2s0.svg)

### DMIC

**Result: pass.** ALSA card `sunxi-dmic` with a capture PCM.

```bash
cat /proc/asound/cards
ls /dev/snd
```

![DMIC](/img/test-report/07-dmic.svg)

### IOMMU

**Result: pass.** `3900000.iommu` (`sunxi-iommu`) exists. USB hosts currently have no `iommus`.

```bash
ls /sys/class/iommu
dmesg | grep -i iommu
```

![IOMMU](/img/test-report/08-iommu.svg)

### NSI

**Result: pass.** An earlier run showed `NSI_PMU` probe; no dedicated screenshot this time. Missing `NSI_PMU` / `sunxi-nsi` binding is a failure **for this device**.

```bash
dmesg | grep -i nsi
ls /sys/bus/platform/devices/*/driver 2>/dev/null | grep -i nsi
```

### remoteproc

**Result: pass.** `remoteproc0` exists; `offline` is normal without AMP firmware. With firmware: `echo start > /sys/class/remoteproc/remoteproc0/state`.

```bash
cat /sys/class/remoteproc/remoteproc0/state
dmesg | grep -i remoteproc
```

![remoteproc](/img/test-report/08-remoteproc.svg)

### RTC

**Result: pass.** `rtc0` exists and the date is readable (`1970-01-01` without RTC set still counts as the node working).

```bash
cat /sys/class/rtc/rtc0/date
ls /sys/class/rtc
```

![RTC](/img/test-report/08-rtc.svg)

### PWM

**Result: pass.** `pwmchip0` exists, `npwm` = 10.

```bash
ls /sys/class/pwm
cat /sys/class/pwm/pwmchip0/npwm
```

![PWM](/img/test-report/08-pwm.svg)

### GPADC

**Result: pass.** IIO device name is `sun20i-gpadc`.

```bash
cat /sys/bus/iio/devices/iio:device0/name
ls /sys/bus/iio/devices
```

![GPADC](/img/test-report/08-gpadc.svg)

### LRADC

**Result: pass.** `2524000.lradc` bound to `sunxi-lradc`.

```bash
ls -l /sys/bus/platform/devices/2524000.lradc/driver
cat /proc/bus/input/devices 2>/dev/null | grep -i lradc || true
```

![LRADC binding](/img/test-report/01-lradc.svg)

### IR

**Result: pass.** `rc0` exists, protocol `nec`. A missing `rc-map-sunxi` keymap does not fail the controller.

```bash
ls /sys/class/rc
cat /sys/class/rc/rc0/protocols
```

![IR](/img/test-report/08-ir.svg)

### Watchdog

**Result: pass.** `/dev/watchdog` and `/dev/watchdog0` exist. Do not open them unattended without kicking them.

```bash
ls /dev/watchdog*
```

![Watchdog](/img/test-report/08-watchdog.svg)

### AXP318W

**Result: pass.** `axp20x-i2c` identified AXP318W and loaded. Expect regulators such as `vdd-sys`, `vdd-cpub`, `vdd-cpul`.

```bash
dmesg | grep -i axp
cat /sys/class/regulator/regulator*/name 2>/dev/null | head
```

![AXP318W](/img/test-report/08-axp.svg)

### AXP PEK

**Result: pass.** `axp318w-pek` bound to `axp20x-pek`.

```bash
ls -l /sys/bus/platform/devices/axp318w-pek/driver
```

![AXP PEK binding](/img/test-report/01-pek.svg)

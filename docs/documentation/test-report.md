---
sidebar_position: 6
---

# 基础支持检测报告

面向 **Allwinner DEMO AIOT A733 v3**（`BOARD_NAME=demo_aiot_a733_v3`）的基础支持检测：每个已启用设备单独判定，不合并填写。对照当前 [`linux`](https://github.com/opentina-org/linux) **`tina-dev`**（6.18.14）与 `sun60i-a733-demo-aiot.dts`，仅覆盖已合入且板级 `status = "okay"` 的节点。

串口：`ttyS0,115200n8`。产物：`output/demo_aiot_a733_v3/sdcard.img`。驱动能力说明见 [各仓库主要特性](./features.md)。

下文截图来自 DEMO 板 **Buildroot** 实测（内核 `6.18.14-gf39fdfe2249c`）。该内核 USB host 仍绑定 `sun60i-ehci` / `sun60i-ohci`；当前 `tina-dev` 已改为 `generic-ehci` / `generic-ohci`。

**不在本次范围：** AIC8800 Wi-Fi/BT、NPU、Cedar VE、VIN（尚未合入 `tina-dev`）。Radxa A7A 未按本清单实测。

## 1. 各系统构建步骤

公共前置（执行一次即可）：

```bash
./build.sh init
./build.sh targets
```

默认启用 OP-TEE。关闭时在子命令前增加 `--no-optee`，并重新编译 **atf + uboot + linux + rootfs**。

未指定组件时的默认顺序：

`optee` → `atf` → `uboot` → `linux` → `<rootfs>` → `bootfs` → `image`

| 系统 | 构建命令 | rootfs 组件 | 内核额外 fragment |
| --- | --- | --- | --- |
| Buildroot | `./build.sh demo_aiot_a733_v3 build` | `br2` | 仅 OP-TEE（`linux-optee.fragment`） |
| Debian | `./build.sh demo_aiot_a733_v3 debian build` | `debian` | OP-TEE + `linux-systemd.fragment` |
| Ubuntu | `./build.sh demo_aiot_a733_v3 ubuntu build` | `ubuntu` | 同上 |
| Yocto | `./build.sh demo_aiot_a733_v3 yocto build` | `yocto` | 同上（建议在宿主机编译，请勿以 root 用户运行 bitbake） |
| OpenWrt | `./build.sh demo_aiot_a733_v3 openwrt build` | `openwrt` | OP-TEE + `linux-openwrt.fragment` |

`a733_minimal_defconfig` 已包含 `STMMAC_ETH` / `REALTEK_PHY`，各 rootfs 均可检测板载 GMAC。

仅编译指定组件示例：

```bash
./build.sh demo_aiot_a733_v3 build linux
./build.sh demo_aiot_a733_v3 debian build debian
./build.sh --no-optee demo_aiot_a733_v3 ubuntu build
```

烧录后登录。Buildroot / Debian / Ubuntu / Yocto 常见账户为 `root` / `root`。查看内核日志：OpenWrt 使用 `logread`，其余发行版使用 `dmesg`。

构建结果（各系统单独记录）：

| 系统 | 结果 | 说明 |
| --- | --- | --- |
| Buildroot | 通过 | 进入登录；已生成 `sdcard.img` |
| Debian | 未通过（当时） | 等待 `/dev/mmcblk0p4`（SD 未枚举）；mmc-fix 之后尚未复测 |
| Yocto | 未通过（当时） | 与 Debian 同类失败 |

## 2. 判定原则

内建驱动（`=y`）**不会**出现在 `lsmod` 中。每个设备单独判定：**platform / i2c 设备已绑定驱动**、**dmesg 无该设备 probe 失败**、**对应 `/dev` 或 sysfs 节点可用**。

```bash
cat /proc/device-tree/model
# 期望：Allwinner A733 Demo AIOT
ls -l /sys/bus/platform/devices/*/driver 2>/dev/null | sed 's|.*/devices/||'
```

节点已为 `status=okay` 但缺少 `driver` 软链接，记为该设备未运行（模块、固件、时钟、供电或 compatible 不匹配）。不得把多个设备写进同一条结论。

实测 platform 绑定总览（仅作索引，下文仍按设备拆开）：

![Buildroot 登录与 platform 驱动绑定总览](/img/test-report/01-login-drivers.svg)

## 3. 分设备检测

### UART0

**结果：通过。** 串口已输出并完成 `root` 登录。

```bash
cat /proc/device-tree/model
```

![UART0 登录](/img/test-report/01-uart.svg)

### CCU

**结果：通过。** `2002000.ccu` 已绑定 `sun60iw2-ccu`，无 probe 失败。

```bash
ls -l /sys/bus/platform/devices/2002000.ccu/driver
dmesg | grep -iE 'sun60iw2-ccu|sun60i-a733-ccu'
```

![CCU 绑定](/img/test-report/01-ccu.svg)

### pinctrl

**结果：通过。** `2000000.pinctrl` 已绑定 `sun60i-a733-pinctrl`。串口可用、根分区可挂载时，亦可视为引脚复用基本正常。

```bash
ls -l /sys/bus/platform/devices/2000000.pinctrl/driver
ls /sys/kernel/debug/pinctrl
```

![pinctrl 绑定](/img/test-report/01-pinctrl.svg)

### CPU

**结果：通过。** 8 核在线（6×A55 + 2×A76）。

```bash
nproc
ls /sys/devices/system/cpu/cpu[0-7]
```

### CPUFreq

**结果：通过。** `cpu0` 具备 OPP 频率表，governor 为 `schedutil`。

```bash
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_available_frequencies
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor
dmesg | grep -i cpufreq
```

![CPUFreq OPP](/img/test-report/02-cpufreq.svg)

### DSUFreq

**结果：通过。** `8860000.dsufreq` 已加载 OPP。

```bash
dmesg | grep -i dsufreq
```

![DSUFreq](/img/test-report/02-dsufreq.svg)

### THS

**结果：通过。** `2522000.ths` 已绑定；可读取 `cpu-big` / `ddr` / `npu` / `cpu-little` / `gpu` 热区温度。

```bash
ls -l /sys/bus/platform/devices/2522000.ths/driver
cat /sys/class/thermal/thermal_zone*/type
cat /sys/class/thermal/thermal_zone*/temp
```

![THS 热区](/img/test-report/02-ths.svg)

### MMC（mmc0）

**结果：通过。** SC16G SDHC，根设备 `root=/dev/mmcblk0p4`。`mmc0` 超时或无法枚举 SD 卡视为该设备未通过。

```bash
dmesg | grep -i mmc
cat /proc/partitions
ls /sys/bus/platform/drivers/sunxi-mmc/
```

![MMC 根分区](/img/test-report/03-mmc.svg)

### UFS

**结果：通过。** FORESEE C2G071 → `/dev/sda`。控制器 probe 成功；有存储器件时出现对应块设备。

```bash
dmesg | grep -iE 'ufs|ufshcd'
ls /dev/sd*
ls /sys/bus/platform/drivers | grep -i ufs
```

![UFS FORESEE](/img/test-report/03-ufs.svg)

### USB0（EHCI / OHCI）

**结果：通过。** `4101000.usb`（EHCI）与 `4101400.usb`（OHCI）已注册。插入 U 盘或键鼠后应出现新 USB 设备。

```bash
dmesg | grep -iE 'ehci|ohci'
lsusb 2>/dev/null || ls /sys/bus/usb/devices
```

![USB0 Host](/img/test-report/04-usb0.svg)

### Type-C（HUSB311）

**结果：通过。** 存在 `port0`：`data_role=host`，`power_role=source`。无线缆时节点存在且无 I2C 报错即可。

```bash
dmesg | grep -iE 'tcpci|rt1711|husb311|typec'
ls /sys/class/typec
cat /sys/class/typec/port0/data_role
cat /sys/class/typec/port0/power_role
```

![Type-C port0](/img/test-report/04-typec.svg)

### GMAC（GMAC210 + RTL8211F）

**结果：部分通过。** `eth0` 已出现，默认 DOWN，本次未接网线、未获取地址。无网线时接口存在且无 stmmac probe 失败即可作为控制器通过；链路与地址需另测。

```bash
dmesg | grep -iE 'dwmac|stmmac|gmac|eth0'
ip link
ip link set eth0 up
ip addr
```

![GMAC eth0](/img/test-report/05-gmac.svg)

### GPU（PowerVR）

**结果：通过。** 固件已加载，存在 `/dev/dri/card0`。缺固件记为该设备未正常运行。

```bash
ls /lib/firmware/powervr/
modprobe powervr
lsmod | grep powervr
dmesg | grep -iE 'powervr|imagination|firmware'
ls /dev/dri
```

![PowerVR](/img/test-report/06-gpu.svg)

### 片内 codec

**结果：通过。** `soc:codec@2530000` 已绑定 `sun60i-a733-codec`。本次 ALSA 卡列表未单独出现 codec 卡，PCM 走 I2S0 / DMIC。

```bash
ls -l /sys/bus/platform/devices/soc:codec@2530000/driver
dmesg | grep -iE 'asoc|codec'
cat /proc/asound/cards
```

![片内 codec 绑定](/img/test-report/01-codec.svg)

### I2S0

**结果：通过。** ALSA 卡 `sunxi-i2s0`，存在 PCM 节点。无 `aplay` 时不要求实际放音。

```bash
cat /proc/asound/cards
ls /dev/snd
```

![I2S0](/img/test-report/07-i2s0.svg)

### DMIC

**结果：通过。** ALSA 卡 `sunxi-dmic`，存在 PCM 捕获节点。

```bash
cat /proc/asound/cards
ls /dev/snd
```

![DMIC](/img/test-report/07-dmic.svg)

### IOMMU

**结果：通过。** 存在 `3900000.iommu`（`sunxi-iommu`）。USB host 当前未关联 `iommus`。

```bash
ls /sys/class/iommu
dmesg | grep -i iommu
```

![IOMMU](/img/test-report/08-iommu.svg)

### NSI

**结果：通过。** 此前实测有 `NSI_PMU` probe；本次未单独截图。无 `NSI_PMU` / `sunxi-nsi` 绑定则记为该设备未通过。

```bash
dmesg | grep -i nsi
ls /sys/bus/platform/devices/*/driver 2>/dev/null | grep -i nsi
```

### remoteproc

**结果：通过。** 存在 `remoteproc0`；无 AMP 固件时 `offline` 为正常。有固件后：`echo start > /sys/class/remoteproc/remoteproc0/state`。

```bash
cat /sys/class/remoteproc/remoteproc0/state
dmesg | grep -i remoteproc
```

![remoteproc](/img/test-report/08-remoteproc.svg)

### RTC

**结果：通过。** 存在 `rtc0` 且可读取日期（未对时为 `1970-01-01` 仍算节点可用）。

```bash
cat /sys/class/rtc/rtc0/date
ls /sys/class/rtc
```

![RTC](/img/test-report/08-rtc.svg)

### PWM

**结果：通过。** 存在 `pwmchip0`，`npwm` = 10。

```bash
ls /sys/class/pwm
cat /sys/class/pwm/pwmchip0/npwm
```

![PWM](/img/test-report/08-pwm.svg)

### GPADC

**结果：通过。** IIO 设备名为 `sun20i-gpadc`。

```bash
cat /sys/bus/iio/devices/iio:device0/name
ls /sys/bus/iio/devices
```

![GPADC](/img/test-report/08-gpadc.svg)

### LRADC

**结果：通过。** `2524000.lradc` 已绑定 `sunxi-lradc`。

```bash
ls -l /sys/bus/platform/devices/2524000.lradc/driver
cat /proc/bus/input/devices 2>/dev/null | grep -i lradc || true
```

![LRADC 绑定](/img/test-report/01-lradc.svg)

### 红外（IR）

**结果：通过。** 存在 `rc0`，协议 `nec`。缺少 keymap `rc-map-sunxi` 不影响控制器判定。

```bash
ls /sys/class/rc
cat /sys/class/rc/rc0/protocols
```

![红外 IR](/img/test-report/08-ir.svg)

### 看门狗

**结果：通过。** 存在 `/dev/watchdog`、`/dev/watchdog0`。请勿在无人值守时打开后停止喂狗。

```bash
ls /dev/watchdog*
```

![看门狗](/img/test-report/08-watchdog.svg)

### AXP318W

**结果：通过。** `axp20x-i2c` 识别为 AXP318W 并完成加载。期望存在 `vdd-sys`、`vdd-cpub`、`vdd-cpul` 等 regulator。

```bash
dmesg | grep -i axp
cat /sys/class/regulator/regulator*/name 2>/dev/null | head
```

![AXP318W](/img/test-report/08-axp.svg)

### AXP PEK

**结果：通过。** `axp318w-pek` 已绑定 `axp20x-pek`。

```bash
ls -l /sys/bus/platform/devices/axp318w-pek/driver
```

![AXP PEK 绑定](/img/test-report/01-pek.svg)

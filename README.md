# Opentina 文档站

本仓库是OpenTina 文档站点的源码。网站通过使用 [Docusaurus](https://docusaurus.io/) 来构建。

## 环境准备（Linux / macOS）

1. **Node.js**：需要 **20 或更高**（见仓库根目录 `package.json` 里的 `engines`）。
   - 若尚未安装：到 [Node.js 官网](https://nodejs.org/) 下载安装包，或使用 [nvm](https://github.com/nvm-sh/nvm)：`nvm install 20 && nvm use 20`。
2. **npm**：随 Node 一起安装；终端执行 `node -v`、`npm -v` 能输出版本即可。

## 安装依赖

在**本仓库根目录**（与 `package.json` 同级）执行：

```bash
npm install
```

## 本地启动

```bash
npm run start
```

浏览器会打开开发地址（一般为 `http://localhost:3000`）。修改文档或代码后多数情况会自动热更新。

等价写法（同样会先使用本项目 `node_modules` 里已安装的 Docusaurus）：

```bash
npx docusaurus start
```

## 关于旧模板里的 `yarn`

官方模板里常见 `yarn` / `yarn start`，指的是用 **Yarn** 包管理器安装依赖并跑脚本。本仓库使用 **npm**（`package-lock.json`），对应关系是：

| 旧（Yarn）   | 本仓库（npm）        |
|-------------|---------------------|
| `yarn`      | `npm install`       |
| `yarn start`| `npm run start` 或 `npx docusaurus start` |

若你更习惯 Yarn / pnpm，也可以自行使用，但 README 以 npm 为准。

## 构建静态文件

```bash
npm run build
```

产物在 `build/` 目录；本地预览构建结果可用 `npm run serve`。

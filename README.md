# 酒搭 · Deepdrink

基于 Flask + SQLite + 原生 Web 前端的同城社交与风味酒饮平台，提供移动端适配网页端、PWA、Android WebView 客户端、iOS 工程与电脑管理后台（`/admin`）。

---

## 核心功能

### 1. 同城社交与组局系统
- **公开组局 & 私密组局**：
  - 公开组局展示在同城列表；私密组局隐藏列表，创建时自动生成唯一 **6 位数字码**。
  - 支持通过「组局页 / 扫一扫」输入 6 位数字码进入私密局。
- **灵活审核机制（都可加入 / 需我审核）**：
  - 发起人创建组局时可选择「都可加入」或「需我审核」。
  - 需审核的组局在申请时校验申请人搭友名片，发起人在详情页可直接查看申请人完整名片（信誉分、酒品分、好评数、相处提示与附言）并决定「通过 / 婉拒」；被婉拒后可修改附言重新申请。
- **发起人管理与局内互动**：
  - 支持展示已加入成员列表、发起人移出成员、编辑组局信息、重置私密局 6 位码、取消组局。
  - 内置 **局内留言板**（仅发起人与已通过成员可见/发言），方便沟通集合时间与地点。
- **B 站式组局分享**：
  - 所有组局均支持分享（移动端优先调起系统原生 `Web Share API` 分享到微信/QQ 等，不支持时降级为二维码 + 链接 + 文案弹窗）；私密组局分享时**默认不附带 6 位数字码**。

### 2. 扫一扫与好友系统
- 首页右上角提供「扫一扫」直达入口，进入后自动启动持续重复扫描（不镜像反转画面），并兼容粘贴链接、相册选图及 6 位局码输入。
- 支持面对面好友二维码（`?friend=<profile_id>`）与组局二维码（`/#event/<id>`）识别，发送好友申请与同意/拒绝。

### 3. 实时同步与多端通知提醒
- 已登录用户每 `1.2s`（及切回前台/聚焦时）自动同步状态，出现新好友申请、入局审核申请、新酒局或审核结果时：
  - **应用内**：顶部滑入式悬浮通知横幅 + 轻震动反馈 + 右上角红点提示（支持「全部标为已读」）。
  - **手机 / 浏览器通知栏**：支持 Web `Notification` API 后台推送与 Android 原生 `JiudaNotify` 通知渠道桥接。

### 4. 酒文化、风味图谱与 AI 推荐
- **风味知识图谱（`/#graph`）**：内圈为饮品照片，外圈为工艺、风味、产地和搭餐；风味亲缘按三项人工目录刻度的欧氏距离计算（阈值 `0.50`）。
- **AI 酒饮推荐**：支持单智能体（按偏好排序）与多智能体（风味、搭餐、预算、地域独立评估并决选），以及无酒精特调工坊。
- **安全守护与研究链路**：提供宿醉保护（Webhook 队列）、历史摄入 XGBoost 拟合（需 >=12 条记录）以及可选 rPPG + GBDT 实时/视频微醺研究。

---

## 本地启动与测试

### 启动服务
```bash
cd /home/ylf/jiuda
python3 app.py
```
- 默认地址：`https://127.0.0.1:8765`（若 `data/cert.pem` 与 `data/key.pem` 存在则自动启用 HTTPS；可用 `JIUDA_HTTP=1` 强制 HTTP）。
- 常用环境变量：
  - `JIUDA_HOST`：监听地址（默认 `127.0.0.1`）
  - `JIUDA_PORT`：监听端口（默认 `8765`）
  - `JIUDA_PUBLIC_URL`：线上/反代 HTTPS 域名（用于生成分享链接与二维码）
  - `JIUDA_ADMIN_TOKEN`：覆盖 `data/admin.key` 中的后台管理密钥
  - `JIUDA_FACEPHYS_AUTHORIZED=1` / `JIUDA_LOCAL_RESEARCH=1`：启用 rPPG + GBDT 研究链路

> **安全提示**：运行数据、SQLite 数据库与密钥保存在 `data/` 目录（已在 `.gitignore` 中忽略），请勿公开提交。

### AI 推荐网关

将 API 密钥保存到本地 `data/openai-next.key`，并将文件权限设为 `600`。服务会请求 `https://api.openai-next.com/v1/chat/completions`，模型为 `spark-x2.6`。密钥文件由部署环境单独提供。未配置该文件时，服务使用原有的 `DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL` 和 `DEEPSEEK_API_KEY`（或 `data/deepseek.key`）配置。

### 回滚备份

`backup/jiuda-20261219` 标记本次发布前的本地代码快照。可用 `git switch -c restore/jiuda-20261219 backup/jiuda-20261219` 在独立分支检出该版本。SQLite 数据库、证书和密钥由部署环境单独备份与恢复。

### 运行测试
```bash
cd /home/ylf/jiuda
python3 -m unittest tests.test_jiuda -v
```

---

## 客户端说明

### Android 客户端（`android/`）
- 使用 Gradle + Android SDK 36 构建（`minSdk 26` / `targetSdk 34`）：
  ```bash
  cd android && gradle assembleDebug lintDebug
  ```
- 已在 [MainActivity.java](android/src/cn/ylf/jiuda/MainActivity.java) 与 [AndroidManifest.xml](android/AndroidManifest.xml) 中接入 `POST_NOTIFICATIONS` 权限、通知渠道 `jiuda_social_alerts` 与 `JiudaNotify` JS 桥接；前端或原生改动后需重新打包 APK 才能在客户端生效。
- 可查看[图标与 Android 界面](design/jiuda-v1.6.png)、[电脑首页](design/desktop.png)和[素材说明](design/素材说明.md)。

### iPhone 和 iPad（`ios/`）
- 使用 Safari 打开证书有效的 HTTPS 服务地址即可使用实时检测；从 Safari 分享菜单选择「添加到主屏幕」可作为 PWA 使用，网页也保留了 Web Clip 描述文件下载。
- 原生 iOS 工程定义在 `ios/project.yml`，在装有 Xcode 和 XcodeGen 的 Mac 上执行 `cd ios && xcodegen generate` 后打开 `Jiuda.xcodeproj`。

---

## 进阶与模型说明

- 摄像头 GBDT 读取相邻 `facephys-local/android-demo/assets/model.json`。视频在处理结束后自动删除，模型结果不会写入平台、用户评分或管理端。
- 自动联系需设置 `JIUDA_CONTACT_WEBHOOK`（及可选 `JIUDA_WEBHOOK_TOKEN`），服务接收 `phone`、`contact_name`、`message` 并通过 `Idempotency-Key` 去重。
- 会员（¥28）、充值与领券当前为演示登记流程，未接入真实支付。

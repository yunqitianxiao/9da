# 酒搭 · Deepdrink

手机端和电脑管理端共用 Flask + SQLite。首页 /，后台 /admin。

## Android 2.0

安装包为 [jiuda-v2.0.apk](jiuda-v2.0.apk)，沿用旧版调试签名。客户端从服务器加载首页和脚本，客户端固定连接云服务器，连接失败时可以重试。更新线上网页需要单独部署。前端已升级为现代感视觉：平滑滚动、卡片悬浮、按钮微交互、玻璃质感与进场动画，酒款图鉴收录 103 款（蒸馏 / 发酵 / 无酒精）。

本次构建使用 Gradle 9.6、Android SDK 36（platform 36 + build-tools 36.0.0）和 JDK 17+。在 `android/` 目录运行 `gradle assembleDebug lintDebug`。构建会从 `templates/index.html` 和 `static/` 同步客户端资源，输出 `android/build/outputs/apk/debug/jiuda-android-debug.apk`。前端改动需要重新打包才能在已安装的客户端生效。浏览器下载取根目录下的版本包。

桌面图标使用分层矢量图，支持系统主题单色图标。可查看[图标与 Android 界面](design/jiuda-v1.6.png)、[电脑首页](design/desktop.png)和[素材说明](design/素材说明.md)。

## 启动

    cd /home/ylf/jiuda
    /usr/bin/python3 app.py

默认访问 http://127.0.0.1:8765/。后台管理密钥写入 data/admin.key，可通过 JIUDA_ADMIN_TOKEN 覆盖。数据保存在 data 目录，请勿将该目录公开。

局域网演示时设置 JIUDA_HOST 为主机 WLAN 地址。线上部署请通过 HTTPS 反向代理，设置 JIUDA_PUBLIC_URL 为实际域名。浏览器实时拍摄需要安全上下文，局域网 HTTP 可通过系统相机拍好后选取视频。商圈、店铺和音乐节的预置内容用于演示。

## 进阶入口

- 酒文化 → 风味知识图谱，也可直接访问 `/#graph`。内圈是饮品照片，外圈是工艺、风味、产地和搭餐。风味亲缘按三项人工目录刻度的欧氏距离计算，阈值为 0.50。
- 酒文化 → AI 酒饮推荐，可切换单智能体和多智能体。首页 → 安全守护提供宿醉保护、镜头研究和历史摄入拟合。

## 模型与集成

- 摄像头 GBDT 读取相邻 facephys-local/android-demo/assets/model.json。网页仅在完整脉搏链路启用且检测到稳定脉搏时显示分类。收到 FacePhys 的书面部署授权后，设置 JIUDA_FACEPHYS_AUTHORIZED=1 启用完整 rPPG + GBDT 链路。JIUDA_FACEPHYS_ROOT 可以指定已有模型工程位置。
- 实时摄像头叠加层使用 `segmentation.py` 生成前景掩膜：默认使用 OpenCV GrabCut，不需要新增模型即可工作。若要启用 Ultralytics 实例分割模型，安装 `ultralytics` 后设置 `JIUDA_SEGMENT_MODEL` 指向本地的 `*-seg.pt` 模型；接口会优先选取与当前人脸框重叠的 person 实例掩膜，失败时自动回退到 GrabCut。掩膜以归一化轮廓点返回前端，前端按镜像摄像头和 `object-fit: cover` 重新投影。
- 视频在处理结束后自动删除，模型结果不会写入平台、用户评分或管理端。既有摄像头版留出集平衡准确率为 55%（13 条视频）。网页上传路径的表现需要独立验证。
- 推荐使用本地目录和可解释评分。单智能体按偏好排序，多智能体分别从风味、搭餐、预算和地域出发，先独立排序，再在两项入围饮品中决选。调饮助手按所选材料组合配方。
- 历史摄入 XGBoost 至少需要 12 条含时长、同餐情况和摄入量的历史打卡。手动酒量可单独保存。
- 自动联系需要设置 JIUDA_CONTACT_WEBHOOK，按需设置 JIUDA_WEBHOOK_TOKEN，然后运行 app.py。服务收到 JSON 字段 phone、contact_name 和 message，并用 Idempotency-Key 去重。HTTP 2xx 表示联系服务已受理。服务需自行执行短信发送或外呼。
- 月度会员 ¥28、充值和领券为演示登记，没有支付。匹配和记录使用浏览器身份。正式上线需要配置账户、支付和实际的联系服务。

在本机做受控离线研究时，可用 JIUDA_LOCAL_RESEARCH=1 启动默认环回地址，检查完整 FacePhys + GBDT。该选项仅在本机请求有效。

## iPhone 和 iPad

使用 Safari 打开证书有效的 HTTPS 服务地址，可以直接使用实时检测。需要桌面图标时，从 Safari 分享菜单选择「添加到主屏幕」。网页也保留了 Web Clip 描述文件下载。

原生 iOS 工程定义在 `ios/project.yml`。在装有 Xcode 和 XcodeGen 的 Mac 上执行 `cd ios && xcodegen generate`，然后打开 `Jiuda.xcodeproj`。在 Signing & Capabilities 选择签名团队，连接 iPhone 调试，或通过 Product → Archive 归档，再从 Organizer 按你的分发方式导出。iOS 客户端固定连接云服务器并使用系统的 HTTPS 证书校验。

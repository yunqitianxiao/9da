# 酒搭 · Deepdrink

手机端和电脑管理端共用 Flask + SQLite。首页 /，后台 /admin。

## 启动

    cd /home/ylf/jiuda
    /usr/bin/python3 app.py

默认访问 http://127.0.0.1:8765/。后台管理密钥写入 data/admin.key，可通过 JIUDA_ADMIN_TOKEN 覆盖。数据保存在 data 目录，请勿将该目录公开。

局域网演示时设置 JIUDA_HOST 为主机 WLAN 地址。线上部署请通过 HTTPS 反向代理，设置 JIUDA_PUBLIC_URL 为实际域名。浏览器实时拍摄需要安全上下文，局域网 HTTP 可通过系统相机拍好后选取视频。商圈、店铺和音乐节的预置内容用于演示。

## 进阶入口

- 酒文化 → 风味知识图谱，也可直接访问 `/#graph`。内圈是饮品照片，外圈是工艺、风味、产地和搭餐。风味亲缘按三项人工目录刻度的欧氏距离计算，阈值为 0.50。
- 酒文化 → 酒饮推荐，可切换单智能体和多智能体。首页 → 安全工具提供宿醉保护、镜头研究和历史摄入拟合。

## 模型与集成

- 摄像头 GBDT 读取相邻 facephys-local/android-demo/assets/model.json。网页仅在完整脉搏链路启用且检测到稳定脉搏时显示分类。收到 FacePhys 的书面部署授权后，设置 JIUDA_FACEPHYS_AUTHORIZED=1 启用完整 rPPG + GBDT 链路。JIUDA_FACEPHYS_ROOT 可以指定已有模型工程位置。
- 视频在处理结束后自动删除，模型结果不会写入平台、用户评分或管理端。既有摄像头版留出集平衡准确率为 55%（13 条视频）。网页上传路径的表现需要独立验证。
- 推荐使用本地目录和可解释评分。单智能体按偏好排序，多智能体分别从风味、搭餐、预算和地域出发，先独立排序，再在两项入围饮品中决选。调饮助手按所选材料组合配方。
- 历史摄入 XGBoost 至少需要 12 条含时长、同餐情况和摄入量的历史打卡。手动酒量可单独保存。
- 自动联系需要设置 JIUDA_CONTACT_WEBHOOK，按需设置 JIUDA_WEBHOOK_TOKEN，然后运行 app.py。服务收到 JSON 字段 phone、contact_name 和 message，并用 Idempotency-Key 去重。HTTP 2xx 表示联系服务已受理。服务需自行执行短信发送或外呼。
- 月度会员 ¥28、充值和领券为演示登记，没有支付。匹配和记录使用浏览器身份。正式上线需要配置账户、支付和实际的联系服务。

在本机做受控离线研究时，可用 JIUDA_LOCAL_RESEARCH=1 启动默认环回地址，检查完整 FacePhys + GBDT。该选项仅在本机请求有效。

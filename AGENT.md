# 酒搭项目维护指南

酒搭（Deepdrink）使用 Flask、SQLite 和原生 Web 前端，提供同城组局、好友、酒饮推荐和移动端访问。

## 代码入口

- `app.py` 提供 Web 页面、API、SQLite 数据操作和管理后台。页面模板位于 `templates/`，脚本、样式和 PWA 资源位于 `static/`。
- `catalog.py` 维护酒饮与场所目录，`recommendation.py` 处理推荐，`research.py` 提供可选的研究功能。
- `android/` 是 Android WebView 工程，`ios/` 是原生 iOS 工程。当前仓库保留的 Android 安装包包括 `jiuda-v2.0.apk`、`jiuda-v2.1.apk` 和 `jiuda-v2.2.apk`。

## 运行与验证

- 安装当前分支所需的 Python 依赖后，在仓库根目录运行 `python3 app.py`。默认监听 `127.0.0.1:8765`，可通过 `/api/health` 检查服务。
- 运行 `python3 -m unittest tests.test_jiuda -v` 验证后端。测试使用独立的临时数据目录。
- 修改 Android 客户端后，在 `android/` 运行 `gradle assembleDebug lintDebug`。iOS 项目可在装有 Xcode 和 XcodeGen 的 Mac 上进入 `ios/` 并运行 `xcodegen generate`。
- 部署、推荐网关和可选研究功能的配置见 `README.md`。
- 实时掩膜通过 `JIUDA_PERSON_SEGMENTER` 加载 YOLO11n-seg 的 COCO ONNX 权重，默认读取 FacePhys 目录中的 `yolo11n-seg.onnx`。导出时使用固定输入尺寸和 `nms=False`。头发和脸部类别由 `JIUDA_FACE_SEGMENTER` 指定的 Selfie Multiclass 模型识别。

## 修改注意事项

- 修改组局或好友流程时，检查 API 与前端状态是否一致，并覆盖权限、私密局码和状态同步。
- 修改 Android 通知时，同时检查 Web 端调用、`JiudaNotify` 桥接和 Android 通知权限。
- 本地调试可通过 `JIUDA_DATA` 指向独立的数据目录。数据库、用户数据、密钥和证书由运行环境单独管理，请勿提交到仓库。

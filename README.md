# demos

[打开 Tabletop 场景工作台](https://haoyuyao.github.io/demos/)

并排浏览十六个桌面操作场景的原视频、GLB 重建与 MuJoCo 仿真。点击仿真物体查看物理参数，暂停时编辑位姿，运行时可拖动物体。网页按场景加载资源，需要支持 WebGL 2 和 WebAssembly 的浏览器。

### 视频来源

| 场景 | 原始视频 |
| --- | --- |
| 01 软积木拼拆 | EgoDex · `real2sim_soft_legos.mp4` |
| 02 镜头拆装 | [HoloAssist · R007-7July-DSLR](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R007-7July-DSLR/Export_py/Video_compress.mp4)，1–33 秒 |
| 03 相机电池仓门 | [HoloAssist · R007-7July-DSLR](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R007-7July-DSLR/Export_py/Video_compress.mp4)，51–84 秒 |
| 04 胶囊咖啡机 | [HoloAssist · R012-7July-Nespresso](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R012-7July-Nespresso/Export_py/Video_compress.mp4)，16–46 秒 |
| 05 打印机检修盖 | [HoloAssist · R031-12July-SmallPrinter](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R031-12July-SmallPrinter/Export_py/Video_compress.mp4)，112–135 秒 |
| 06 运动相机支架 | [HoloAssist · R0027-12-GoPro](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R0027-12-GoPro/Export_py/Video_compress.mp4)，326–363 秒 |
| 07 杂志叠放 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-001/observation.images.camera_1/episode_001707.mp4) |
| 08 抽屉整理 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-000/observation.images.camera_1/episode_000313.mp4) |
| 09 毛巾折叠 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-001/observation.images.camera_1/episode_001153.mp4) |
| 10 苹果入托盘 | [alinarus/MultimodalData](https://huggingface.co/datasets/alinarus/MultimodalData/resolve/main/data/apple/ep_0001/camera/head_RGB.mp4) |
| 11 方块交接 | [alinarus/MultimodalData](https://huggingface.co/datasets/alinarus/MultimodalData/resolve/main/data/block/ep_0001/camera/head_RGB.mp4) |
| 12 圆件分装 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-000.mp4) |
| 13 纸箱拆封 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-006.mp4) |
| 14 调料入杯 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-020.mp4) |
| 15 扳机喷壶 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-010.mp4) |
| 16 面团与碗 | [humyn-labs/APAC-Egocentric-Residential-Voiceover](https://huggingface.co/datasets/humyn-labs/APAC-Egocentric-Residential-Voiceover/resolve/main/preview/04_dough_kneading_720p.mp4) |

HoloAssist 视频片段附带[数据许可](./licenses/HoloAssist-CDLA.txt)。

### 运行依赖

网页自带 Three.js 0.182.0、fflate 与 MuJoCo WASM 4.1.0。下载仓库后，也可以在仓库目录运行 `python3 -m http.server 8000`，通过浏览器访问本机 8000 端口。

# demos

[打开 Tabletop 场景工作台](https://haoyuyao.github.io/demos/)

并排浏览十一个桌面操作场景的原视频、GLB 重建与 MuJoCo 仿真。点击仿真物体查看物理参数，暂停时编辑位姿，运行时可拖动物体。网页按场景加载资源，需要支持 WebGL 2 和 WebAssembly 的浏览器。

### 视频来源

| 场景 | 原始视频 |
| --- | --- |
| 01 软积木拼拆 | EgoDex · `real2sim_soft_legos.mp4` |
| 02 杂志叠放 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-001/observation.images.camera_1/episode_001707.mp4) |
| 03 抽屉整理 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-000/observation.images.camera_1/episode_000313.mp4) |
| 04 毛巾折叠 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-001/observation.images.camera_1/episode_001153.mp4) |
| 05 苹果入托盘 | [alinarus/MultimodalData](https://huggingface.co/datasets/alinarus/MultimodalData/resolve/main/data/apple/ep_0001/camera/head_RGB.mp4) |
| 06 方块交接 | [alinarus/MultimodalData](https://huggingface.co/datasets/alinarus/MultimodalData/resolve/main/data/block/ep_0001/camera/head_RGB.mp4) |
| 07 圆件分装 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-000.mp4) |
| 08 纸箱拆封 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-006.mp4) |
| 09 调料入杯 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-020.mp4) |
| 10 扳机喷壶 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-010.mp4) |
| 11 面团与碗 | [humyn-labs/APAC-Egocentric-Residential-Voiceover](https://huggingface.co/datasets/humyn-labs/APAC-Egocentric-Residential-Voiceover/resolve/main/preview/04_dough_kneading_720p.mp4) |

### 运行依赖

网页自带 Three.js 0.182.0、fflate 与 MuJoCo WASM 4.1.0。下载仓库后，也可以在仓库目录运行 `python3 -m http.server 8000`，通过浏览器访问本机 8000 端口。

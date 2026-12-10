# demos

[打开 Tabletop 场景工作台](https://haoyuyao.github.io/demos/)

并排浏览26个桌面操作场景的原视频、GLB 重建与 MuJoCo 仿真。点击仿真物体查看物理参数，暂停时编辑位姿，运行时可拖动物体。网页按场景加载资源，需要支持 WebGL 2 和 WebAssembly 的浏览器。

### 视频来源

| 场景 | 原始视频 |
| --- | --- |
| 01 软积木拼拆 | EgoDex · `real2sim_soft_legos.mp4` |
| 02 镜头拆装 | [HoloAssist · R007-7July-DSLR](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R007-7July-DSLR/Export_py/Video_compress.mp4)，1–33 秒 |
| 03 相机电池仓门 | [HoloAssist · R007-7July-DSLR](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R007-7July-DSLR/Export_py/Video_compress.mp4)，51–84 秒 |
| 04 胶囊咖啡机 | [HoloAssist · R012-7July-Nespresso](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R012-7July-Nespresso/Export_py/Video_compress.mp4)，16–46 秒 |
| 05 打印机检修盖 | [HoloAssist · R031-12July-SmallPrinter](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R031-12July-SmallPrinter/Export_py/Video_compress.mp4)，112–135 秒 |
| 06 运动相机支架 | [HoloAssist · R0027-12-GoPro](https://huggingface.co/datasets/SitongGong/HoloAssist/resolve/1ad0d7be2e7d2a3c74c51d8043d7788b9d9a96e8/extracted_videos/R0027-12-GoPro/Export_py/Video_compress.mp4)，326–363 秒 |
| 07 缝纫机送布 | [sovrano-ai/industrial_manipulation_egocentric_sample](https://huggingface.co/datasets/sovrano-ai/industrial_manipulation_egocentric_sample/resolve/main/data/Demo_Cloth_Stitching.mp4) |
| 08 收纳盒与胶带 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_02__A002++seq__592b80dc7af63ce7ae6e__2023-04-17-14-59-25/egocentric/OakInk2_scene_02__A002++seq__592b80dc7af63ce7ae6e__2023-04-17-14-59-25_egocentric.mp4) |
| 09 夹取称重 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_01__A003++seq__74204866e2c7e3308258__2023-04-16-11-26-40/egocentric/OakInk2_scene_01__A003++seq__74204866e2c7e3308258__2023-04-16-11-26-40_egocentric.mp4) |
| 10 拔出电源插头 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_02__O003++seq__499f174f9f1eb9181733__2023-04-12-09-40-17/egocentric/OakInk2_scene_02__O003++seq__499f174f9f1eb9181733__2023-04-12-09-40-17_egocentric.mp4) |
| 11 试管取放 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_03__A007++seq__863d581916dab5aedf8d__2023-04-19-10-43-36/egocentric/OakInk2_scene_03__A007++seq__863d581916dab5aedf8d__2023-04-19-10-43-36_egocentric.mp4) |
| 12 剪刀裁纸板 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_02__A002++seq__e1fa69abb1738c8fea90__2023-04-17-14-54-52/egocentric/OakInk2_scene_02__A002++seq__e1fa69abb1738c8fea90__2023-04-17-14-54-52_egocentric.mp4) |
| 13 调节台灯 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_02__A005++seq__0464d8feaa9838cb010d__2023-04-20-09-31-17/egocentric/OakInk2_scene_02__A005++seq__0464d8feaa9838cb010d__2023-04-20-09-31-17_egocentric.mp4) |
| 14 牙刷挤牙膏 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_04__A001++seq__1b46da0a2670ac31842a__2023-04-27-19-50-59/egocentric/OakInk2_scene_04__A001++seq__1b46da0a2670ac31842a__2023-04-27-19-50-59_egocentric.mp4) |
| 15 海绵擦盘 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_01__A005++seq__0ef671b3e0bc8f36f8ea__2023-04-15-14-52-14/egocentric/OakInk2_scene_01__A005++seq__0ef671b3e0bc8f36f8ea__2023-04-15-14-52-14_egocentric.mp4) |
| 16 抽屉取物 | [MIT-Media-Lab/oakink2-vitra-streaming-v1](https://huggingface.co/datasets/MIT-Media-Lab/oakink2-vitra-streaming-v1/resolve/main/Video/OakInk2_root/scene_02__A005++seq__7e62ca93ce2c772e1229__2023-04-25-19-09-36/egocentric/OakInk2_scene_02__A005++seq__7e62ca93ce2c772e1229__2023-04-25-19-09-36_egocentric.mp4) |
| 17 杂志叠放 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-001/observation.images.camera_1/episode_001707.mp4) |
| 18 抽屉整理 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-000/observation.images.camera_1/episode_000313.mp4) |
| 19 毛巾折叠 | [LabyrinthAl/household_tasks_demo](https://huggingface.co/datasets/LabyrinthAl/household_tasks_demo/resolve/main/videos/chunk-001/observation.images.camera_1/episode_001153.mp4) |
| 20 苹果入托盘 | [alinarus/MultimodalData](https://huggingface.co/datasets/alinarus/MultimodalData/resolve/main/data/apple/ep_0001/camera/head_RGB.mp4) |
| 21 方块交接 | [alinarus/MultimodalData](https://huggingface.co/datasets/alinarus/MultimodalData/resolve/main/data/block/ep_0001/camera/head_RGB.mp4) |
| 22 圆件分装 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-000.mp4) |
| 23 纸箱拆封 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-006.mp4) |
| 24 调料入杯 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-020.mp4) |
| 25 扳机喷壶 | [OpenGraphLabs-Research/ego-tactile-manipulation](https://huggingface.co/datasets/OpenGraphLabs-Research/ego-tactile-manipulation/resolve/main/videos/observation.images.ego/chunk-000/file-010.mp4) |
| 26 面团与碗 | [humyn-labs/APAC-Egocentric-Residential-Voiceover](https://huggingface.co/datasets/humyn-labs/APAC-Egocentric-Residential-Voiceover/resolve/main/preview/04_dough_kneading_720p.mp4) |

HoloAssist 视频片段附带[数据许可](./licenses/HoloAssist-CDLA.txt)。

### 运行依赖

网页自带 Three.js 0.182.0、fflate 与 MuJoCo WASM 4.1.0。下载仓库后，也可以在仓库目录运行 `python3 -m http.server 8000`，通过浏览器访问本机 8000 端口。

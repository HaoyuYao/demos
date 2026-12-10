import loadMujoco from '@mujoco/mujoco';
import {unzipSync, strFromU8} from 'three/addons/libs/fflate.module.js';

let engine;
let nextScene = 0;

export function getEngine() {
  engine ??= loadMujoco().catch(error => { engine = undefined; throw error; });
  return engine;
}

// Group each scene's small meshes and textures into one same-origin request.
export async function loadModel(archiveUrl, signal, onProgress = () => {}) {
  onProgress('正在下载物理模型…');
  const [mj, response] = await Promise.all([getEngine(), fetch(archiveUrl, {signal})]);
  if (!response.ok) throw new Error('无法加载物理模型（HTTP ' + response.status + '）');
  const archive = new Uint8Array(await response.arrayBuffer());
  signal?.throwIfAborted();
  onProgress('正在初始化 MuJoCo…');
  const files = unzipSync(archive);
  const xml = strFromU8(files['scene.xml']);
  delete files['scene.xml'];
  return compileModel(mj, xml, new Map(Object.entries(files)));
}

// The supplied near cup and right cup use the same local mesh. One run of
// triangle indices in the near cup was lost in the source XML. Restore only
// this known damaged attribute from the intact instance before compilation.
function repairCupFaces(xml) {
  const meshTag = name => xml.match(new RegExp('<mesh\\s+[^>]*name="' + name + '"[^>]*>'))?.[0];
  const near = meshTag('Cup_near_hollow_wall');
  if (!near) return xml;
  const right = meshTag('Cup_right_hollow_wall');
  const attribute = (tag, name) => tag?.match(new RegExp('\\s' + name + '="([^"]*)"'))?.[1];
  const broken = attribute(near, 'face');
  const intact = attribute(right, 'face');
  if (broken?.trim().split(/\s+/).length !== 6683 || intact?.trim().split(/\s+/).length !== 6708
    || attribute(near, 'vertex') !== attribute(right, 'vertex')) return xml;
  return xml.replace(near, near.replace('face="' + broken + '"', 'face="' + intact + '"'));
}

export function compileModel(mj, xml, buffers) {
  xml = repairCupFaces(xml);
  const fs = mj.FS;
  const dir = '/scene_' + nextScene++;
  const dirs = new Set([dir]);
  const paths = [];
  fs.mkdir(dir);
  try {
    for (const [filename, contents] of [...buffers, ['scene.xml', xml]]) {
      let parent = dir;
      for (const part of filename.split('/').slice(0,-1)) {
        parent += '/' + part;
        if (!dirs.has(parent)) { fs.mkdir(parent); dirs.add(parent); }
      }
      const path = dir + '/' + filename;
      fs.writeFile(path, contents);
      paths.push(path);
    }
    let model;
    try {
      model = mj.MjModel.from_xml_path(dir + '/scene.xml');
      const data = new mj.MjData(model);
      try {
        mj.mj_forward(model,data);
        return {mj, model, data};
      } catch (error) { data.delete(); throw error; }
    } catch (error) { model?.delete(); throw error; }
  } finally {
    for (const path of paths) fs.unlink(path);
    for (const path of [...dirs].reverse()) fs.rmdir(path);
  }
}

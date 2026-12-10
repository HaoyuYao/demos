import * as THREE from 'three';

// MuJoCo stores faces with separate vertex, normal and UV indices.
function compiledMesh(m, id) {
  const count = m.mesh_facenum[id] * 3;
  const firstFace = m.mesh_faceadr[id] * 3;
  const vertexBase = m.mesh_vertadr[id], normalBase = m.mesh_normaladr[id];
  const uvBase = m.mesh_texcoordadr[id];
  const faces = m.mesh_face, vertices = m.mesh_vert;
  const faceNormals = m.mesh_facenormal, normals = m.mesh_normal;
  const faceUV = m.mesh_facetexcoord, uv = m.mesh_texcoord;
  const positions = new Float32Array(count * 3), shading = new Float32Array(count * 3);
  const textureCoords = new Float32Array(count * 2);
  let hasNormals = normalBase >= 0;
  for (let i = 0; i < count; i++) {
    const f = firstFace + i, v = (vertexBase + faces[f]) * 3, n = (normalBase + faceNormals[f]) * 3;
    for (let k = 0; k < 3; k++) {
      positions[3*i + k] = vertices[v+k];
      shading[3*i + k] = normals[n+k];
    }
    if (faceNormals[f] < 0) hasNormals = false;
    if (uvBase >= 0 && faceUV[f] >= 0) {
      const u = (uvBase + faceUV[f]) * 2;
      textureCoords[2*i] = uv[u];
      textureCoords[2*i+1] = uv[u+1];
    } else {
      textureCoords[2*i] = vertices[v];
      textureCoords[2*i+1] = vertices[v+1];
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(textureCoords, 2));
  if (hasNormals) g.setAttribute('normal', new THREE.BufferAttribute(shading, 3));
  else g.computeVertexNormals();
  return g;
}

function primitive(type, x, y, z, extent) {
  switch (type) {
    case 0: return new THREE.PlaneGeometry(2*(x || extent), 2*(y || extent));
    case 2: return new THREE.SphereGeometry(x, 20, 12);
    case 3: return new THREE.CapsuleGeometry(x, 2*y, 8, 18).rotateX(Math.PI / 2);
    case 4: return new THREE.SphereGeometry(1, 20, 12).scale(x, y, z);
    case 5: return new THREE.CylinderGeometry(x, x, 2*y, 32).rotateX(Math.PI / 2);
    case 6: return new THREE.BoxGeometry(2*x, 2*y, 2*z);
    default: throw Error('未知的 MuJoCo 几何类型 ' + type);
  }
}

function appearance(model) {
  const textures = new Map(), materials = new Map();
  const ids = model.mat_texid, rgba = model.mat_rgba, texData = model.tex_data;
  const stride = model.nmat ? ids.length / model.nmat : 0;
  function texture(id, repeatX, repeatY, color) {
    if (id < 0 || model.tex_type[id] !== 0) return null;
    const key = [id, repeatX, repeatY, color].join('/');
    if (textures.has(key)) return textures.get(key);
    const w = model.tex_width[id], h = model.tex_height[id], channels = model.tex_nchannel[id];
    const raw = new Uint8Array(w*h*4);
    let at = Number(model.tex_adr[id]);
    for (let i = 0; i < raw.length; i += 4, at += channels) {
      raw[i] = texData[at];
      raw[i+1] = channels < 3 ? texData[at] : texData[at+1];
      raw[i+2] = channels < 3 ? texData[at] : texData[at+2];
      raw[i+3] = channels === 2 || channels === 4 ? texData[at+channels-1] : 255;
    }
    const t = new THREE.DataTexture(raw, w, h, THREE.RGBAFormat);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 4;
    t.needsUpdate = true;
    textures.set(key, t);
    return t;
  }
  function get(id, override) {
    // MuJoCo's default geom/skin color delegates to the material.
    const useMaterial = id >= 0 && override[0] === 0.5 && override[1] === 0.5
      && override[2] === 0.5 && override[3] === 1;
    const value = useMaterial ? rgba.subarray(4*id, 4*id+4) : override;
    const key = [id, ...value].join('/');
    if (materials.has(key)) return materials.get(key);
    const color = new THREE.Color().setRGB(value[0], value[1], value[2], THREE.SRGBColorSpace);
    // A negative PBR coefficient selects MuJoCo's legacy shininess/reflectance.
    const roughness = id >= 0 && model.mat_roughness[id] < 0
      ? 1-model.mat_shininess[id] : id >= 0 ? model.mat_roughness[id] : .7;
    const metallic = id >= 0 && model.mat_metallic[id] < 0
      ? model.mat_reflectance[id] : id >= 0 ? model.mat_metallic[id] : 0;
    const mat = new THREE.MeshStandardMaterial({
      color, opacity: value[3], transparent: value[3] < 1, depthWrite: value[3] >= 1,
      side: THREE.DoubleSide, roughness: Math.max(.08, roughness), metalness: metallic,
    });
    if (id >= 0) {
      const repeat = model.mat_texrepeat, rx = repeat[2*id], ry = repeat[2*id+1];
      const rgb = ids[stride*id+1];
      mat.map = texture(rgb >= 0 ? rgb : ids[stride*id+8], rx, ry, true);
      mat.normalMap = texture(ids[stride*id+5], rx, ry, false);
      mat.roughnessMap = texture(ids[stride*id+3], rx, ry, false);
      mat.metalnessMap = texture(ids[stride*id+4], rx, ry, false);
      const emissive = model.mat_emission[id];
      if (emissive > 0) mat.emissive.copy(color).multiplyScalar(emissive);
    }
    materials.set(key, mat);
    return mat;
  }
  return {get, dispose() {
    for (const t of textures.values()) t.dispose();
    for (const mat of materials.values()) mat.dispose();
  }};
}

function skinInfluences(m, id, count) {
  const bestWeight = new Float32Array(count), owners = new Int32Array(count);
  const start = m.skin_boneadr[id], end = start + m.skin_bonenum[id];
  const body = m.skin_bonebodyid, first = m.skin_bonevertadr, influenceCount = m.skin_bonevertnum;
  const vertex = m.skin_bonevertid, weight = m.skin_bonevertweight;
  for (let b = start; b < end; b++) {
    for (let j = first[b], limit = j + influenceCount[b]; j < limit; j++) {
      const v = vertex[j];
      if (weight[j] > bestWeight[v]) {
        bestWeight[v] = weight[j];
        owners[v] = body[b];
      }
    }
  }
  return owners;
}

export function createPhysicsRenderer({scene, model: m, data, mj}) {
  const root = new THREE.Group();
  root.name = 'MuJoCo';
  root.rotation.x = -Math.PI / 2;
  // Allocating native skin buffers may grow WASM memory. Read model views afterward.
  const skinScene = m.nskin ? new mj.MjvScene(m, 1) : null;
  const look = appearance(m), geometries = new Map();
  const pickables = [], rigid = [], skins = [], flexEdges = [];
  let selected = [];
  function add(geometry, material, info) {
    const mesh = new THREE.Mesh(geometry, material);
    Object.assign(mesh.userData, info);
    root.add(mesh);
    pickables.push(mesh);
    return mesh;
  }
  for (let i = 0; i < m.ngeom; i++) {
    if (m.geom_group[i] > 2) continue;
    const material = look.get(m.geom_matid[i], m.geom_rgba.subarray(4*i,4*i+4));
    if (!material.opacity) continue;
    const type = m.geom_type[i], meshId = m.geom_dataid[i];
    const [x,y,z] = m.geom_size.subarray(3*i,3*i+3);
    const key = type === 7 ? 'm'+meshId : [type,x,y,z].join('/');
    if (!geometries.has(key)) {
      const geom = type === 7 ? compiledMesh(m,meshId) : primitive(type,x,y,z,10);
      geometries.set(key, geom);
    }
    const obj = add(geometries.get(key), material, {bodyId:m.geom_bodyid[i], geomId:i});
    rigid.push(obj);
  }
  for (let i = 0; i < m.nskin; i++) {
    if (m.skin_group[i] > 2) continue;
    const material = look.get(m.skin_matid[i], m.skin_rgba.subarray(4*i,4*i+4));
    if (!material.opacity) continue;
    const verts = m.skin_vertnum[i], start = m.skin_faceadr[i]*3;
    const geometry = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(new Float32Array(3*verts),3).setUsage(THREE.DynamicDrawUsage);
    const normal = new THREE.BufferAttribute(new Float32Array(3*verts),3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position',position);
    geometry.setAttribute('normal',normal);
    geometry.setIndex(new THREE.Uint32BufferAttribute(m.skin_face.subarray(start,start+m.skin_facenum[i]*3),1));
    const uv = m.skin_texcoordadr[i];
    if (uv >= 0) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(m.skin_texcoord.subarray(2*uv,2*(uv+verts)),2));
    geometries.set('skin'+i,geometry);
    const owners = skinInfluences(m,i,verts);
    const obj = add(geometry, material, {bodyId:owners[0],geomId:-1,owners,ownerSet:new Set(owners),skinId:i});
    skins.push({obj,offset:3*skinScene.skinvertadr[i],position,normal});
  }
  // Volumetric and sheet flexes in the dataset have weighted visual skins.
  // The visible 1D gas hose is drawn at its collision radius.
  for (let f = 0; f < m.nflex; f++) {
    if (m.flex_group[f] > 2 || m.flex_dim[f] !== 1) continue;
    const material = look.get(-1, m.flex_rgba.subarray(4*f,4*f+4));
    if (!material.opacity) continue;
    const geometry = new THREE.CylinderGeometry(m.flex_radius[f],m.flex_radius[f],1,10);
    geometries.set('flex'+f,geometry);
    const first = m.flex_edgeadr[f], vert = m.flex_vertadr[f], vertexBodies = m.flex_vertbodyid;
    for (let e = first; e < first+m.flex_edgenum[f]; e++) {
      const a = vert+m.flex_edge[2*e], b = vert+m.flex_edge[2*e+1];
      const obj = add(geometry,material,{bodyId:vertexBodies[a],geomId:-1,flexId:f});
      flexEdges.push({a,b,obj});
    }
  }
  scene.add(root);
  const rot = new THREE.Matrix4(), start = new THREE.Vector3(), delta = new THREE.Vector3();
  const up = new THREE.Vector3(0,1,0);
  function sync() {
    const pos = data.geom_xpos, mat = data.geom_xmat;
    for (const mesh of rigid) {
      const id = mesh.userData.geomId, j = id*9;
      mesh.position.fromArray(pos,3*id);
      rot.set(mat[j],mat[j+1],mat[j+2],0,mat[j+3],mat[j+4],mat[j+5],0,mat[j+6],mat[j+7],mat[j+8],0,0,0,0,1);
      mesh.quaternion.setFromRotationMatrix(rot);
    }
    if (skins.length) {
      mj.mjv_updateSkin(m,data,skinScene);
      const verts = skinScene.skinvert, normals = skinScene.skinnormal;
      for (const {obj,offset,position,normal} of skins) {
        const end = offset+position.array.length;
        position.array.set(verts.subarray(offset,end));
        normal.array.set(normals.subarray(offset,end));
        position.needsUpdate = normal.needsUpdate = true;
        obj.geometry.computeBoundingSphere();
      }
    }
    if (flexEdges.length) {
      const pos = data.flexvert_xpos;
      for (const {a,b,obj} of flexEdges) {
        start.fromArray(pos,3*a);
        delta.fromArray(pos,3*b).sub(start);
        obj.position.copy(start).addScaledVector(delta,.5);
        obj.scale.y = delta.length();
        obj.quaternion.setFromUnitVectors(up,delta.normalize());
      }
    }
    root.updateMatrixWorld(true);
  }
  function resolveHit(hit) {
    const {object,face,point} = hit, info = object.userData;
    if (!info.owners || !face) return {bodyId:info.bodyId,geomId:info.geomId};
    const local = object.worldToLocal(point.clone()), vertex = new THREE.Vector3();
    let best = Infinity, bodyId = info.bodyId;
    for (const i of [face.a,face.b,face.c]) {
      const distance = vertex.fromBufferAttribute(object.geometry.attributes.position,i).distanceToSquared(local);
      if (distance < best) {
        best = distance;
        bodyId = info.owners[i];
      }
    }
    return {bodyId,geomId:-1};
  }
  function highlight(bodyId, geomId) {
    for (const {obj,original} of selected) {
      obj.material.dispose();
      obj.material = original;
    }
    selected = [];
    if (bodyId == null || bodyId < 0) return;
    for (const obj of pickables) {
      const u = obj.userData;
      const matches = bodyId === 0 && geomId >= 0 ? u.geomId === geomId : u.bodyId === bodyId || u.ownerSet?.has(bodyId);
      if (matches) {
        const original = obj.material;
        selected.push({obj,original});
        obj.material = original.clone();
        obj.material.emissive.setHex(0x29a699);
        obj.material.emissiveIntensity = .48;
      }
    }
  }
  sync();
  return {sync, pickables, highlight, resolveHit, dispose() {
    highlight(null);
    root.removeFromParent();
    for (const g of geometries.values()) g.dispose();
    look.dispose();
    skinScene?.delete();
  }};
}

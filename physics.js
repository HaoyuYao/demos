import * as THREE from 'three';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {loadModel} from './physics-model.js';
import {createPhysicsRenderer} from './physics-render.js';

const jointTypes = ['free', 'ball', 'slide', 'hinge'];
const geomTypes = ['plane', 'hfield', 'sphere', 'capsule', 'ellipsoid', 'cylinder', 'box', 'mesh', 'sdf'];
const nativeToView = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -Math.PI/2);
const viewToNative = nativeToView.clone().invert();
const vector = (array, i) => new THREE.Vector3().fromArray(array,3*i);
const triple = (array, i) => Array.from(array.subarray(3*i,3*i+3));
const quatAt = (array, i) => new THREE.Quaternion(array[i+1],array[i+2],array[i+3],array[i]);
const writeQuat = (array, i, q) => array.set([q.w,q.x,q.y,q.z],i);
const toNative = v => v.clone().applyQuaternion(viewToNative);
const toView = v => v.clone().applyQuaternion(nativeToView);
const clamp = THREE.MathUtils.clamp;

export async function createPhysics({rootUrl,scene,camera,canvas,controls,pointerNDC,onSelect = () => {},onProgress,signal}) {
  const {mj,model,data} = await loadModel(rootUrl,signal,onProgress);
  let visual;
  try {
    signal?.throwIfAborted();
    visual = createPhysicsRenderer({scene,model,data,mj});
    return interact({mj,model,data,visual,scene,camera,canvas,controls,pointerNDC,onSelect});
  } catch (error) {
    visual?.dispose(); data.delete(); model.delete();
    throw error;
  }
}

function interact({mj,model:m,data:d,visual,scene,camera,canvas,controls,pointerNDC,onSelect}) {
  const name = (type,id,fallback) => mj.mj_id2name(m,type,id) || fallback;
  const bodyNames = Array.from({length:m.nbody}, (_,i) => name(1,i,'body ' + i));
  const jointNames = Array.from({length:m.njnt}, (_,i) => name(3,i,'joint ' + i));
  const geomNames = Array.from({length:m.ngeom}, (_,i) => name(5,i,'geom ' + i));
  const flexByBody = new Map();
  for (let f = 0; f < m.nflex; f++) {
    const attach = (ids, start, count) => {
      for (const body of ids.subarray(start,start+count))
        if (body > 0) flexByBody.set(body,f);
    };
    attach(m.flex_vertbodyid,m.flex_vertadr[f],m.flex_vertnum[f]);
    attach(m.flex_nodebodyid,m.flex_nodeadr[f],m.flex_nodenum[f]);
  }
  const dt = m.opt.timestep;
  const rays = new THREE.Raycaster();
  const pivot = new THREE.Object3D();
  const gizmo = new TransformControls(camera,canvas);
  const helper = gizmo.getHelper();
  if (pointerNDC) gizmo._getPointer = e => ({...pointerNDC(e),button:e.button});
  gizmo.setSize(0.65);
  gizmo.enabled = false;
  scene.add(pivot,helper);
  let selected = -1, selectedGeom = -1, playing = false, mode = 'select', elapsed = 0;
  let gesture = null, edit = null, idlePointer = null, disposed = false;

  function motionBody(body) {
    while (body > 0 && !m.body_jntnum[body]) body = m.body_parentid[body];
    return body;
  }
  function ownJoints(body) {
    return Array.from({length:m.body_jntnum[body]}, (_,i) => m.body_jntadr[body]+i);
  }
  function jointInfo(j) {
    const type = jointTypes[m.jnt_type[j]], adr = m.jnt_qposadr[j];
    return {
      id:j,name:jointNames[j],type,axis:triple(m.jnt_axis,j),
      range:m.jnt_limited[j] ? [m.jnt_range[2*j],m.jnt_range[2*j+1]] : null,
      value:type === 'hinge' || type === 'slide' ? d.qpos[adr] : null,
      damping:m.dof_damping[m.jnt_dofadr[j]],stiffness:m.jnt_stiffness[j],
    };
  }
  function describe() {
    if (selected < 0) return null;
    const i = selected;
    const controller = motionBody(i);
    const worldGeom = i === 0 && selectedGeom >= 0;
    const ids = worldGeom ? [selectedGeom] : Array.from({length:m.body_geomnum[i]}, (_,n) => m.body_geomadr[i]+n);
    if (selectedGeom >= 0 && !ids.includes(selectedGeom)) ids.unshift(selectedGeom);
    const geoms = ids.map(g => ({
      id:g,name:geomNames[g],type:geomTypes[m.geom_type[g]],friction:triple(m.geom_friction,g),
      collides:!!(m.geom_contype[g] || m.geom_conaffinity[g]),size:triple(m.geom_size,g),
      contype:m.geom_contype[g],conaffinity:m.geom_conaffinity[g],condim:m.geom_condim[g],
      group:m.geom_group[g],material:m.geom_matid[g] >= 0 ? name(14,m.geom_matid[g],'') : '',
    }));
    const flex = flexByBody.get(i);
    if (flex !== undefined) geoms.push({
      id:-1,name:name(9,flex,'flex ' + flex),type:'flex ' + m.flex_dim[flex] + 'D',
      friction:triple(m.flex_friction,flex),collides:!!(m.flex_contype[flex] || m.flex_conaffinity[flex]),
      condim:m.flex_condim[flex],radius:m.flex_radius[flex],
    });
    return {id:i,name:worldGeom ? geomNames[selectedGeom] : bodyNames[i],mass:m.body_mass[i],inertia:triple(m.body_inertia,i),
      pos:triple(d.xpos,i),quat:Array.from(d.xquat.subarray(4*i,4*i+4)),
      movable:!!controller,geoms,joints:controller ? ownJoints(controller).map(jointInfo) : [],
      selectedGeom, motionBody:controller ? bodyNames[controller] : null,
    };
  }
  function placeGizmo() {
    if (gizmo.dragging) return;
    const body = selected >= 0 ? motionBody(selected) : 0;
    const joints = body ? ownJoints(body) : [];
    const canEdit = mode === 'rotate'
      ? joints.some(j => m.jnt_type[j] !== 2)
      : joints.some(j => m.jnt_type[j] === 0 || m.jnt_type[j] === 2);
    if (!body || playing || mode === 'select' || !canEdit) {
      gizmo.detach(); gizmo.enabled = false; return;
    }
    const angular = joints.find(j => m.jnt_type[j] === 3 || m.jnt_type[j] === 1);
    const p = mode === 'rotate'
      ? angular !== undefined ? vector(d.xanchor,angular) : vector(d.xpos,body)
      : vector(d.xipos,body);
    pivot.position.copy(toView(p));
    const axisOnly = joints.length === 1 && m.jnt_type[joints[0]] >= 2;
    if (axisOnly) {
      const axis = toView(vector(d.xaxis,joints[0])).normalize();
      pivot.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),axis);
    } else pivot.quaternion.copy(nativeToView).multiply(quatAt(d.xquat,4*body));
    gizmo.showY = !axisOnly;
    gizmo.showZ = !axisOnly;
    gizmo.setSpace(axisOnly ? 'local' : 'world');
    gizmo.setMode(mode);
    gizmo.enabled = true;
    gizmo.attach(pivot);
  }
  function selectBody(id,geomId = -1) {
    selected = Number.isInteger(id) && id >= 0 && id < m.nbody ? id : -1;
    selectedGeom = geomId;
    visual.highlight(selected,geomId);
    placeGizmo();
    onSelect(describe());
  }
  function changed() {
    mj.mj_forward(m,d);
    visual.sync();
    placeGizmo();
  }
  function setJoint(j,value) {
    if (!Number.isInteger(j) || j < 0 || j >= m.njnt || m.jnt_type[j] < 2 || !Number.isFinite(value)) return;
    if (m.jnt_limited[j]) value = clamp(value,m.jnt_range[2*j],m.jnt_range[2*j+1]);
    d.qpos[m.jnt_qposadr[j]] = value;
    d.qvel[m.jnt_dofadr[j]] = 0;
  }
  function snapshot(body,point) {
    return {body,point,qpos:d.qpos.slice(),orientation:quatAt(d.xquat,4*body),
      joints:ownJoints(body).map(j => ({j,type:m.jnt_type[j],adr:m.jnt_qposadr[j],
        axis:vector(d.xaxis,j),anchor:vector(d.xanchor,j)}))};
  }

  // Apply pose edits in joint coordinates. Fixed descendants are moved by
  // their nearest articulated ancestor; offsets and limits stay in the model.
  function pose(state,translation,rotation) {
    const {qpos,orientation,point} = state;
    for (const {j,type,adr,axis,anchor} of state.joints) {
      if (type === 0) {
        vectorFromAddress(qpos,adr).add(translation).toArray(d.qpos,adr);
        if (rotation) writeQuat(d.qpos,adr+3,rotation.clone().multiply(quatAt(qpos,adr+3)).normalize());
      } else if (type === 2) {
        setJoint(j,qpos[adr]+translation.dot(axis));
      } else {
        let delta = rotation;
        if (!delta && point) {
          const radius = point.clone().sub(anchor);
          const target = radius.clone().add(translation);
          if (type === 3) {radius.addScaledVector(axis,-radius.dot(axis)); target.addScaledVector(axis,-target.dot(axis));}
          if (radius.lengthSq() > 1e-10 && target.lengthSq() > 1e-10)
            delta = new THREE.Quaternion().setFromUnitVectors(radius.normalize(),target.normalize());
        }
        if (!delta) continue;
        if (type === 3) {
          const axisComponent = axis.dot(new THREE.Vector3(delta.x,delta.y,delta.z));
          let angle = 2*Math.atan2(axisComponent,delta.w);
          angle = Math.atan2(Math.sin(angle),Math.cos(angle));
          setJoint(j,qpos[adr]+angle);
        } else {
          const local = orientation.clone().invert().multiply(delta).multiply(orientation);
          const q = quatAt(qpos,adr).multiply(local).normalize();
          // MuJoCo ball limits are cone angles in radians.
          if (m.jnt_limited[j]) {
            if (q.w < 0) q.set(-q.x,-q.y,-q.z,-q.w);
            const angle = 2*Math.acos(clamp(q.w,-1,1));
            const limit = m.jnt_range[j*2+1];
            if (angle > limit) q.setFromAxisAngle(new THREE.Vector3(q.x,q.y,q.z).normalize(),limit);
          }
          writeQuat(d.qpos,adr,q);
        }
      }
    }
    d.qvel.fill(0,m.body_dofadr[state.body],m.body_dofadr[state.body]+m.body_dofnum[state.body]);
    changed();
  }
  function vectorFromAddress(array,adr) {return new THREE.Vector3().fromArray(array,adr);}
  gizmo.addEventListener('mouseDown',() => {
    const body = motionBody(selected);
    edit = {...snapshot(body,null), start:pivot.position.clone(),startRotation:pivot.quaternion.clone()};
    controls.enabled = false;
  });
  gizmo.addEventListener('objectChange',() => {
    if (!edit) return;
    const delta = pivot.quaternion.clone().multiply(edit.startRotation.clone().invert());
    const rotation = viewToNative.clone().multiply(delta).multiply(nativeToView);
    pose(edit,toNative(pivot.position.clone().sub(edit.start)), mode === 'rotate' ? rotation : null);
  });
  gizmo.addEventListener('mouseUp',() => {edit = null; controls.enabled = true; onSelect(describe());});
  gizmo.addEventListener('dragging-changed',e => {if (!e.value) placeGizmo();});

  function pointer(event) {
    if (pointerNDC) return pointerNDC(event);
    const rect = canvas.getBoundingClientRect();
    return new THREE.Vector2(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
  }
  function hitAt(event) {
    rays.setFromCamera(pointer(event),camera);
    return rays.intersectObjects(visual.pickables,false)[0];
  }
  function pointerDown(event) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.shiftKey || gesture || edit) return;
    if (gizmo.enabled) {
      gizmo.pointerHover({...pointer(event),button:0});
      if (gizmo.axis) {controls.enabled = false; return;}
    }
    const hit = hitAt(event);
    const picked = hit ? visual.resolveHit(hit) : null;
    const body = picked ? motionBody(picked.bodyId) : 0;
    if (!body) {
      idlePointer = {id:event.pointerId,x:event.clientX,y:event.clientY,picked};
      return; // Allow orbit gestures on the background and fixed surfaces.
    }
    event.stopImmediatePropagation();
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    controls.enabled = false;
    selectBody(picked.bodyId,picked.geomId);
    const point = toNative(hit.point);
    const local = point.clone().sub(vector(d.xpos,body)).applyQuaternion(quatAt(d.xquat,4*body).invert());
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),hit.point);
    gesture = {id:event.pointerId,body,local,plane,target:point.clone(),state:snapshot(body,point),previous:point.clone(),
      startX:event.clientX,startY:event.clientY,moved:false};
  }
  function pointerMove(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    event.stopImmediatePropagation();
    if (!gesture.moved && Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY) < 3) return;
    gesture.moved = true;
    rays.setFromCamera(pointer(event),camera);
    const worldPoint = rays.ray.intersectPlane(gesture.plane,new THREE.Vector3());
    if (!worldPoint) return;
    gesture.target.copy(toNative(worldPoint));
    if (!playing) pose(gesture.state,gesture.target.clone().sub(gesture.state.point),null);
  }
  function release() {
    if (!gesture) return;
    const {body,id} = gesture;
    gesture = null;
    d.xfrc_applied.fill(0,6*body,6*body+6);
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    controls.enabled = true;
  }
  function pointerUp(event) {
    if (gesture?.id === event.pointerId) {
      event.stopImmediatePropagation();
      release(); onSelect(describe()); return;
    }
    if (idlePointer?.id === event.pointerId) {
      if (event.type === 'pointerup' && Math.hypot(event.clientX-idlePointer.x,event.clientY-idlePointer.y) < 4)
        selectBody(idlePointer.picked?.bodyId ?? -1,idlePointer.picked?.geomId ?? -1);
      idlePointer = null;
    }
  }
  function applyGrab() {
    const {body,local,target,previous} = gesture;
    const p = local.clone().applyQuaternion(quatAt(d.xquat,4*body)).add(vector(d.xpos,body));
    const velocity = p.clone().sub(previous).multiplyScalar(1/dt);
    previous.copy(p);
    const mass = Math.max(m.body_subtreemass[body],1e-5);
    const force = target.clone().sub(p).multiplyScalar(480).addScaledVector(velocity,-32)
      .clampLength(0,120).multiplyScalar(mass);
    const torque = p.sub(vector(d.xipos,body)).cross(force);
    force.toArray(d.xfrc_applied,6*body);
    torque.toArray(d.xfrc_applied,6*body+3);
  }
  const listeners = [['pointerdown',pointerDown],['pointermove',pointerMove],['pointerup',pointerUp],
    ['pointercancel',pointerUp],['lostpointercapture',pointerUp]];
  for (const [event,cb] of listeners) canvas.addEventListener(event,cb,true);
  visual.sync();

  return {
    get time() {return d.time;},
    getBodies() {return bodyNames.map((name,id) => ({name,id,movable:!!motionBody(id)}));},
    getSelection:describe,selectBody,
    setMode(value) { mode = ['translate','rotate'].includes(value) ? value : 'select'; placeGizmo(); },
    setPlaying(value) {release(); playing = !!value; elapsed = 0; placeGizmo();},
    setJoint(j,value) {if (!playing) {setJoint(j,value); changed(); onSelect(describe());}},
    reset() {release(); playing = false; elapsed = 0; mj.mj_resetData(m,d); changed(); onSelect(describe());},
    update(delta) {
      if (!playing || disposed) return;
      elapsed = Math.min(elapsed+Math.max(0,delta),0.04);
      const start = performance.now();
      let steps = 0;
      while (elapsed >= dt) {
        if (gesture) applyGrab();
        mj.mj_step(m,d); elapsed -= dt; steps++;
        // Heavy cloth scenes advance more slowly while leaving time for input.
        if (performance.now()-start >= 10) {elapsed %= dt; break;}
      }
      if (steps) {mj.mj_kinematics(m,d); visual.sync();}
    },
    dispose() {
      if (disposed) return;
      release(); disposed = true;
      for (const [event,cb] of listeners) canvas.removeEventListener(event,cb,true);
      gizmo.dispose(); scene.remove(helper,pivot);
      visual.dispose(); d.delete(); m.delete();
      controls.enabled = true;
    },
  };
}

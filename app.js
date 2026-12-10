import {icon, initIcons} from './icons.js';
import {inspect, initPicker, setInspectRunning} from './inspector.js';
import {SceneView, loadReconstruction} from './camera.js';
import {createPhysics} from './physics.js';

initIcons();
const $ = id=>document.getElementById(id);
const video=$('video'), guide=$('guide'), simStatus=$('simStatus');
let sceneEntry, modelView, simView, engine, loader;
let running=false, mode='select', focused=null;
const timecode=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
const scenes=await fetch('./catalog.json', {cache:'no-cache'}).then(r=>r.json());

function setNotice(id,message){
  const el=$(id).querySelector('.notice');
  el.textContent=message||'';el.hidden=!message;
}
function buttonIcon(button,name,label){
  button.innerHTML=icon(name);
  button.title=label;
  button.setAttribute('aria-label',label);
}
function setFocus(card){
  if(focused){
    focused.classList.remove('focused');
    visualExpand(focused,false);
  }
  focused=card;
  document.body.classList.toggle('focus-mode',!!card);
  if(card){
    card.classList.add('focused');
    visualExpand(card,true);
    card.scrollIntoView({block:'nearest'});
  }
}
function visualExpand(card,active){
  buttonIcon(card.querySelector('.expand'),active?'collapse':'expand',active?'返回三栏对照':'放大'+card.querySelector('h3').textContent);
}
$('sceneCount').textContent=String(scenes.length);
for(const [index,item] of scenes.entries()){
  const button=document.createElement('button');
  button.className='scene-item';button.dataset.id=item.id;
  const img=new Image();img.className='thumb';img.alt='';img.src=item.frame;
  const label=document.createElement('span'),num=document.createElement('small'),name=document.createElement('strong');
  num.className='scene-num mono';num.textContent=String(index+1).padStart(2,'0');name.textContent=item.title;
  label.append(num,name);button.append(img,label);
  button.onclick=()=>openScene(item);
  $('scenes').append(button);
}
function hint(){
  const text=running?'拖住可动物体施力，松开后可观察接触、重力与关节响应。':
    mode==='select'?'点击仿真物体查看属性，拖动空白处可绕看场景。':
    mode==='translate'?'选中可动物体，拖动平移坐标轴。滑动关节沿模型轴线移动。':
    '选中可动物体，拖动旋转环。铰链关节绕模型轴线转动。';
  $('toolHint').textContent=text;
  document.querySelectorAll('[data-mode]').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.mode===mode));b.disabled=running||!engine;
  });
}
function setRunning(value){
  running=value;
  engine?.setPlaying(value);
  $('run').innerHTML=icon(value?'pause':'play')+'<span>'+(value?'暂停仿真':'运行仿真')+'</span>';
  simStatus.textContent=engine?(value?'运行中':'已暂停'):'载入中';
  simStatus.classList.toggle('running',value);
  setInspectRunning(value);hint();
}
function selectInfo(info){
  inspect(info,(id,value)=>{engine?.setJoint(id,value);if(simView)simView.dirty=true;});
  if(simView)simView.dirty=true;
}
function setMetadata(entry){
  $('metadata').replaceChildren();
  for(const [label,value] of [['分辨率',entry.width+' × '+entry.height],['帧率',entry.fps+' fps'],['时长',timecode(Math.round(entry.duration))]]){
    const group=document.createElement('span'),v=document.createElement('strong');
    group.textContent=label;v.textContent=value;v.className='mono';group.append(v);$('metadata').append(group);
  }
}
async function openScene(entry){
  if(sceneEntry===entry)return;
  sceneEntry=entry;
  history.replaceState(null,'','#'+entry.slug);
  loader?.abort();
  loader=new AbortController();
  const signal=loader.signal;
  engine?.dispose();engine=null;
  modelView?.dispose();simView?.dispose();modelView=null;simView=null;
  setFocus(null);mode='select';setRunning(false);
  $('simTime').textContent='0.00 s';
  initPicker([],()=>{});selectInfo(null);
  for(const b of document.querySelectorAll('.scene-item'))b.setAttribute('aria-current',String(b.dataset.id===entry.id));
  const list=$('scenes');
  const active=list.querySelector('[aria-current="true"]').getBoundingClientRect();
  const bounds=list.getBoundingClientRect();
  list.scrollBy({
    top: Math.min(0, active.top-bounds.top) + Math.max(0, active.bottom-bounds.bottom),
    left: Math.min(0, active.left-bounds.left) + Math.max(0, active.right-bounds.right)
  });
  $('title').textContent=entry.title;
  $('description').textContent=entry.description;
  $('slug').textContent=entry.slug;
  document.title=entry.title+' · Tabletop 场景工作台';
  document.documentElement.style.setProperty('--aspect',entry.width+'/'+entry.height);
  setMetadata(entry);
  video.pause();video.poster=entry.frame;video.src=entry.video;video.load();
  $('videoTime').textContent='0:00';$('seek').value=0;
  for(const id of ['simOverlay','glbOverlay'])$(id).checked=false;
  for(const id of ['run','reset'])$(id).disabled=true;
  setNotice('videoCard','');setNotice('glbCard','载入 GLB…');setNotice('simCard','载入物理模型…');
  const loadGLB=async()=>{
    try{
      modelView=new SceneView($('glbView'),entry);
      await loadReconstruction(modelView,entry);
      if(!signal.aborted)setNotice('glbCard','');
    }catch(e){if(!signal.aborted){console.error(e);setNotice('glbCard','重建加载失败 · '+e.message);}}
  };
  const loadSim=async()=>{
    try{
      simView=new SceneView($('simView'),entry);
      const sim=await createPhysics({rootUrl:entry.physics,scene:simView.scene,camera:simView.camera,canvas:simView.renderer.domElement,controls:simView.controls,pointerNDC:simView.pointerNDC.bind(simView),signal,onSelect:info=>{if(!signal.aborted)selectInfo(info);},onProgress:msg=>{if(!signal.aborted)setNotice('simCard',msg);}});
      if(signal.aborted){sim.dispose();return;}
      engine=sim;initPicker(sim.getBodies(),id=>sim.selectBody(id));
      $('run').disabled=false;$('reset').disabled=false;
      sim.setMode(mode);setRunning(false);setNotice('simCard','');simView.dirty=true;
    }catch(e){if(!signal.aborted){console.error(e);simStatus.textContent='加载失败';setNotice('simCard','仿真加载失败 · '+e.message);}}
  };
  await Promise.all([loadGLB(),loadSim()]);
}
document.querySelectorAll('.expand').forEach(b=>b.onclick=()=>{const card=b.closest('.card');setFocus(card===focused?null:card);});
$('toggleLibrary').onclick=()=>{
  const hidden=document.body.classList.toggle('collapsed');
  $('toggleLibrary').setAttribute('aria-expanded',String(!hidden));
};
$('help').onclick=()=>guide.showModal();$('closeHelp').onclick=()=>guide.close();
guide.addEventListener('click',e=>{if(e.target===guide){const r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();}});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!guide.open)setFocus(null);});
$('run').onclick=()=>{if(engine)setRunning(!running);};
$('reset').onclick=()=>{if(!engine)return;setRunning(false);engine.reset();simView.dirty=true;$('simTime').textContent='0.00 s';};
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;engine?.setMode(mode);if(simView)simView.dirty=true;hint();};
$('glbOverlay').onchange=e=>modelView?.setFrameOverlay(e.target.checked ? 0.43 : 0);
$('simOverlay').onchange=e=>simView?.setFrameOverlay(e.target.checked ? 0.43 : 0);
$('glbHome').onclick=()=>modelView?.resetCamera();
$('simHome').onclick=()=>simView?.resetCamera();
function rewind(){video.pause();if(video.readyState>=1)video.currentTime=0;$('seek').value=0;}
$('videoRewind').onclick=rewind;
$('align').onclick=()=>{rewind();simView?.resetCamera();modelView?.resetCamera();};
$('videoPlay').onclick=async()=>{
  if(!video.paused){video.pause();return;}
  try{await video.play();}catch(e){if(e.name!=='AbortError')setNotice('videoCard','视频播放失败 · '+e.message);}
};
function videoState(){buttonIcon($('videoPlay'),video.paused?'play':'pause',video.paused?'播放视频':'暂停视频');}
video.addEventListener('play',videoState);video.addEventListener('pause',videoState);video.addEventListener('emptied',videoState);
video.addEventListener('error',()=>setNotice('videoCard','无法播放此视频 · '+(video.error?.message||'请检查视频文件')));
video.addEventListener('timeupdate',()=>{if(video.duration)$('seek').value=video.currentTime/video.duration;$('videoTime').textContent=timecode(video.currentTime||0);});
$('seek').oninput=e=>{if(Number.isFinite(video.duration))video.currentTime=Number(e.target.value)*video.duration;};
// A paused model only needs a new frame after resizing, navigation or editing.
const invalidate=()=>{if(simView)simView.dirty=true;};
for(const event of ['pointerdown','pointermove','pointerup','wheel'])$('simView').addEventListener(event,invalidate,{passive:true,capture:true});
let previous=performance.now(), lastInspect=0;
function frame(now){
  const dt=Math.min((now-previous)/1000,.05);previous=now;
  if(!document.hidden){
    if(!focused||focused.id==='glbCard')modelView?.render();
    if(engine){
      engine.update(dt);
      if(running){
        $('simTime').textContent=engine.time.toFixed(2)+' s';
        if(now-lastInspect>180 && $('bodyPicker').value!==''){
          inspect(engine.getSelection(),(id,value)=>engine.setJoint(id,value));
          lastInspect=now;
        }
      }
      if((running||simView.dirty)&&(!focused||focused.id==='simCard'))simView.render();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
await openScene(scenes.find(e=>e.slug===location.hash.slice(1))||scenes[0]);

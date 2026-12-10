import {icon} from './icons.js';
const host = document.querySelector('#properties');
const picker = document.querySelector('#bodyPicker');
const fmt = (v,p=5) => Number.isFinite(v) ? Number(v.toFixed(p)).toString() : '—';
const vector = value => value == null ? '—' : Array.from(value,v=>fmt(v)).join(' · ');
const kind = {free:'自由',ball:'球',slide:'滑动',hinge:'铰链'};
function node(tag,text,cls){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
export function initPicker(bodies, choose){
  picker.replaceChildren(new Option('选择物体…',''));
  for(const b of bodies)picker.add(new Option(b.name,String(b.id)));
  picker.disabled=!bodies.length;
  picker.onchange=()=>choose(picker.value===''?null:Number(picker.value));
}
let edit=null, isPlaying=false;
export function setInspectRunning(value){isPlaying=value;host.querySelectorAll('input[type=range]').forEach(i=>i.disabled=value);}
export function inspect(info, changeJoint){
  edit=changeJoint;
  picker.value=info?String(info.id):'';
  if(!info){
    const empty=node('div',null,'empty');
    empty.innerHTML=icon('inspect');
    empty.append(node('span','点击仿真中的物体，查看质量、惯量、碰撞与关节参数。'));
    host.replaceChildren(empty);return;
  }
  // Retain focus and slider capture during updates from the engine.
  const selectionKey = info.id + '/' + info.selectedGeom;
  if(host.dataset.body===selectionKey && host.querySelector('.details-title')){
    updateValues(info);return;
  }
  host.dataset.body=selectionKey;
  const title=node('div',null,'details-title');
  title.append(node('strong',info.name,'mono'),node('span',info.movable?'可动':'固定','filetag'));
  const grid=node('div',null,'prop-grid');
  function property(label,value,key){
    const box=node('div',null,'property'), val=node('b',value,'mono');
    if(key)val.dataset.value=key;
    box.append(node('span',label),val);grid.append(box);
  }
  const hit=info.geoms?.find(g=>g.id===info.selectedGeom);
  if(hit)property('选中的几何体',hit.name);
  if(info.motionBody && info.motionBody!==info.name)property('运动所属刚体',info.motionBody);
  property('刚体质量 · kg',fmt(info.mass));
  property('主惯量 · kg·m²',vector(info.inertia));
  property('世界位置 · m',vector(info.pos),'pos');
  property('世界姿态 · 四元数 w x y z',vector(info.quat),'quat');
  const children=[title,grid];
  if(info.joints?.length){
    const joints=node('details');joints.open=true;
    joints.append(node('summary','关节（'+info.joints.length+'）'));
    for(const j of info.joints){
      const row=node('div',null,'joint'), unit=j.type==='hinge'?'rad':'m';
      row.dataset.joint=j.id;
      row.append(node('label',(j.name||'未命名关节')+' · '+(kind[j.type]||j.type)));
      if(['slide','hinge'].includes(j.type)){
        const meta=node('small','轴向 '+vector(j.axis)+(j.range?'　·　限位 '+vector(j.range)+' '+unit:'　·　无限位'));
        row.append(meta,node('span',fmt(j.value)+' '+unit,'reading mono'));
        if(j.range&&j.range[0]<j.range[1]){
          const slider=node('input');
          Object.assign(slider,{type:'range',min:j.range[0],max:j.range[1],step:'any',value:j.value,disabled:isPlaying});
          slider.setAttribute('aria-label','调节 '+j.name);
          slider.oninput=()=>edit?.(j.id,Number(slider.value));
          row.append(slider);
        }
      }
      if(j.type==='hinge'||j.type==='slide'){
        const rotational=j.type==='hinge';
        row.append(node('small','刚度 '+fmt(j.stiffness)+(rotational?' N·m/rad':' N/m')+
          '　·　阻尼 '+fmt(j.damping)+(rotational?' N·m·s/rad':' N·s/m')));
      }
      joints.append(row);
    }
    children.push(joints);
  }
  if(info.geoms?.length){
    const geo=node('details');geo.append(node('summary','几何体与接触参数（'+info.geoms.length+'）'));
    const wrap=node('div',null,'table-wrap'),table=node('table'),thead=node('thead'),tr=node('tr'),tbody=node('tbody');
    for(const c of ['几何体','形状','碰撞','滑动 / 扭转 / 滚动摩擦','材质','尺寸参数 · m'])tr.append(node('th',c));
    thead.append(tr);
    for(const g of (hit?[hit,...info.geoms.filter(g=>g.id!==hit.id)]:info.geoms)){
      const r=node('tr');
      for(const c of [g.name,g.type,g.collides?'启用':'关闭',vector(g.friction),g.material||'—',vector(g.size)])r.append(node('td',c));
      tbody.append(r);
    }
    table.append(thead,tbody);wrap.append(table);geo.append(wrap);children.push(geo);
  }
  host.replaceChildren(...children);
}
function updateValues(info){
  for(const key of ['pos','quat']){
    const v=host.querySelector('[data-value="'+key+'"]');
    if(v)v.textContent=vector(info[key]);
  }
  for(const j of info.joints||[]){
    const row=host.querySelector('[data-joint="'+j.id+'"]');
    if(!row)continue;
    const reading=row.querySelector('.reading'), slider=row.querySelector('input');
    if(reading)reading.textContent=fmt(j.value)+' '+(j.type==='hinge'?'rad':'m');
    if(slider&&document.activeElement!==slider)slider.value=j.value;
  }
}

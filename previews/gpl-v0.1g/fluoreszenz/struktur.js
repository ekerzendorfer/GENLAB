'use strict';
// Positions in both records already share the 4EUL coordinate frame.
const redrawGfp = (() => {
  const canvas = document.getElementById('molecule');
  const model = document.getElementById('model');
  const zoom = document.getElementById('zoom');
  const ctx = canvas.getContext('2d');
  const carbons = '#526570', colors = {C:carbons,O:'#c34c46',N:'#345aa3'};
  let pitch = 0, yaw = 0;
  let dragging = null;
  function paint() {
    const s = reporter.structures[Number(model.value)];
    const close = zoom.value === 'site';
    const note = document.getElementById('structureNote');
    note.textContent = model.value === '0' ? '4EUL · Thr–Tyr–Gly. Der Seitenring stammt von Tyrosin.' :
      '1BFP · Ser–His–Gly. Der Seitenring stammt von Histidin. Diese blaue Referenz trägt weitere Sequenzunterschiede.';
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
    ctx.scale(dpr,dpr);
    const scale = Math.min(width,height)/(close ? 16 : 64);
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    function project([x,y,z]) {
      const px = cy*x+sy*z, pz = -sy*x+cy*z;
      return [width/2+scale*px,height/2-scale*(cp*y-sp*pz),sp*y+cp*pz];
    }
    const items = [];
    function bond(a,b,color,thickness) {
      items.push({a,b,z:(a[2]+b[2])/2,color,thickness});
    }
    if (!close) {
      const trace = s.trace.map(([res,...point]) => ({res,p:project(point)}));
      for (let i=1;i<trace.length;i++) {
        const before = trace[i-1], after = trace[i];
        if (after.res !== before.res+1) continue;
        const light = Math.max(34,Math.min(80,58-(before.p[2]+after.p[2])*.48));
        bond(before.p,after.p,'hsl(193 28% '+light+'%)',scale*.86);
      }
    }
    const atoms = s.atoms.map(([name,element,...xyz]) => ({name,element,p:project(xyz)}));
    for (const [i,j] of s.bonds) bond(atoms[i].p,atoms[j].p,'#64757b',scale*(close?.15:.19));
    for (const atom of atoms) items.push({p:atom.p,z:atom.p[2]+.025,color:colors[atom.element],radius:scale*(close?.31:.36)});
    items.sort((a,b)=>a.z-b.z);
    ctx.lineCap='round';
    for (const item of items) {
      ctx.beginPath();
      if (item.p) {
        const [x,y] = item.p, r=item.radius;
        const shade=ctx.createRadialGradient(x-.32*r,y-.32*r,.05*r,x,y,r);
        shade.addColorStop(0,'#e7ebeb');shade.addColorStop(.42,item.color);shade.addColorStop(1,item.color);
        ctx.fillStyle=shade;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      } else {
        ctx.lineWidth=item.thickness;ctx.strokeStyle=item.color;
        ctx.moveTo(item.a[0],item.a[1]);ctx.lineTo(item.b[0],item.b[1]);ctx.stroke();
      }
    }
  }
  function turn(dx,dy) { yaw+=dx;pitch+=dy;paint(); }
  for(const control of [model,zoom]) control.addEventListener('change',paint);
  document.getElementById('rotateL').onclick=()=>turn(-.23,0);
  document.getElementById('rotateR').onclick=()=>turn(.23,0);
  document.getElementById('home').onclick=()=>{yaw=pitch=0;paint();};
  canvas.onpointerdown=e=>{dragging=[e.pointerId,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if (!dragging || dragging[0]!==e.pointerId) return;
    turn((e.clientX-dragging[1])*.012,(e.clientY-dragging[2])*.012);
    dragging=[e.pointerId,e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>{dragging=null;};
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,.16],ArrowDown:[0,-.16]}[e.key];
    if(d){e.preventDefault();turn(...d);}
  };
  new ResizeObserver(paint).observe(canvas);
  return paint;
})();

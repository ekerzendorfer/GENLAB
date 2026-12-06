/* Reused from author-approved PROTEINLABOR V0.2b.3 (3ffeffa). */
(() => {
'use strict';
// Horn's unit-quaternion least-squares rotation, solved by symmetric Jacobi.
// All corresponding points have weight 1. No reflection, scaling or trimming.
function computeRigidFit(reference, moving) {
  if (!Array.isArray(reference) || !Array.isArray(moving) || reference.length !== moving.length || reference.length < 3) throw new Error('Die Ausrichtung benötigt mindestens drei eindeutig gepaarte Cα-Atome.');
  const coordinates = points => points.map(p => {
    const xyz = [p?.x,p?.y,p?.z];
    if (!xyz.every(Number.isFinite)) throw new Error('Die Ausrichtung enthält ungültige Koordinaten.');
    return xyz;
  });
  const ref = coordinates(reference), mob = coordinates(moving), n = ref.length;
  const center = points => [0,1,2].map(k => points.reduce((sum,p) => sum + p[k],0)/n);
  const cr = center(ref), cm = center(mob);
  const r = ref.map(p=>p.map((x,k)=>x-cr[k])), m = mob.map(p=>p.map((x,k)=>x-cm[k]));
  const norm2 = p => p.reduce((sum,x)=>sum+x*x,0);
  const checkGeometry = points => {
    const lengths = points.map(norm2), largest = Math.max(...lengths);
    if (!Number.isFinite(largest) || largest <= 0) throw new Error('Die Cα-Punkte bestimmen keine räumliche Ausrichtung.');
    const v = points[lengths.indexOf(largest)];
    const cross2 = points.map(p=>norm2([v[1]*p[2]-v[2]*p[1],v[2]*p[0]-v[0]*p[2],v[0]*p[1]-v[1]*p[0]]));
    if (Math.max(...cross2) <= largest*largest*1e-16) throw new Error('Die Cα-Punkte liegen auf einer Linie; eine eindeutige Ausrichtung ist nicht möglich.');
  };
  checkGeometry(r); checkGeometry(m);
  const h = Array.from({length:3},()=>[0,0,0]);
  for (let i=0;i<n;i++) for (let a=0;a<3;a++) for (let b=0;b<3;b++) h[a][b] += m[i][a]*r[i][b];
  const scale = Math.max(...h.flat().map(Math.abs));
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Die Cα-Paarung erlaubt keine stabile Ausrichtung.');
  for (const row of h) for (let k=0;k<3;k++) row[k] /= scale;
  const [a,b,c] = h, tr = a[0]+b[1]+c[2];
  const matrix = [
    [tr,b[2]-c[1],c[0]-a[2],a[1]-b[0]],
    [b[2]-c[1],a[0]-b[1]-c[2],a[1]+b[0],a[2]+c[0]],
    [c[0]-a[2],a[1]+b[0],-a[0]+b[1]-c[2],b[2]+c[1]],
    [a[1]-b[0],a[2]+c[0],b[2]+c[1],-a[0]-b[1]+c[2]]
  ];
  const vectors = Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>Number(i===j)));
  let converged = false;
  for (let iteration=0;iteration<120;iteration++) {
    let p=0,q=1,largest=0;
    for (let i=0;i<4;i++) for (let j=i+1;j<4;j++) if (Math.abs(matrix[i][j])>largest) {largest=Math.abs(matrix[i][j]);p=i;q=j;}
    if (largest < 1e-14) {converged=true;break;}
    const tau=(matrix[q][q]-matrix[p][p])/(2*matrix[p][q]);
    const t=(tau<0?-1:1)/(Math.abs(tau)+Math.hypot(1,tau)), co=1/Math.hypot(1,t), si=t*co;
    const pq=matrix[p][q]; matrix[p][p]-=t*pq; matrix[q][q]+=t*pq;
    matrix[p][q]=matrix[q][p]=0;
    for (let k=0;k<4;k++) {
      if (k!==p && k!==q) {
        const kp=matrix[k][p],kq=matrix[k][q];
        matrix[k][p]=matrix[p][k]=co*kp-si*kq;
        matrix[k][q]=matrix[q][k]=si*kp+co*kq;
      }
      const vp=vectors[k][p],vq=vectors[k][q];
      vectors[k][p]=co*vp-si*vq; vectors[k][q]=si*vp+co*vq;
    }
  }
  if (!converged) throw new Error('Die Ausrichtung ist numerisch nicht konvergiert.');
  const order=[0,1,2,3].sort((i,j)=>matrix[j][j]-matrix[i][i]);
  if (matrix[order[0]][order[0]]-matrix[order[1]][order[1]] < 1e-12) throw new Error('Die Cα-Paarung liefert keine eindeutige räumliche Drehung.');
  const quat=vectors.map(row=>row[order[0]]), length=Math.hypot(...quat);
  const [w,x,y,z]=quat.map(v=>v/length);
  const rotation=[
    [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
    [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
    [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
  ];
  const translation=rotation.map((row,k)=>cr[k]-row.reduce((sum,v,j)=>sum+v*cm[j],0));
  const result={count:n,rotation,translation,referenceCenter:cr,movingCenter:cm};
  result.residuals=mob.map((p,i)=>{
    const transformed=transformFitPoint({x:p[0],y:p[1],z:p[2]},result);
    return Math.hypot(...transformed.map((v,k)=>v-ref[i][k]));
  });
  result.rmsd=Math.sqrt(result.residuals.reduce((sum,d)=>sum+d*d,0)/n);
  if (![...rotation.flat(),...translation,result.rmsd].every(Number.isFinite)) throw new Error('Die Ausrichtung lieferte kein endliches Ergebnis.');
  return result;
}
function transformFitPoint(atom, result) {
  return result.rotation.map((row,k)=>row[0]*atom.x+row[1]*atom.y+row[2]*atom.z+result.translation[k]);
}

globalThis.GenlabFit=Object.freeze({computeRigidFit,transformFitPoint});
})();

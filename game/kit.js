import * as T from './lib/three.module.min.js'
// Compact reader for the validated, packed Blender interchange subset emitted by pipeline/mesh.py.
export function decodeKit(bytes,keep=x=>x){
 const view=new DataView(bytes),n=view.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)))
 if(view.getUint32(0,true)!==0x46546c67||doc.asset.version!=='2.0')throw Error('Invalid athlete kit')
 function attr(id){
  const a=doc.accessors[id],b=doc.bufferViews[a.bufferView],C=a.componentType===5123?Uint16Array:Float32Array
  return new T.BufferAttribute(new C(bytes,28+n+b.byteOffset,b.byteLength/C.BYTES_PER_ELEMENT),{VEC3:3,VEC4:4,SCALAR:1}[a.type])
 }
 const kit={}
 for(const {name,primitives:[p]} of doc.meshes){
  const geo=kit[name]=keep(new T.BufferGeometry()),a=p.attributes,pos=attr(a.POSITION)
  geo.setAttribute('position',pos);geo.setIndex(attr(p.indices));geo.computeVertexNormals()
  if(name==='Head'){
   const uv=[]
   for(let i=0;i<pos.count;i++)uv.push(.5+Math.atan2(pos.getX(i),pos.getZ(i)+.015)*.183,.516+pos.getY(i)*.99)
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }else{
   geo.setAttribute('skinIndex',attr(a.JOINTS_0));geo.setAttribute('skinWeight',attr(a.WEIGHTS_0))
  }
 }
 return kit
}
const down=new T.Vector3(0,-1,0)
export function fitted(scene,geometry,material,A,side,keep){
 const mesh=new T.SkinnedMesh(geometry,material),upper=new T.Bone(),lower=new T.Bone()
 mesh.add(upper);upper.add(lower);lower.position.y=-A
 mesh.bind(keep(new T.Skeleton([upper,lower])));mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
 scene.add(mesh)
 const dir=new T.Vector3(),v=new T.Vector3(),rotation=new T.Quaternion(),mirror=new T.Matrix4().makeScale(side,1,1)
 return {mesh,fit(matrix,a,b,c){
  mesh.visible=true;mesh.matrix.multiplyMatrices(matrix,mirror);mesh.matrixWorldNeedsUpdate=true
  upper.position.fromArray(a);upper.position.x*=side
  dir.fromArray(b).sub(v.fromArray(a));dir.x*=side
  upper.quaternion.setFromUnitVectors(down,dir.normalize())
  dir.fromArray(c).sub(v.fromArray(b));dir.x*=side
  rotation.setFromUnitVectors(down,dir.normalize())
  lower.quaternion.copy(upper.quaternion).invert().multiply(rotation)
 }}
}

// Tangent-space knit repeat shared by every jersey. One small texture per arena.
export function weaveMap(keep){
 const rgba=new Uint8Array(64*64*4)
 for(let i=0;i<4096;i++){
  const x=i%64,y=i>>6
  rgba.set([128+32*Math.sin(x*Math.PI/2+y*Math.PI/4),128+28*Math.cos(y*Math.PI/2),249,255],i*4)
 }
 const tex=keep(new T.DataTexture(rgba,64,64,T.RGBAFormat))
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(9,5)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true;return tex
}

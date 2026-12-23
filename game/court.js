import * as T from './lib/three.module.min.js'
// Plane includes out-of-bounds trim. The linework is drawn at exactly 28 pixels/ft.
export function hardwood(renderer,scene,camera,map,keep,graphics){
 const sky=new T.Color(.43,.39,.35),mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4(),direction=new T.Vector3()
 const rt=keep(new T.WebGLRenderTarget(512,288,{depthBuffer:true}))
 const material=keep(new T.MeshPhysicalMaterial({map,roughness:.62,clearcoat:.55,clearcoatRoughness:.42,metalness:0}))
 material.onBeforeCompile=s=>{
  s.uniforms.courtView={value:matrix};s.uniforms.bounceMap={value:rt.texture}
  s.vertexShader='uniform mat4 courtView;varying vec4 reflectedUV;varying vec3 parquet;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   parquet=(modelMatrix*vec4(transformed,1.)).xyz;
   reflectedUV=courtView*vec4(parquet,1.);`)
  s.fragmentShader='uniform sampler2D bounceMap; varying vec4 reflectedUV;varying vec3 parquet;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float fiber=sin(parquet.z*179.+2.5*sin(parquet.x*1.3+parquet.z*7.)+sin(parquet.x*4.));
   diffuseColor.rgb*=1.+.025*fiber*(1.-smoothstep(.09,.5,fwidth(parquet.z)));`).replace('#include <opaque_fragment>',`
   vec2 coord=.5+.5*reflectedUV.xy/reflectedUV.w;
   coord.y+=.00065*fiber;
   vec2 spread=vec2(.0008,.0024);
   vec3 lightBounce=texture2D(bounceMap,coord).rgb*.4;
   lightBounce+=.2*(texture2D(bounceMap,coord+spread).rgb+texture2D(bounceMap,coord-spread).rgb);
   lightBounce+=.1*(texture2D(bounceMap,coord+2.*spread).rgb+texture2D(bounceMap,coord-2.*spread).rgb);
   float edge=pow(1.-clamp(normalize(vViewPosition).z,0.,1.),2.);
   outgoingLight=mix(outgoingLight,lightBounce,.24+.1*edge);
   #include <opaque_fragment>`)
 }
 const plane=new T.Mesh(keep(new T.PlaneGeometry(3072/28,1728/28)),material)
 plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane)
 mirror.layers.set(1)
 let frame=0
 return ()=>{
  if(graphics===2&&frame++%2)return
  const w=graphics===2?320:graphics===5?896:576
  rt.setSize(w,Math.max(144,Math.round(w/camera.aspect)))
  camera.getWorldDirection(direction);direction.y*=-1
  mirror.position.copy(camera.position);mirror.position.y*=-1
  mirror.up.set(0,-1,0);mirror.lookAt(direction.add(mirror.position))
  mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  mirror.updateMatrixWorld();matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  renderer.shadowMap.autoUpdate=false
  const dark=scene.background;scene.background=sky;renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null);scene.background=dark
  renderer.shadowMap.autoUpdate=true
 }
}

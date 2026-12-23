import * as T from './lib/three.module.min.js'
export function lighting(renderer,scene,camera,sun,keep,graphics){
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92
 const low=graphics===2
 renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true;sun.position.set(22,72,19)
 Object.assign(sun.shadow.camera,{left:-61,right:61,bottom:-46,top:46,near:1,far:152})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.setScalar(graphics>=4?2048:1024);sun.shadow.normalBias=.041;sun.shadow.bias=-.00023
 keep(sun.shadow)
 const cone=keep(new T.CylinderGeometry(.65,10,30,24,1,true))
 const beam=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(vec3(.86,.91,1.),.042*pow(v.y,2.));}`}))
 const lamp=keep(new T.MeshBasicMaterial({color:new T.Color(6,5.7,5.1)}))
 const rig=keep(new T.BoxGeometry(8,.65,2.25)),rigs=[]
 for(const z of [-31,31])for(const x of [-54,-36,-18,0,18,36,54]){
  const light=new T.Mesh(rig,lamp);light.position.set(x,26,z);light.layers.enable(1);scene.add(light);rigs.push(light)
  if(!low){const shaft=new T.Mesh(cone,beam);shaft.position.set(x,16,z);scene.add(shaft);rigs.push(shaft)}
 }
 // A raised broadcast camera looks down through the light rigs on its own side of the
 // floor, which used to show up as large white slabs over the hardwood. Hide that row.
 const clearView=()=>{const high=camera.position.y>14,side=Math.sign(camera.position.z)
  for(const m of rigs)m.visible=!(high&&Math.sign(m.position.z)===side&&Math.abs(camera.position.z)>Math.abs(m.position.z)-6)}
 if(low)return ()=>{clearView();renderer.render(scene,camera)}
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const screen=keep(new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:graphics>=4?2:0}))
 const post=new T.Scene(),orth=new T.OrthographicCamera(-1,1,1,-1,0,2),size=new T.Vector2()
 const bloom=keep(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{image:{value:screen.texture},res:{value:size}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D image;uniform vec2 res;varying vec2 v;
 void main(){vec3 col=texture2D(image,v).rgb;vec3 glow=vec3(0.);
 for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 uv=v+vec2(cos(a),sin(a))*(3.+mod(float(i),2.)*3.)/res;
 glow+=max(texture2D(image,uv).rgb-vec3(.91),vec3(0.));}
 gl_FragColor=vec4(col+glow*.012,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))
 post.add(new T.Mesh(keep(new T.PlaneGeometry(2,2)),bloom))
 return ()=>{
  clearView()
  renderer.getDrawingBufferSize(size);screen.setSize(size.x,size.y)
  renderer.setRenderTarget(screen);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(post,orth)
 }
}

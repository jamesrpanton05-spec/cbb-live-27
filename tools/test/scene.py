"""Browser script: start a match in the engine, place the camera, return JPEG frames."""
JS = r'''async ({home,away,kind,cams,setup})=>{
 const {teams,defaultSettings}=await import('./data.js');const {ready}=await import('./players.js');await ready;await document.fonts.ready
 const {venue}=await import('./venues.js');const m=await import('./game.js')
 document.querySelector('#pages').hidden=true;document.querySelector('#arena').hidden=false
 const game=await m.createGame(teams[home],teams[away],0,{...defaultSettings,graphics:4,sound:false},()=>{},()=>{},venue(teams[home],kind))
 if(setup)(new Function('s',setup))(game.sim)
 const out=[]
 for(const [px,py,pz,tx,ty,tz,fov] of cams){
  window.__cam=(c,s,T,o)=>{c.position.set(px,py,pz);c.fov=fov;c.updateProjectionMatrix();c.lookAt(tx,ty,tz);c.updateMatrixWorld();o.ring.visible=o.ring2.visible=false;o.suspended.visible=py<27}
  dispatchEvent(new Event('resize'));out.push(document.querySelector('#scene canvas').toDataURL('image/jpeg',.94))
 }
 return out
}'''

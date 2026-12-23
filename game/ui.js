const icons={
 star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
 arena:'<path d="M3 9c0-4.6 18-4.6 18 0l-2 10H5zm0 0c0 4.3 18 4.3 18 0M12 6V2h5l-1.5 1L17 4h-5M8 12l.8 7m7.2-7-.8 7"/>',
 sound:'<path d="M11 4 5.5 9H2.5v6h3L11 20z M15 8a5 5 0 0 1 0 8 M18 5a9 9 0 0 1 0 14"/>',
 muted:'<path d="M11 4 5.5 9H2.5v6h3L11 20z M16 9l6 6m0-6-6 6"/>',
 full:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
 exitfull:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
 controls:'<path d="M8 6h8q4 0 5 5.5l1 5a2.6 2.6 0 0 1-4.5 2L15 16H9l-2.5 2.5a2.6 2.6 0 0 1-4.5-2l1-5Q4 6 8 6Z M6 11.5h4M8 9.5v4M15 12.6h.2M18 10h.2"/>',
 settings:'<path d="m9.5 3 .65-1h3.7l.82 2.35 2.1 1.23 2.5-.51 1.92 3.28L19.5 10.3v3.4l1.69 1.95-1.92 3.28-2.5-.51-2.1 1.23-.82 2.35h-3.7l-.82-2.35-2.1-1.23-2.5.51-1.92-3.28L4.5 13.7v-3.4L2.81 8.35l1.92-3.28 2.5.51 2.1-1.23z"/><circle cx="12" cy="12" r="3.5"/>',
 play:'<path fill="currentColor" stroke="none" d="M5 3a1.45 1.45 0 0 1 2.22-1.18l14 9a1.42 1.42 0 0 1 0 2.36l-14 9A1.45 1.45 0 0 1 5 21Z"/>',
 history:'<path d="M3 11a9 9 0 1 1 2.5 7.3M2 5.5V11h5.5M12 7v5l3.5 2.5"/>',
 trophy:'<path d="M6.5 3h11v5.8c0 4-2.5 6.2-5.5 6.2s-5.5-2.2-5.5-6.2zM6 5H2c0 5 1.5 6.5 5.2 7.1M18 5h4c0 5-1.5 6.5-5.2 7.1M12 15v2.5q0 3.5-4 3.5h8q-4 0-4-3.5M7 21h10"/>',
 ball:'<circle cx="12" cy="12" r="9.8"/><path d="m5 5 14 14M5 19 19 5M2.5 10.5q9 0 11 11M10.5 2.5q1 10 11 11"/>',
 record:'<path d="M4 20V12m5 8V4m5 16V9m5 11V6" stroke-width="3.1"/>',
 left:'<path d="M20 12H4m6-6-6 6 6 6"/>',right:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 back:'<path d="M14.5 5 7.5 12l7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',
 clock:'<circle cx="12" cy="12" r="9.3"/><path d="M12 6v6l4 2"/>',
 swap:'<path d="M3 6h4c4 0 6 12 10 12h4m-3-3 3 3-3 3M3 18h4c1 0 2-1 3-3m4-6q1.5-3 3-3h4m-3-3 3 3-3 3"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.6"/>',
 list:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 repeat:'<path d="M20 8a9 9 0 1 0 1 6M20 3v6h-6"/>',
 home:'<path d="m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9"/>',
}
export const $=(q,scope=document)=>scope.querySelector(q)
export const icon=(k,cls='')=>'<svg class="ico '+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>'
export const box=(name,desc,img=name,txt=false)=>'<button class="boxbtn '+(txt?'words':'')+'" data-action="'+name+'" aria-label="'+desc+'" title="'+desc+'">'+icon(img)+(txt?'<span class="noSmall">'+desc+'</span>':'')+'</button>'
export const brand='<div class="brand"><svg class="mark" viewBox="0 0 45 36"><g fill="#ff641e"><path d="M3 9h15v4H3zm-3 7h15v4H0zm4 7h14v4H4z"/><circle cx="26" cy="18" r="17.2"/></g><g transform="rotate(30 26 18)" stroke="#0a0a0c" stroke-width="2" fill="none"><path d="M26 0v36M8 18h36M15 4q13 14 0 28M37 4q-13 14 0 28"/></g></svg>CBB<i>Quant</i></div>'
export const logo='<h1 class="gamelogo" aria-label="CBB LIVE 27"><svg class="cbb" viewBox="0 0 386 178" preserveAspectRatio="none" aria-hidden="true" fill="#f8f7f1" fill-rule="evenodd"><path d="M41 2H94L117 24V67H69V40H49V139H69V108H117V153L94 176H24L2 153V24L24 2Z M128 2H226L248 24V70L232 85L250 101V154L228 176H128Z M175 39V68H198L202 64V43L198 39Z M175 103V139H199L203 135V107L199 103Z M261 2H359L381 24V70L365 85L383 101V154L361 176H261Z M308 39V68H331L335 64V43L331 39Z M308 103V139H332L336 135V107L332 103Z"/></svg><img draggable="false" class="brush" src="img/live.svg" alt=""><strong class="edition">27</strong></h1><div class="motto">Every Court. Every Team. Every Moment.</div>'
export const word='<span class="gametag">CBB <span class="accent">LIVE</span> 27</span>'
export const get=(key,def)=>{try{return JSON.parse(localStorage.getItem('cbbLive.1.'+key))??def}catch{return def}}
export const set=(key,v)=>{try{localStorage.setItem('cbbLive.1.'+key,JSON.stringify(v))}catch{}}

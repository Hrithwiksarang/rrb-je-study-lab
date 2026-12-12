"use strict";
window.EngineeringBench = (() => {
  const tools = {
    beam:{title:"Point-loaded beam", description:"Move a point load along a simply supported 6 m beam.", fields:[["p","Load",1,50,1,20,"kN"],["a","Distance from left support",0,6,.1,2,"m"]]},
    stress:{title:"Mohr’s circle", description:"Explore principal stresses and maximum in-plane shear for a plane stress state.", fields:[["x","Normal stress σx",-100,100,1,70,"MPa"],["y","Normal stress σy",-100,100,1,10,"MPa"],["t","Shear stress τxy",-80,80,1,40,"MPa"]]},
    otto:{title:"Otto efficiency", description:"Explore the cold-air-standard Otto cycle as compression ratio and specific heat ratio change.",fields:[["r","Compression ratio",2,20,.1,8,""],["g","Specific heat ratio γ",1.1,1.67,.01,1.4,""]]}
  };
  const values=Object.fromEntries(Object.entries(tools).map(([k,v])=>[k,Object.fromEntries(v.fields.map(f=>[f[0],f[5]]))]));
  const clean=(n,d=2)=>Number(n.toFixed(d)).toString();
  function results(mode,v) {
    if(mode==="beam")return [["Left reaction",v.p*(6-v.a)/6,"kN"],["Right reaction",v.p*v.a/6,"kN"],["Peak bending moment",v.p*v.a*(6-v.a)/6,"kN·m"]];
    if(mode==="stress"){const c=(v.x+v.y)/2,r=Math.hypot((v.x-v.y)/2,v.t);return [["Major principal stress",c+r,"MPa"],["Minor principal stress",c-r,"MPa"],["Max. in-plane shear",r,"MPa"]];}
    const efficiency=100*(1-1/v.r**(v.g-1));
    return [["Ideal efficiency",efficiency,"%"],["Heat rejected / heat added",100-efficiency,"%"]];
  }
  function markup(mode) {
    const t=tools[mode]||tools.beam;
    return `<div class="pills">${Object.entries(tools).map(([id,v])=>`<a href="#bench/${id}" class="chip ${id===mode?"on":""}">${v.title}</a>`).join("")}</div><div class="grid2"><section class="panel"><div class="panel-top"><h2>${t.title}</h2><span class="tag">Live model</span></div><p class="small-text">${t.description}</p><canvas class="bench-plot" role="img" aria-label="${t.title} diagram" id="bench-plot"></canvas><div class="breakdown" id="bench-results" aria-live="polite"></div></section><section class="panel"><div class="panel-top"><h2>Inputs</h2></div>${t.fields.map(([id,label,min,max,step,initial,unit])=>`<label class="slider"><span>${label} <output id="val-${id}" for="range-${id}"></output></span><input id="range-${id}" type="range" data-slider="${id}" min="${min}" max="${max}" step="${step}" value="${values[mode][id]}"></label>`).join("")}<div class="softbox"><h3>Model assumptions</h3><p>${mode==="beam"?"A static downward point load acts on a pin–roller beam. Self-weight is omitted.":mode==="stress"?"Normal tension is positive. The circle radius gives maximum in-plane shear stress.":"Air is treated as an ideal gas with constant specific heats. Compression and expansion are isentropic."}</p></div></section></div>`;
  }
  function update(mode) {
    const canvas=document.getElementById("bench-plot"); if(!canvas)return;
    const v=values[mode];
    for(const [id,, , , , ,unit] of tools[mode].fields){
      v[id]=Number(document.getElementById("range-"+id).value);
      document.getElementById("val-"+id).textContent=clean(v[id])+(unit?" "+unit:"");
    }
    document.getElementById("bench-results").innerHTML=results(mode,v).map(([k,n,u])=>`<div><span>${k}</span><b>${clean(n)} ${u}</b></div>`).join("");
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(window.devicePixelRatio||1,3);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const c=canvas.getContext("2d");c.scale(dpr,dpr);
    const pale="#c8f6ad",soft="#abc9bd",apricot="#f3bf7e";
    function line(points,color,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    function label(t,x,y,color=soft,align="left"){c.font="11px monospace";c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y);}
    for(let x=15;x<w;x+=22)line([[x,0],[x,h]],"#264b3d");for(let y=15;y<h;y+=22)line([[0,y],[w,y]],"#264b3d");
    const l=35,r=w-30;
    if(mode==="beam"){
      const y=h*.43,x=l+(r-l)*v.a/6,base=h*.78;
      line([[l,y],[r,y]],pale,4);for(const s of [l,r])line([[s,y+2],[s-6,y+14],[s+6,y+14],[s,y+2]],soft,2);
      line([[x,y-39],[x,y-3]],apricot,2);line([[x-5,y-11],[x,y-3],[x+5,y-11]],apricot,2);
      label(`${v.p} kN`,x,y-44,apricot,"center");label("A",l,y+31);label("B",r,y+31,soft,"right");
      const m=v.p*v.a*(6-v.a)/6,peak=base-32*(m/75);
      line([[l,base],[r,base]],soft);line([[l,base],[x,peak],[r,base]],apricot,2);
      label("Bending moment (sagging +)",l,h-12);
    }else if(mode==="stress"){
      const mid=(v.x+v.y)/2,rad=Math.hypot((v.x-v.y)/2,v.t);
      const lo=Math.min(0,mid-rad),hi=Math.max(0,mid+rad),scale=Math.min((r-l)/Math.max(20,hi-lo), (h*.66)/Math.max(20,2*rad));
      const X=n=>(l+r)/2+(n-(lo+hi)/2)*scale,cy=h/2;
      line([[l,cy],[r,cy]],soft);line([[X(0),20],[X(0),h-24]],soft);label("σ",r,cy-6);label("τ",X(0)+6,20);
      c.beginPath();c.arc(X(mid),cy,Math.max(1,rad*scale),0,Math.PI*2);c.strokeStyle=pale;c.lineWidth=2.3;c.stroke();
      line([[X(v.x),cy-v.t*scale],[X(v.y),cy+v.t*scale]],apricot,1.5);
      for(const [n,t] of [[v.x,v.t],[v.y,-v.t]]){c.beginPath();c.arc(X(n),cy-t*scale,3.5,0,Math.PI*2);c.fillStyle=apricot;c.fill();}
      label("Normal and shear stress (MPa)",l,h-12);
    }else{
      const base=h-38,top=24,X=n=>l+(r-l)*(n-2)/18,Y=n=>base-(base-top)*n/100,E=n=>100*(1-n**(1-v.g));
      line([[l,top],[l,base],[r,base]],soft);for(const n of [0,50,100])label(n+"%",l-4,Y(n)+4,soft,"right");
      const pts=[];for(let n=2;n<=20.01;n+=.15)pts.push([X(n),Y(E(n))]);line(pts,pale,2.5);
      const x=X(v.r),y=Y(E(v.r));line([[x,base],[x,y],[l,y]],"#739a82");c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fillStyle=apricot;c.fill();
      label("2",l,base+14);label("20",r,base+14,soft,"right");label("Compression ratio",(l+r)/2,h-11,soft,"center");
    }
  }
  return {markup,update,tools,results};
})();


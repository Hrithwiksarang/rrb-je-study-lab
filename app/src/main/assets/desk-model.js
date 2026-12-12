"use strict";
window.Desk = (() => {
  const sections = {
    technical: {name:"Technical abilities", count:100}, awareness:{name:"General awareness", count:15},
    science:{name:"Physics & chemistry", count:15}, computers:{name:"Computer basics", count:10},
    environment:{name:"Environment", count:10}
  };
  const cards = [
    ["shear","strength_of_materials","How are distributed load, shear force and bending moment related?","Load, shear and moment",String.raw`\frac{dV}{dx}=-w,\qquad\frac{dM}{dx}=V`,"For downward positive load intensity, increasing load reduces the shear slope. At a smooth interior extremum of moment, V = 0."],
    ["flexure","strength_of_materials","What is the elastic bending relation for a slender beam?","Flexure equation",String.raw`\frac{M}{I}=\frac{\sigma}{y}=\frac{E}{R}`,"For elastic pure bending about a principal axis. The maximum stress magnitude is M/Z, where Z = I/ymax."],
    ["torsion","strength_of_materials","What relates torque, shear stress and twist in an elastic circular shaft?","Torsion equation",String.raw`\frac{T}{J}=\frac{\tau}{r}=\frac{G\theta}{L}`,"Use radians for twist. The usual relation assumes a uniform circular shaft in elastic torsion."],
    ["euler","strength_of_materials","What is the elastic buckling load of a slender column?","Euler buckling",String.raw`P_{cr}=\frac{\pi^2 E I_{\min}}{L_e^2}`,"For ideal pinned ends Le = L. For two fixed ends Le = L/2."],
    ["viscosity","fluid_mechanics","How is shear stress related to velocity gradient in a Newtonian fluid?","Newtonian viscosity",String.raw`\tau=\mu\frac{du}{dy}`,"Dynamic viscosity μ has SI units Pa·s. The gradient is normal to the direction of flow."],
    ["bernoulli","fluid_mechanics","Which three heads sum to a constant in Bernoulli’s equation?","Bernoulli head",String.raw`\frac{p}{\rho g}+\frac{v^2}{2g}+z=\text{constant}`,"Use along a streamline for steady incompressible inviscid flow, with gravity and no added or removed work."],
    ["otto","thermal_engineering","How do compression ratio and specific heat ratio set ideal Otto efficiency?","Otto cycle",String.raw`\eta=1-\frac{1}{r^{\gamma-1}}`,"For the cold-air-standard Otto cycle. At r = 8 and γ = 1.4, efficiency is about 56.5%."],
    ["radiation","thermal_engineering","How does blackbody emissive power depend on absolute temperature?","Stefan–Boltzmann law",String.raw`E_b=\sigma T^4`,"Use kelvin. Doubling the absolute temperature increases blackbody emissive power sixteenfold."],
    ["eoq","industrial_management","What order quantity minimises ordering and holding costs in the basic EOQ model?","Economic order quantity",String.raw`Q^*=\sqrt{\frac{2DS}{H}}`,"D is annual demand, S is ordering cost per order, and H is annual holding cost per unit."],
    ["taylor","machining","Which expression links cutting speed and tool life under fixed cutting conditions?","Taylor tool life",String.raw`V T^n=C`,"Use the same speed and time units as the constants. A higher speed reduces tool life."],
    ["wire","metrology","What is the best wire diameter for a symmetric V-thread of half-angle θ?","Three-wire method",String.raw`d_{best}=\frac{p}{2\cos\theta}`,"For a 60° metric thread, θ = 30° and dbest ≈ 0.57735p."],
    ["weld-heat","welding","How much electrical heat is generated during resistance welding at constant current and resistance?","Resistance welding heat",String.raw`Q=I^2 R t`,"Use amperes, ohms and seconds for joules. Doubling current gives four times the heat at fixed R and t."],
    ["reynolds","fluid_mechanics","What is the Reynolds number for flow in a circular pipe?","Reynolds number",String.raw`\mathrm{Re}=\frac{\rho v D}{\mu}`,"Use the mean velocity and internal diameter. Re is dimensionless."],
    ["motion","engineering_mechanics","How does displacement depend on time at constant acceleration?","Constant acceleration",String.raw`s=ut+\tfrac{1}{2}at^2`,"Choose one positive direction for displacement, initial velocity and acceleration."],
    ["friction","engineering_mechanics","What is the limiting static friction on a dry contact?","Limiting friction",String.raw`F_{\max}=\mu_s N`,"Before impending sliding, static friction adjusts in magnitude up to this limit."],
    ["grind","grinding_finishing","How do wheel diameter and rpm determine grinding-wheel peripheral speed?","Wheel speed",String.raw`v=\frac{\pi D N}{60}`,"With D in metres and N in revolutions per minute, v is in m/s."],
    ["strain","material_science","How is engineering strain calculated during a tensile test?","Engineering strain",String.raw`\varepsilon=\frac{L-L_0}{L_0}`,"Use the original gauge length in the denominator. Strain is dimensionless."],
    ["brinell","material_science","Which area is used in the Brinell hardness calculation?","Brinell indentation",String.raw`A=\frac{\pi D}{2}\left(D-\sqrt{D^2-d^2}\right)`,"Use the curved area of the spherical-cap indentation. D is the ball diameter and d is the measured impression diameter."],
    ["cut-speed","machining","How do you calculate cutting speed in turning from diameter in millimetres and rpm?","Turning speed",String.raw`V=\frac{\pi D N}{1000}`,"The result is metres per minute. D is the diameter at the cut."],
    ["pert","industrial_management","What weighted mean gives the PERT expected activity time?","PERT expected time",String.raw`t_e=\frac{a+4m+b}{6}`,"a, m and b are the optimistic, most likely and pessimistic durations."]
  ].map(([id,subject,prompt,title,tex,tip])=>({id,subject,prompt,title,tex,tip}));
  const subjects = window.STUDY_CONTENT.subjects;
  const subjectMap = new Map(subjects.map(s=>[s.id,s]));
  const pages = subjects.flatMap(s=>s.pages.map((p,i)=>({...p, subject:s.id, position:i})));
  const pageMap = new Map(pages.map(p=>[p.id,p]));
  const bank = [...window.TECHNICAL_BANK,...window.COMMON_BANK];
  const questionMap = new Map(bank.map(q=>[q.id,q]));
  const cardIds = new Set(cards.map(c=>c.id));
  const key = "rrb.study.desk.v2";
  const intervals = [1,3,7,14,30];
  const plain = o=>o && typeof o==="object" && !Array.isArray(o);
  function day(date=new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  }
  function plusDays(n, date=new Date()) { const d=new Date(date); d.setDate(d.getDate()+n); return day(d); }
  function validDay(value) {
    return typeof value==="string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && day(new Date(value+"T12:00:00"))===value;
  }
  function fresh() {return {version:2, settings:{goal:10,exam:""},read:[],notes:{},lastPage:"",cards:{},attempts:[],active:null};}
  function shuffled(array) {
    const out=[...array];
    for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  function fullPaper() {
    return Object.entries(sections).flatMap(([section,{count}])=>{
      const pool=bank.filter(q=>q.section===section);
      if(pool.length<count) throw Error("This section has too few questions for a full mock.");
      return shuffled(pool).slice(0,count).map(q=>q.id);
    });
  }
  function newSession(ids,title,minutes) {
    const now=Date.now();
    return {id:now.toString(36)+"-"+Math.random().toString(36).slice(2,9),title,ids:[...ids],answers:{},flags:[],index:0,started:now,ends:now+minutes*60000};
  }
  function stats(attempt,ids=attempt.ids) {
    const correct=ids.filter(id=>attempt.answers[id]===questionMap.get(id).key).length;
    const answered=ids.filter(id=>Number.isInteger(attempt.answers[id])).length;
    const wrong=answered-correct;
    return {total:ids.length,answered,correct,wrong,skipped:ids.length-answered,score:correct-wrong/3};
  }
  function mistakes(state) {
    const ids=new Set();
    for(const a of state.attempts) for(const id of a.ids) {
      if(!Number.isInteger(a.answers[id])) continue;
      if(a.answers[id]===questionMap.get(id).key) ids.delete(id); else ids.add(id);
    }
    return [...ids];
  }
  function dueCards(state,date=day()) {
    return cards.filter(c=>!state.cards[c.id] || state.cards[c.id].due<=date)
      .sort((a,b)=>(state.cards[a.id]?.due||"9999").localeCompare(state.cards[b.id]?.due||"9999"));
  }
  function review(state,id,remember,date=new Date()) {
    const box=remember?Math.min(4,(state.cards[id]?.box||0)+1):0;
    state.cards[id]={box,due:plusDays(intervals[box],date)};
    return intervals[box];
  }
  function checkSession(a,finished) {
    if(!plain(a) || typeof a.id!=="string" || !a.id || typeof a.title!=="string" || !Array.isArray(a.ids) || !a.ids.length ||
      a.ids.some(id=>!questionMap.has(id)) || new Set(a.ids).size!==a.ids.length || !plain(a.answers) ||
      Object.entries(a.answers).some(([id,v])=>!a.ids.includes(id)||!Number.isInteger(v)||v<0||v>3) ||
      !Number.isSafeInteger(a.started)||!Number.isSafeInteger(a.ends)||a.ends<=a.started ||
      !Number.isInteger(a.index)||a.index<0||a.index>=a.ids.length||!Array.isArray(a.flags)||a.flags.some(id=>!a.ids.includes(id)) ||
      (finished && (!Number.isSafeInteger(a.finished)||a.finished<a.started))) throw Error("The backup contains an invalid practice session.");
  }
  function validate(s) {
    if(!plain(s)||s.version!==2||!plain(s.settings)||!Number.isInteger(s.settings.goal)||s.settings.goal<1||s.settings.goal>150||
      !(s.settings.exam===""||validDay(s.settings.exam))||!Array.isArray(s.read)||s.read.some(id=>!pageMap.has(id))||
      !plain(s.notes)||Object.entries(s.notes).some(([id,v])=>!pageMap.has(id)||typeof v!=="string")||
      !(s.lastPage===""||pageMap.has(s.lastPage))||!plain(s.cards)||
      Object.entries(s.cards).some(([id,c])=>!cardIds.has(id)||!plain(c)||!Number.isInteger(c.box)||c.box<0||c.box>4||!validDay(c.due))||
      !Array.isArray(s.attempts)) throw Error("This file is missing valid Study Desk progress.");
    s.attempts.forEach(a=>checkSession(a,true));
    if(s.active!==null) checkSession(s.active,false);
    const ids=s.attempts.map(a=>a.id);
    if(new Set(ids).size!==ids.length || (s.active&&ids.includes(s.active.id))) throw Error("Duplicate session in backup.");
    s.read=[...new Set(s.read)]; return s;
  }
  function readLegacy(s,legacy) {
    if(!plain(legacy)||!Array.isArray(legacy.topics)||!Array.isArray(legacy.dailyLog)) throw Error("This file is not a Study Lab v1.9 backup.");
    const marked=Object.entries(plain(legacy.studyNotes)?legacy.studyNotes:{}).filter(([id,v])=>v&&pageMap.has(id)).map(([id])=>id);
    s.read=[...new Set([...s.read,...marked])];
    if(!s.settings.exam && validDay(legacy.plan?.targetDate))s.settings.exam=legacy.plan.targetDate;
    return marked.length;
  }
  function load() {
    try{
      const value=localStorage.getItem(key);
      if(value) return validate(JSON.parse(value));
      const s=fresh();
      const old=localStorage.getItem("rrb_je_cbt2_tracker_v1"); if(old) try{readLegacy(s,JSON.parse(old));}catch{}
      const completed=JSON.parse(localStorage.getItem("tutrix_completed_pages")||"[]");
      if(Array.isArray(completed))s.read=[...new Set([...s.read,...completed.filter(id=>pageMap.has(id))])];
      return s;
    }catch{return fresh();}
  }
  return {key,sections,subjects,subjectMap,pages,pageMap,cards,bank,questionMap,day,plusDays,validDay,stats,mistakes,dueCards,review,fullPaper,shuffled,newSession,validate,readLegacy,load};
})();


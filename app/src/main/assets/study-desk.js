"use strict";
(() => {
  const D=window.Desk, $=id=>document.getElementById(id), main=$("main"), dialog=$("dialog");
  const titles={desk:"Study desk",practice:"Practice room",library:"Chapter library",recall:"Revision queue",bench:"Engineering bench",history:"Results",tools:"Project tools"};
  const subjectIcons=["flame","waves","move","zap","atom","disc-3","workflow","cog","ruler","weight"];
  const areaIcons={technical:"wrench",awareness:"globe",science:"flask-conical",computers:"monitor",environment:"leaf"};
  let state=D.load(), route="desk", param="", revealed="", libraryQuery="", reviewFilter="all", pendingBackup=null, toastTimer;
  let persistenceError=false, currentSessionId="", searchTimer;
  const legacyPages=window.STUDY_CONTENT.questions.length;
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const icon=name=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
  const btn=(text,act,style="line",glyph="",value="")=>`<button type="button" class="btn ${style}" data-act="${act}" data-value="${esc(value)}">${glyph?icon(glyph):""}${esc(text)}</button>`;
  const link=(text,to,style="line",glyph="")=>`<a class="btn ${style}" href="#${to}">${glyph?icon(glyph):""}${esc(text)}</a>`;
  const subjectTitle=id=>D.subjectMap.get(id)?.title||D.sections[id]?.name||id;
  const subjectIcon=id=>subjectIcons[D.subjects.findIndex(s=>s.id===id)]||"book-open";
  const pageTitle=p=>p.title.replace(/^\d{2}[\s._-]+/,"");
  const dateFormat=(date,withYear=false)=>new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",...(withYear?{year:"numeric"}:{})}).format(new Date(date));
  const scoreText=n=>n.toFixed(2).replace(/\.00$/,"");
  const nice=(n,s)=>`${n} ${s}${n===1?"":"s"}`;
  const renderIcons=()=>window.lucide?.createIcons({attrs:{"aria-hidden":"true"}});
  function say(msg){const t=$("toast");t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3600);}
  function put(fn){
    let next=state;
    try{const raw=localStorage.getItem(D.key);if(raw)next=D.validate(JSON.parse(raw));}catch{}
    fn(next); state=next;
    try{localStorage.setItem(D.key,JSON.stringify(state));persistenceError=false;}
    catch{persistenceError=true;say("Device storage is unavailable. Export a backup to keep this session.");}
  }
  function go(path){if(location.hash==="#"+path)render();else location.hash=path;}
  function routeInfo(){
    const [section,value=""]=location.hash.slice(1).split("/");
    route=Object.hasOwn(titles,section)?section:"desk";
    try{param=decodeURIComponent(value);}catch{param="";}
  }
  function pageHead(title,description="",actions="",extra=""){
    return `<div class="page-head ${extra}"><div><h1>${esc(title)}</h1>${description?`<p>${esc(description)}</p>`:""}</div>${actions?`<div class="head-actions">${actions}</div>`:""}</div>`;
  }
  function row(to,ico,title,sub,tone=0){
    return `<a class="listrow" href="#${to}"><span class="tile-icon tone-${tone}">${icon(ico)}</span><span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>${icon("chevron-right")}</a>`;
  }
  function countToday(){return state.attempts.filter(a=>D.day(new Date(a.finished))===D.day()).reduce((n,a)=>n+D.stats(a).answered,0);}
  function summary(){
    let answered=0,correct=0;
    for(const a of state.attempts){const stats=D.stats(a);answered+=stats.answered;correct+=stats.correct;}
    return {answered,correct,accuracy:answered?Math.round(100*correct/answered)+"%":"—"};
  }
  function metric(label,value,tail,glyph){return `<div class="metric"><small>${label}</small><strong>${value}<span>${tail}</span></strong>${icon(glyph)}</div>`;}
  function fullHero(){
    const active=state.active;
    return `<section class="hero"><div class="hero-copy"><div class="eyebrow">${icon(active?"pause-circle":"timer")}${active?"Session in progress":"Exam simulator"}</div><h2>${active?"Resume your paper":"CBT 2 full mock"}</h2><p>${active?esc(active.title):"Practise all five sections in one timed paper."}</p><div class="hero-tags"><span>${icon("list-checks")}${active?active.ids.length:150} questions</span><span>${icon("clock-3")}${active?Math.round((active.ends-active.started)/60000):120} min</span><span>${icon("circle-minus")}−⅓ marking</span></div>${active?link("Resume session","practice/run","mint","arrow-right"):btn("Start full mock","full","mint","arrow-right")}</div><figure class="blueprint"><img src="lathe-plate.png" alt="Line drawing of a centre lathe from the machining notebook"><figcaption>Centre lathe · Machining</figcaption></figure></section>`;
  }
  function modules(list){
    return `<div class="subject-grid">${list.map(s=>{const reviewed=s.pages.filter(p=>state.read.includes(p.id)).length,idx=D.subjects.indexOf(s);return `<a class="module" href="#library/${esc(s.id)}"><span class="tile-icon tone-${idx%4}">${icon(subjectIcon(s.id))}</span><span><strong>${esc(s.title)}</strong><small>${s.pages.length} chapters · ${reviewed?reviewed+" reviewed":s.strategy.questions+" PYQs"}</small></span>${icon("chevron-right")}</a>`;}).join("")}</div>`;
  }
  function desk(){
    const mistakes=D.mistakes(state).length,due=D.dueCards(state).length,dayCount=countToday(),goal=state.settings.goal;
    const p=D.pageMap.get(state.lastPage)||D.pages.find(p=>!state.read.includes(p.id))||D.pages[0];
    const exam=state.settings.exam;
    const dayDelta=exam?Math.round((new Date(exam+"T12:00:00")-new Date(D.day()+"T12:00:00"))/86400000):0;
    const settingLabel=exam?(dayDelta<0?"Set next exam":dayDelta===0?"Exam day":`${nice(dayDelta,"day")} to exam`):"Set study goal";
    return pageHead("Study desk","Mechanical & Allied Engineering",btn(settingLabel,"settings","line","calendar-days"))+fullHero()+
      `<div class="metric-strip">${metric("Chapters reviewed",state.read.length,"/ "+D.pages.length,"book-open-check")}${metric("Practice accuracy",summary().accuracy,"","crosshair")}${metric("Mistakes to revisit",mistakes,"","rotate-ccw")}</div>
      <div class="grid2"><section class="panel"><div class="panel-top"><h2>Today’s study plan</h2><span class="tag">${dateFormat(Date.now())}</span></div><div class="today-goal"><div class="progress-label"><span>Daily question goal</span><b class="goal-count">${dayCount} / ${goal}</b></div><div class="plan-track"><b style="width:${Math.min(100,dayCount*100/goal)}%"></b></div></div>
      <div>${row("practice/daily","list-checks",dayCount>=goal?"Extra practice":"Daily practice",dayCount>=goal?"Daily goal complete":`${nice(Math.min(goal-dayCount,25),"question")} in your next mixed set`,0)}${row("library/"+p.id,"book-open",state.lastPage?"Continue reading":"Open your first chapter",pageTitle(p),1)}</div></section>
      <section class="panel tinted"><div class="panel-top"><h2>Formula recall</h2><span class="tile-icon">${icon("layers-3")}</span></div><div class="queue-number">${due} <span>${due===1?"card":"cards"} ready</span></div><p class="small-text">${due?"Recall the equation, then reveal it. Your rating sets the next review date.":"You’ve reviewed every due card. New reviews appear on their scheduled date."}</p><div class="row-actions" style="margin-top:16px">${link("Open revision queue","recall","green","arrow-right")}</div></section></div>
      <div class="section-title"><h2>Chapter library</h2>${link("All 10 subjects","library","quiet","arrow-up-right")}</div>${modules(D.subjects.slice(0,3))}`;
  }
  function fullSetup(){if(state.active){go("practice/run");return;}
    showDialog("Start a full mock?",`<p>Answer 100 technical questions and 50 common-section questions in 120 minutes. The timer continues if you leave the app.</p>${blueprint()}<div class="row-actions">${btn("Start 120-minute mock","begin-full","green","play")}${btn("Cancel","close")}</div>`);
  }
  function blueprint(){return `<div class="breakdown">${Object.values(D.sections).map(v=>`<div><span>${v.name}</span><b>${v.count}</b></div>`).join("")}</div>`;}
  function setup(){
    if(param==="run"&&state.active)return runner();
    const daily=param==="daily",poolSelected=D.subjectMap.has(param)||Object.hasOwn(D.sections,param)?param:"all";
    const count=daily?Math.max(1,Math.min(25,countToday()>=state.settings.goal?state.settings.goal:state.settings.goal-countToday())):10;
    const counts=[...new Set([5,10,25,50,count])].sort((a,b)=>a-b);
    const opts=(id,t)=>`<option value="${id}" ${id===poolSelected?"selected":""}>${esc(t)}</option>`;
    return pageHead("Practice room","Build a timed set or sit a full CBT 2 mock.")+
      (state.active?`<section class="callout spread"><span><b>In progress</b> · ${esc(state.active.title)}</span>${link("Resume","practice/run","green small","play")}</section>`:"")+
      `<div class="grid2"><section class="panel"><div class="panel-top"><h2>${daily?"Daily practice":"Build a practice set"}</h2>${icon("sliders-horizontal")}</div>
      <form id="practice-form" class="form-grid"><label class="field">Question pool<select id="pool"><option value="all">All five sections</option><optgroup label="Sections">${Object.entries(D.sections).map(([id,s])=>opts(id,s.name)).join("")}</optgroup><optgroup label="Technical subjects">${D.subjects.map(s=>opts(s.id,s.title)).join("")}</optgroup></select></label>
      <div class="field-row"><label class="field">Questions<select id="qty">${counts.map(n=>`<option value="${n}" ${n===count?"selected":""}>${n}</option>`).join("")}</select></label><label class="field">Time limit (minutes)<input type="number" id="minutes" min="1" max="300" required value="${Math.max(1,Math.ceil(count*.8))}"></label></div>
      <p id="pool-count" class="small-text"></p><div><button class="btn green" type="submit">${icon("play")}Start practice</button></div></form></section>
      <section class="panel tinted"><div class="panel-top"><h2>Full CBT 2 mock</h2><span class="tag">120 MIN</span></div>${blueprint()}<div class="row-actions" style="margin-top:15px">${btn("Start full mock","full","green","arrow-right")}</div></section></div>
      <section class="section-title"><h2>Question sources</h2></section><div class="panel"><p class="small-text">The full archive contains ${legacyPages} supplied technical PYQs. The new practice pool uses ${window.TECHNICAL_BANK.length} after screening for key cautions, conflicts, figure references and option layout. The ${window.COMMON_BANK.length} common-section questions are original practice items.</p><div class="row-actions" style="margin-top:9px"><a href="tracker.html#desk-pyqs" class="btn quiet">${icon("archive")}Browse all supplied PYQs</a></div></div>`;
  }
  function filteredPool(value){return value==="all"?D.bank:D.bank.filter(q=>q.section===value||q.subject===value);}
  function poolHint(){if(!$("pool"))return;const n=filteredPool($("pool").value).length, selected=Math.min(+$("qty").value,n);$("pool-count").textContent=`${nice(selected,"question")} will be drawn from ${n} eligible items. Correct +1, incorrect −⅓, skipped 0.`;}
  function mixedSet(n) {
    const ids=[],used=new Set();const counts=Object.entries(D.sections).map(([k,v])=>({k,n:Math.floor(n*v.count/150),r:n*v.count/150%1}));
    let extra=n-counts.reduce((s,v)=>s+v.n,0);
    for(const v of [...counts].sort((a,b)=>b.r-a.r))if(extra-->0)v.n++;
    for(const v of counts){for(const q of D.shuffled(filteredPool(v.k)).slice(0,v.n)){ids.push(q.id);used.add(q.id);}}
    if(ids.length<n)ids.push(...D.shuffled(D.bank.filter(q=>!used.has(q.id))).slice(0,n-ids.length).map(q=>q.id));
    return D.shuffled(ids);
  }
  function start(ids,title,minutes){
    if(!ids.length){say("There are no questions in this set yet.");return;}
    put(s=>{if(!s.active)s.active=D.newSession(ids,title,minutes);});
    closeDialog();go("practice/run");
  }
  function runner(){
    const a=state.active,q=D.questionMap.get(a.ids[a.index]),chosen=a.answers[q.id],marked=a.flags.includes(q.id);
    currentSessionId=a.id;
    const activeSec=D.sections[q.section].name;
    return pageHead(a.title,`${activeSec} · ${q.source}`,`<div id="timer" class="timer">${icon("timer")}<span>—</span></div>`,"read-head")+
      `<div class="run-grid"><section class="panel"><div class="q-head"><span class="eyebrow">Question ${a.index+1} of ${a.ids.length}</span><span class="tag">${esc(q.id)}</span></div><h2 class="question" tabindex="-1">${esc(q.title)}</h2><div class="options">${q.options.map((o,i)=>`<button class="option" data-act="answer" data-value="${i}" aria-pressed="${i===chosen}"><span class="letter">${"ABCD"[i]}</span><span>${esc(o)}</span></button>`).join("")}</div><div class="choice-tools">${btn(marked?"Flagged for review":"Flag for review","flag",marked?"line small":"quiet small","flag")}${Number.isInteger(chosen)?btn("Clear answer","clear","quiet small"):""}</div><div class="run-foot"><button class="btn line" data-act="prev" ${a.index===0?"disabled":""}>${icon("arrow-left")}Previous</button>${a.index<a.ids.length-1?btn("Next","next","green","arrow-right"):btn("Finish paper","finish","green","check")}</div></section>
      <aside class="panel"><div class="panel-top"><h2>Question palette</h2></div><p class="small-text">${Object.keys(a.answers).length} answered · ${a.flags.length} flagged</p><div class="palette" style="margin:10px 0">${a.ids.map((id,i)=>`<button data-act="jump" data-value="${i}" class="${a.answers[id]!==undefined?"answered":""} ${a.flags.includes(id)?"flagged":""} ${a.index===i?"current":""}" aria-label="Question ${i+1}${a.flags.includes(id)?", flagged":""}${a.answers[id]!==undefined?", answered":""}">${i+1}</button>`).join("")}</div>${btn("Finish paper","finish","line","check-check")}</aside></div>`;
  }
  function editActive(fn,act,value) {
    put(s=>{const a=s.active;if(a&&a.id===currentSessionId&&Date.now()<a.ends)fn(a);});
    if(expire())return;
    render();
    if(["next","prev","jump"].includes(act)){
      main.querySelector(".question")?.focus({preventScroll:true});
      window.scrollTo(0,0);
    }else{
      [...main.querySelectorAll("[data-act]")].find(button=>button.dataset.act===act&&(button.dataset.value||"")===value)?.focus({preventScroll:true});
    }
  }
  function finish(auto=false) {
    const id=state.active?.id;if(!id)return;let result=null;
    put(s=>{const a=s.active;if(!a||a.id!==id)return;const now=Date.now(), expired=auto||now>=a.ends;
      result={...a,finished:expired?a.ends:Math.max(a.started,now),expired};
      if(!s.attempts.some(x=>x.id===id))s.attempts.push(result);s.active=null;});
    closeDialog();reviewFilter="all";
    if(result){go("history/"+result.id);if(result.expired)say("Time is up. Your paper has been scored.");}
  }
  function expire(){if(state.active&&Date.now()>=state.active.ends){finish(true);return true;}return false;}
  function timer(){
    if(expire())return;const t=$("timer");if(!state.active||!t)return;
    const seconds=Math.max(0,Math.ceil((state.active.ends-Date.now())/1000));
    t.querySelector("span").textContent=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");t.classList.toggle("low",seconds<=60);
  }
  function results(){
    const a=state.attempts.find(s=>s.id===param);
    if(!a){
      const computed=summary();
      return pageHead("Results","Scores and answer reviews from your completed Study Desk sessions.")+
        `<div class="metric-strip">${metric("Completed papers",state.attempts.length,"","files")}${metric("Questions answered",computed.answered,"","list-checks")}${metric("Answer accuracy",computed.accuracy,"","crosshair")}</div><section class="panel"><div class="panel-top"><h2>Practice history</h2></div>${state.attempts.length?[...state.attempts].reverse().map(x=>{const st=D.stats(x);return row("history/"+x.id,"clipboard-check",x.title,`${dateFormat(x.finished,true)} · ${st.correct} correct · ${scoreText(st.score)} / ${st.total} marks`);}).join(""):`<p class="empty">Complete a practice set to see its score and review each answer.</p>${link("Open practice room","practice","green","arrow-right")}`}</section>`;
    }
    const st=D.stats(a),qs=a.ids.map(id=>D.questionMap.get(id));
    const visible=qs.filter(q=>reviewFilter==="all" || (reviewFilter==="wrong"?Number.isInteger(a.answers[q.id])&&a.answers[q.id]!==q.key:reviewFilter==="flag"?a.flags.includes(q.id):a.answers[q.id]===undefined));
    return `<a class="crumb-back" href="#history">${icon("arrow-left")}All results</a>`+pageHead(a.title,`${dateFormat(a.finished,true)} · ${a.expired?"Time limit reached":"Submitted"} · ${a.ids.length} questions`,link("Revision queue","recall/mistakes","line","layers-3"),"read-head")+
      `<div class="metric-strip">${metric("Net marks",scoreText(st.score),"/ "+st.total,"award")}${metric("Accuracy",st.answered?Math.round(100*st.correct/st.answered)+"%":"—","of answered","crosshair")}${metric("Skipped",st.skipped,"","circle-minus")}</div><div class="grid2"><section class="panel"><div class="panel-top"><h2>Section scores</h2></div><div class="breakdown">${Object.entries(D.sections).map(([id,s])=>{const group=qs.filter(q=>q.section===id).map(q=>q.id);if(!group.length)return "";return `<div><span>${s.name}</span><b>${scoreText(D.stats(a,group).score)} / ${group.length}</b></div>`;}).join("")}</div></section><section class="panel tinted"><h2>Marking breakdown</h2><div class="breakdown" style="margin-top:9px"><div><span>Correct · +1 each</span><b>${st.correct}</b></div><div><span>Incorrect · −⅓ each</span><b>${st.wrong}</b></div><div><span>Unanswered · 0 each</span><b>${st.skipped}</b></div></div></section></div>
      <div class="section-title"><h2>Answer review</h2></div><div class="panel"><div class="pills">${[["all","All"],["wrong","Incorrect"],["skip","Skipped"],["flag","Flagged"]].map(([id,t])=>`<button class="chip" data-act="review-filter" data-value="${id}" aria-pressed="${id===reviewFilter}">${t}</button>`).join("")}</div><div class="review-list">${visible.map(q=>{const pick=a.answers[q.id],status=pick===undefined?"Skipped":pick===q.key?"Correct":"Incorrect";return `<details class="review-item"><summary><span class="pill ${status==="Incorrect"?"rose":status==="Skipped"?"warm":""}">${status}</span> ${esc(q.title)}</summary><p><b>Your answer</b> · ${pick===undefined?"Skipped":esc(q.options[pick])}</p><p class="positive"><b>Correct answer</b> · ${esc(q.options[q.key])}</p><p class="muted">${q.section==="technical"?"Supplied key · ":""}${esc(q.note)}</p><small class="muted">${esc(q.source)} · ${esc(q.id)}</small></details>`;}).join("")||`<p class="empty">No questions match this filter.</p>`}</div></div>`;
  }
  const searchIndex=D.pages.map(p=>({page:p,text:(subjectTitle(p.subject)+" "+p.title+" "+p.html.replace(/<[^>]+>/g," ")).toLowerCase()}));
  function searchResults(query){
    if(!query.trim())return modules(D.subjects);
    const words=query.trim().toLowerCase().split(/\s+/);
    const matches=searchIndex.filter(x=>words.every(s=>x.text.includes(s)));
    matches.sort((a,b)=>Number(words.some(w=>b.page.title.toLowerCase().includes(w)))-Number(words.some(w=>a.page.title.toLowerCase().includes(w))));
    return `<div class="panel"><div class="panel-top"><h2>Matching chapters</h2><span class="tag">${matches.length}</span></div>${matches.map(({page:p})=>row("library/"+p.id,subjectIcon(p.subject),pageTitle(p),subjectTitle(p.subject))).join("")||'<p class="empty">Try a different topic, subject, or formula name.</p>'}</div>`;
  }
  function library(){
    const s=D.subjectMap.get(param),p=D.pageMap.get(param);
    if(p){const sub=D.subjectMap.get(p.subject),isRead=state.read.includes(p.id),next=sub.pages[p.position+1],prev=sub.pages[p.position-1];
      if(state.lastPage!==p.id)put(st=>st.lastPage=p.id);
      return `<a class="crumb-back" href="#library/${sub.id}">${icon("arrow-left")}${esc(sub.title)}</a>`+pageHead(pageTitle(p),`Chapter ${p.position+1} of ${sub.pages.length} · ${sub.title}`,btn(isRead?"Reviewed · undo":"Mark reviewed","mark-read",isRead?"line":"green","book-open-check",p.id),"read-head")+
        `<article id="chapter" class="panel reader">${p.html}</article><div class="panel note-footer"><label class="field" for="chapter-note">My chapter note<textarea id="chapter-note" maxlength="18000" placeholder="Write a formula, doubt, or exam trap…">${esc(state.notes[p.id]||"")}</textarea></label><div class="spread">${btn("Save note","save-note","green","save",p.id)}${link("Practise this subject","practice/"+sub.id,"quiet","list-checks")}</div></div><div class="run-foot">${prev?link("Previous chapter","library/"+prev.id,"line","arrow-left"):"<span></span>"}${next?link("Next chapter","library/"+next.id,"line","arrow-right"):link("Back to subject","library/"+sub.id,"line","library")}</div>`;
    }
    if(s)return `<a class="crumb-back" href="#library">${icon("arrow-left")}All subjects</a>`+pageHead(s.title,`${s.pages.length} chapters · ${s.strategy.questions} questions in the supplied archive`,link("Practise subject","practice/"+s.id,"green","list-checks"),"read-head")+`<section class="panel"><div class="panel-top"><h2>Chapters</h2><span class="tag">${s.pages.filter(p=>state.read.includes(p.id)).length} reviewed</span></div>${s.pages.map((item,i)=>row("library/"+item.id,state.read.includes(item.id)?"book-open-check":"book-open",pageTitle(item),`Chapter ${i+1}${state.read.includes(item.id)?" · Reviewed":""}`)).join("")}</section>`;
    return pageHead("Chapter library",`${D.pages.length} note sections across ${D.subjects.length} technical subjects.`)+
      `<label class="searchbox">${icon("search")}<input id="library-search" type="search" placeholder="Search chapter titles and notes" aria-label="Search chapter titles and notes" value="${esc(libraryQuery)}"></label><div id="search-results">${searchResults(libraryQuery)}</div>`;
  }
  function revision(){
    const missed=D.mistakes(state),due=D.dueCards(state),isMistake=param==="mistakes";
    const nav=`<div class="pills"><a href="#recall" class="chip ${!isMistake?"on":""}">${icon("layers-3")}Formula cards · ${due.length}</a><a href="#recall/mistakes" class="chip ${isMistake?"on":""}">${icon("rotate-ccw")}Mistakes · ${missed.length}</a></div>`;
    const title=pageHead("Revision queue","Review a formula from memory or revisit questions you missed.")+nav;
    if(isMistake)return title+`<section class="panel"><div class="panel-top"><h2>Mistakes to revisit</h2>${missed.length?btn("Retry mistakes","retry","green","play"):""}</div>${missed.length?`<p class="small-text">A correct answer on a later attempt clears the question from this queue.</p>${missed.map(id=>{const q=D.questionMap.get(id);return `<div class="review-item"><span class="num-label">${esc(subjectTitle(q.subject))}</span><p>${esc(q.title)}</p></div>`;}).join("")}`:`<p class="empty">Incorrect answers from completed papers appear here.</p>${link("Start practice","practice","green","arrow-right")}`}</section>`;
    const c=due[0],known=Object.keys(state.cards).length;
    return title+`<div class="grid2"><section class="formulacard">${c?`<div class="spread"><span class="eyebrow">${esc(subjectTitle(c.subject))}</span><span class="tag">${state.cards[c.id]?"Due":"New"}</span></div><h2>${esc(c.prompt)}</h2>${revealed===c.id?`<div class="formula-math" id="formula"></div><p>${esc(c.tip)}</p><div class="row-actions">${btn("Again · 1 day","grade-again","line","rotate-ccw",c.id)}${btn("Remembered · "+[1,3,7,14,30][Math.min(4,(state.cards[c.id]?.box||0)+1)]+" days","grade-good","green","check",c.id)}</div>`:btn("Reveal formula","reveal","green","eye",c.id)}`:`<span class="eyebrow">Review complete</span><h2>All caught up.</h2><p>Your next review is due ${esc(Object.values(state.cards).map(x=>x.due).sort()[0]||"after your first card")}.</p>${link("Open practice room","practice","green","arrow-right")}`}</section><section class="panel"><div class="panel-top"><h2>Recall schedule</h2></div><div class="breakdown"><div><span>Cards in the deck</span><b>${D.cards.length}</b></div><div><span>New</span><b>${D.cards.length-known}</b></div><div><span>Due for another look</span><b>${due.filter(c=>state.cards[c.id]).length}</b></div></div><p class="hint">A missed recall returns tomorrow. Remembered cards come back after 3, 7, 14, then 30 days.</p></section></div>`;
  }
  function projectTools(){
    return pageHead("Project tools","Open the original workspaces and their supplied reference files.")+
      `<div class="grid2"><section class="panel"><div class="panel-top"><h2>Original workspaces</h2></div>${externalRow("tracker.html","layout-list","Syllabus & mock tracker","Syllabus, daily log, custom YAML/JSON banks and the full PYQ archive")}${externalRow("tutrix.html","notebook-pen","Tutrix studio","Annotated book, scratchpad, notebook and formula sheets")}</section>
      <section class="panel"><div class="panel-top"><h2>Source documents</h2></div>${[["topicwise-500-pyqs.pdf","Topic-wise 500 PYQs"],["strategic-analysis.pdf","Strategic analysis"],["answer-key-verified.md","Primary supplied key"],["answer-key-cross-check.md","Cross-check key"]].map(([file,title])=>`<a href="reference/${file}" download="${file}" data-ref="${file}" class="listrow"><span class="tile-icon">${icon("file-down")}</span><span><strong>${title}</strong><small>Save ${file.endsWith("pdf")?"PDF":"Markdown"}</small></span>${icon("download")}</a>`).join("")}</section></div>`;
  }
  function externalRow(url,ico,title,sub){return `<a class="listrow" href="${url}"><span class="tile-icon">${icon(ico)}</span><span><strong>${title}</strong><small>${sub}</small></span>${icon("arrow-up-right")}</a>`;}
  function closeMenu(){const rail=$("rail");rail.classList.remove("open");document.querySelector(".scrim").hidden=true;document.querySelector(".menu-button").setAttribute("aria-expanded","false");}
  function render(){
    routeInfo();if(expire())return;
    $("crumb").textContent=titles[route];document.title=titles[route]+" · Study Lab";
    document.querySelectorAll(".rail a[href^='#']").forEach(a=>{if(a.getAttribute("href")==="#"+route)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
    const mode=Object.hasOwn(EngineeringBench.tools,param)?param:"beam";
    const views={desk,practice:setup,library,recall:revision,history:results,tools:projectTools,bench:()=>pageHead("Engineering bench","Change the inputs and read the response of each mechanical model.")+EngineeringBench.markup(mode)};
    main.innerHTML=(persistenceError?'<div class="callout">Device storage is unavailable. Export a backup before closing.</div>':"")+views[route]();
    if(route==="bench")EngineeringBench.update(mode);
    if(route==="library")window.renderStudyMath($("chapter"));
    if($("formula")){const c=D.cards.find(c=>c.id===revealed);if(c)window.katex.render(c.tex,$("formula"),{displayMode:true,throwOnError:false});}
    if(route==="practice"){poolHint();timer();}
    renderIcons();
  }
  function showDialog(title,body){dialog.innerHTML=`<div class="dialog-body"><div class="spread"><h2 id="dialog-title">${esc(title)}</h2><button class="icon" data-act="close" aria-label="Close dialog">${icon("x")}</button></div>${body}</div>`;if(!dialog.open)dialog.showModal();renderIcons();}
  function closeDialog(){if(dialog.open)dialog.close();}
  function settings(){
    showDialog("Settings & backup",`<form id="settings-form" class="form-grid"><label class="field">Daily question goal<input id="goal" type="number" value="${state.settings.goal}" min="1" max="150" required></label><label class="field">Exam date (optional)<input id="exam-date" type="date" value="${esc(state.settings.exam)}"></label><div><button class="btn green" type="submit">${icon("check")}Save settings</button></div></form><hr><h3>Study Desk backup</h3><p>Export your attempts, active timer, formula schedule, chapter notes and reading progress. You can also import reviewed chapters and the target date from a v1.9 backup.</p><div class="row-actions">${btn("Export JSON","export","line","download")}${btn("Import JSON","import","line","upload")}</div>`);
  }
  function exportBackup(){
    const text=JSON.stringify({format:"rrb-je-study-desk",version:2,saved:new Date().toISOString(),desk:state},null,2),name=`RRB-JE-Study-Desk-${D.day()}.json`;
    if(window.AndroidDownloads?.saveTextFile){window.AndroidDownloads.saveTextFile(name,"application/json",text);return;}
    const u=URL.createObjectURL(new Blob([text],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
  }
  async function loadFile(file){
    pendingBackup=null;
    try{
      if(!file||file.size>16*1024*1024)throw Error("Choose a JSON backup under 16 MB.");
      const obj=JSON.parse(await file.text());
      if(obj?.format==="rrb-je-study-desk"&&obj.version===2){pendingBackup={kind:"new",data:D.validate(obj.desk)};showDialog("Restore this backup?",`<p>This replaces Study Desk progress on this device with ${nice(obj.desk.attempts.length,"completed paper")} and ${nice(obj.desk.read.length,"reviewed chapter")} from the file.</p><div class="row-actions">${btn("Restore backup","restore","green","upload")}${btn("Cancel","close")}</div>`);}
      else{const preview=D.load();const count=D.readLegacy(preview,obj);pendingBackup={kind:"legacy",data:obj};showDialog("Import v1.9 progress?",`<p>Merge ${nice(count,"reviewed chapter")} and use the target date if your Study Desk date is empty. Use the original tracker for the full v1.9 backup.</p><div class="row-actions">${btn("Merge progress","restore","green","upload")}${btn("Cancel","close")}</div>`);}
    }catch(e){pendingBackup=null;showDialog("Couldn’t import backup",`<p>${esc(e instanceof SyntaxError?"The selected file does not contain valid JSON.":e.message)}</p>${btn("Close","close","line")}`);}
  }
  function handleAction(act,value){
    if(act==="menu"){if($("rail").classList.contains("open"))closeMenu();else{$("rail").classList.add("open");document.querySelector(".scrim").hidden=false;document.querySelector(".menu-button").setAttribute("aria-expanded","true");}return;}
    if(act==="close"){pendingBackup=null;closeDialog();return;}
    if(act==="settings"){closeMenu();settings();return;}
    if(act==="full"){fullSetup();return;}
    if(act==="begin-full"){start(D.fullPaper(),"Full CBT 2 mock",120);return;}
    if(act==="finish"){if(!state.active)return;const st=D.stats(state.active);showDialog("Finish this paper?",`<p>You have answered ${st.answered} of ${st.total} questions. ${st.skipped} will score zero. Your answers will be final.</p><div class="row-actions">${btn("Submit paper","submit-paper","green","check")}${btn("Keep working","close")}</div>`);return;}
    if(act==="submit-paper"){finish();return;}
    if(["answer","next","prev","jump","flag","clear"].includes(act)){
      editActive(a=>{const id=a.ids[a.index];
        if(act==="answer")a.answers[id]=Number(value);
        if(act==="clear")delete a.answers[id];
        if(act==="flag")a.flags=a.flags.includes(id)?a.flags.filter(q=>q!==id):[...a.flags,id];
        if(act==="next")a.index=Math.min(a.ids.length-1,a.index+1);
        if(act==="prev")a.index=Math.max(0,a.index-1);
        if(act==="jump")a.index=Number(value);
      },act,value);return;
    }
    if(act==="review-filter"){reviewFilter=value;render();return;}
    if(act==="mark-read"){put(s=>s.read=s.read.includes(value)?s.read.filter(v=>v!==value):[...s.read,value]);const note=$("chapter-note")?.value;render();if(note!==undefined&&$("chapter-note"))$("chapter-note").value=note;return;}
    if(act==="save-note"){const note=$("chapter-note").value.trim();put(s=>{if(note)s.notes[value]=note;else delete s.notes[value];});say("Chapter note saved.");return;}
    if(act==="reveal"){revealed=value;render();return;}
    if(act==="grade-good"||act==="grade-again"){let days;put(s=>{if(D.dueCards(s).some(c=>c.id===value))days=D.review(s,value,act==="grade-good");});revealed="";render();if(days)say(`Next review in ${nice(days,"day")}.`);return;}
    if(act==="retry"){const ids=D.shuffled(D.mistakes(state));if(state.active){go("practice/run");say("Resume your current paper first.");}else start(ids,"Mistake retry",Math.max(1,Math.ceil(ids.length*.8)));return;}
    if(act==="export"){exportBackup();return;}
    if(act==="import"){$("backup-file").value="";$("backup-file").click();return;}
    if(act==="restore"&&pendingBackup){const b=pendingBackup;pendingBackup=null;if(b.kind==="new")put(s=>Object.assign(s,b.data));else put(s=>D.readLegacy(s,b.data));closeDialog();revealed="";go("desk");say("Progress imported.");}
  }
  document.addEventListener("click",e=>{const a=e.target.closest("[data-act]");if(a){handleAction(a.dataset.act,a.dataset.value||"");return;}
    const ref=e.target.closest("[data-ref]");if(ref&&window.AndroidDownloads?.saveReference){e.preventDefault();window.AndroidDownloads.saveReference(ref.dataset.ref);}
  });
  document.addEventListener("submit",e=>{
    if(e.target.id==="settings-form"){e.preventDefault();const goal=+$("goal").value,exam=$("exam-date").value;if(goal<1||goal>150||!Number.isInteger(goal)||(exam&&!D.validDay(exam)))return;put(s=>s.settings={goal,exam});closeDialog();render();say("Study settings saved.");}
    if(e.target.id==="practice-form"){e.preventDefault();if(state.active){go("practice/run");say("Resuming your current paper.");return;}
      const filter=$("pool").value,n=+$("qty").value,m=+$("minutes").value;if(!Number.isInteger(m)||m<1||m>300)return;
      const ids=filter==="all"?mixedSet(n):D.shuffled(filteredPool(filter)).slice(0,n).map(q=>q.id);
      const title=filter==="all"?(param==="daily"?"Daily practice":"Mixed practice"):subjectTitle(filter)+" practice";
      start(ids,title,m);
    }
  });
  document.addEventListener("change",e=>{if(e.target.id==="backup-file"&&e.target.files[0])loadFile(e.target.files[0]);if(e.target.id==="pool"||e.target.id==="qty"){if(e.target.id==="qty")$("minutes").value=Math.max(1,Math.ceil((+$("qty").value)*.8));poolHint();}});
  document.addEventListener("input",e=>{if(e.target.id==="library-search"){libraryQuery=e.target.value;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{const out=$("search-results");if(out){out.innerHTML=searchResults(libraryQuery);renderIcons();}},90);}
    if(e.target.dataset.slider)EngineeringBench.update(Object.hasOwn(EngineeringBench.tools,param)?param:"beam");});
  window.addEventListener("resize",()=>{if(route==="bench")EngineeringBench.update(Object.hasOwn(EngineeringBench.tools,param)?param:"beam");});
  window.addEventListener("hashchange",()=>{closeMenu();closeDialog();revealed="";reviewFilter="all";render();window.scrollTo(0,0);main.focus({preventScroll:true});});
  window.addEventListener("storage",e=>{if(e.key===D.key){state=D.load();render();}});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)timer();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu();});
  $("today-date").textContent=new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"}).format(new Date());
  render();setInterval(timer,1000);
})();


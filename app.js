(function(){
"use strict";
var MOL={semaglutide:{label:"Semaglutide",brands:"Ozempic, Rybelsus, Wegovy",color:"var(--sema)"},
  tirzepatide:{label:"Tirzepatide",brands:"Mounjaro, Zepbound",color:"var(--tz)"},
  dulaglutide:{label:"Dulaglutide",brands:"Trulicity",color:"var(--dula)"},
  liraglutide:{label:"Liraglutide",brands:"Victoza, generics",color:"var(--lira)",light:true},
  exenatide:{label:"Exenatide",brands:"Byetta, Bydureon",color:"var(--exen)",light:true},
  other:{label:"Other",brands:"lixisenatide, albiglutide",color:"var(--other)"}};
var ORDER=["semaglutide","tirzepatide","dulaglutide","liraglutide","exenatide","other"];
var SPEC=["Primary care physician","Nurse practitioner","Physician assistant","Endocrinology","Cardiology","Nephrology","Other"];
var ST={"Alabama":"AL","Alaska":"AK","Arizona":"AZ","Arkansas":"AR","California":"CA","Colorado":"CO","Connecticut":"CT","Delaware":"DE","District of Columbia":"DC","Florida":"FL","Georgia":"GA","Hawaii":"HI","Idaho":"ID","Illinois":"IL","Indiana":"IN","Iowa":"IA","Kansas":"KS","Kentucky":"KY","Louisiana":"LA","Maine":"ME","Maryland":"MD","Massachusetts":"MA","Michigan":"MI","Minnesota":"MN","Mississippi":"MS","Missouri":"MO","Montana":"MT","Nebraska":"NE","Nevada":"NV","New Hampshire":"NH","New Jersey":"NJ","New Mexico":"NM","New York":"NY","North Carolina":"NC","North Dakota":"ND","Ohio":"OH","Oklahoma":"OK","Oregon":"OR","Pennsylvania":"PA","Rhode Island":"RI","South Carolina":"SC","South Dakota":"SD","Tennessee":"TN","Texas":"TX","Utah":"UT","Vermont":"VT","Virginia":"VA","Washington":"WA","West Virginia":"WV","Wisconsin":"WI","Wyoming":"WY"};
var GRID={AK:[0,0],ME:[10,0],VT:[9,1],NH:[10,1],WA:[0,2],ID:[1,2],MT:[2,2],ND:[3,2],MN:[4,2],IL:[5,2],WI:[6,2],MI:[7,2],NY:[8,2],RI:[9,2],MA:[10,2],
  OR:[0,3],NV:[1,3],WY:[2,3],SD:[3,3],IA:[4,3],IN:[5,3],OH:[6,3],PA:[7,3],NJ:[8,3],CT:[9,3],
  CA:[0,4],UT:[1,4],CO:[2,4],NE:[3,4],MO:[4,4],KY:[5,4],WV:[6,4],VA:[7,4],MD:[8,4],DE:[9,4],
  AZ:[1,5],NM:[2,5],KS:[3,5],AR:[4,5],TN:[5,5],NC:[6,5],SC:[7,5],DC:[8,5],
  OK:[3,6],LA:[4,6],MS:[5,6],AL:[6,6],GA:[7,6],HI:[0,7],TX:[3,7],FL:[8,7]};
var $=function(id){return document.getElementById(id);};
var tip=$("tip");
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function num(n){return Math.round(n).toLocaleString("en-US");}
function big(n){var a=Math.abs(n);if(a>=1e9)return (n/1e9).toFixed(a>=1e10?1:2)+"B";if(a>=1e6)return (n/1e6).toFixed(a>=1e7?1:2)+"M";if(a>=1e3)return (n/1e3).toFixed(a>=1e4?0:1)+"K";return num(n);}
function pct(x,d){return (x*100).toFixed(d==null?1:d)+"%";}
function showTip(e,html){tip.innerHTML=html;tip.hidden=false;var x=(e.clientX||0)+14,y=(e.clientY||0)+14;var w=tip.offsetWidth,h=tip.offsetHeight;if(x+w>innerWidth-8)x=Math.max(8,(e.clientX||0)-w-14);if(y+h>innerHeight-8)y=Math.max(8,(e.clientY||0)-h-14);tip.style.left=x+"px";tip.style.top=y+"px";}
function hideTip(){tip.hidden=true;}
function bindTips(root){root.querySelectorAll("[data-tip]").forEach(function(el){
  el.addEventListener("mousemove",function(e){showTip(e,el.getAttribute("data-tip"));});
  el.addEventListener("mouseleave",hideTip);
  el.addEventListener("focus",function(){var r=el.getBoundingClientRect();showTip({clientX:r.left+r.width/2,clientY:r.bottom},el.getAttribute("data-tip"));});
  el.addEventListener("blur",hideTip);
  el.addEventListener("click",function(e){showTip(e,el.getAttribute("data-tip"));setTimeout(hideTip,2600);});
});}
function table(cols,rows){var h="<table><thead><tr>"+cols.map(function(c){return "<th"+(c.n?' class="n"':"")+">"+esc(c.t)+"</th>";}).join("")+"</tr></thead><tbody>";
  rows.forEach(function(r){h+="<tr>"+r.map(function(v,i){return "<td"+(cols[i].n?' class="n"':"")+">"+v+"</td>";}).join("")+"</tr>";});return h+"</tbody></table>";}
function molKey(m){return MOL[m]&&m!=="other"?m:"other";}

fetch("data.json?"+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).then(init).catch(function(e){
  $("lede").innerHTML='<span class="err">The data file has not loaded ('+esc(e.message)+'). Try again in a few minutes.</span>';});

function init(D){
  var years=Object.keys(D.geo).map(Number).sort(), Y=D.latest_year, P=Y-1;
  // ---- national by year by molecule (complete)
  var nat={};
  years.forEach(function(y){var o={clms:0,cost:0,mol:{}};ORDER.forEach(function(m){o.mol[m]={clms:0,cost:0};});
    D.geo[y].national.forEach(function(r){var k=molKey(r.mol);o.mol[k].clms+=r.clms;o.mol[k].cost+=r.cost;o.clms+=r.clms;o.cost+=r.cost;});nat[y]=o;});
  var shown=ORDER.filter(function(m){return years.some(function(y){return nat[y].mol[m].clms>0;});});

  // ---- hero
  var f=years[0], sh=function(y,m){return nat[y].mol[m].clms/nat[y].clms;};
  $("lede").innerHTML="In "+Y+", Medicare Part D paid for <b>"+big(nat[Y].clms)+" GLP-1 prescriptions</b> costing <b>$"+big(nat[Y].cost)+"</b> before rebates. That is "+(nat[Y].clms/nat[f].clms).toFixed(1)+" times the "+f+" count. Semaglutide and tirzepatide together went from "+pct(sh(f,"semaglutide")+sh(f,"tirzepatide"),0)+" of claims to "+pct(sh(Y,"semaglutide")+sh(Y,"tirzepatide"),0)+".";
  $("stamp").textContent="Data: CMS Medicare Part D Prescribers files, "+f+" to "+Y+". Aggregates rebuilt "+D.generated_utc.slice(0,10)+" (UTC) by an automated job.";
  var s="";years.forEach(function(y){s+='<div class="strip-row"><span class="yr">'+y+'</span><div class="strip">';
    shown.forEach(function(m){var v=nat[y].mol[m].clms;if(v<=0)return;var w=v/nat[y].clms;
      s+='<div class="seg'+(MOL[m].light?" light":"")+'" tabindex="0" style="flex:'+w.toFixed(5)+' 1 0;background:'+MOL[m].color+'" data-tip="<b>'+MOL[m].label+", "+y+"</b>"+num(v)+" claims, "+pct(w)+' of the class">'+(w>.09?"<span>"+pct(w,0)+"</span>":"")+"</div>";});
    s+='</div><span class="tot">'+big(nat[y].clms)+"</span></div>";});
  $("strips").innerHTML=s;bindTips($("strips"));
  $("strips-legend").innerHTML=shown.map(function(m){return '<span><i class="sw" style="background:'+MOL[m].color+'"></i>'+MOL[m].label+' <span class="muted">('+MOL[m].brands+")</span></span>";}).join("");

  // ---- market lines
  (function(){var W=560,H=300,L=44,R=92,T=12,B=28,max=0,all=shown;
    var shown2=all.filter(function(m){return m!=="other";});
    shown2.forEach(function(m){years.forEach(function(y){max=Math.max(max,nat[y].mol[m].clms);});});
    var step=max>8e6?2e6:max>4e6?1e6:5e5, top=Math.ceil(max/step)*step;
    var x=function(i){return L+(W-L-R)*i/(years.length-1);}, yv=function(v){return T+(H-T-B)*(1-v/top);};
    var g='<svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="Line chart of yearly claims by molecule">';
    for(var v=0;v<=top;v+=step){g+='<line class="grid" x1="'+L+'" x2="'+(W-R)+'" y1="'+yv(v)+'" y2="'+yv(v)+'"/><text class="ax" x="'+(L-6)+'" y="'+(yv(v)+4)+'" text-anchor="end">'+(v/1e6)+"M</text>";}
    years.forEach(function(y,i){g+='<text class="ax" x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle">'+y+"</text>";});
    var ends=[];
    shown2.forEach(function(m){var pts=years.map(function(y,i){return [x(i),yv(nat[y].mol[m].clms)];});
      g+='<polyline fill="none" stroke="'+MOL[m].color+'" stroke-width="2" stroke-linejoin="round" points="'+pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1);}).join(" ")+'"/>';
      years.forEach(function(y,i){g+='<circle cx="'+pts[i][0].toFixed(1)+'" cy="'+pts[i][1].toFixed(1)+'" r="4.5" fill="'+MOL[m].color+'" stroke="#fff" stroke-width="2" tabindex="0" data-tip="<b>'+MOL[m].label+", "+y+"</b>"+num(nat[y].mol[m].clms)+' claims"/>';});
      ends.push({m:m,y:pts[pts.length-1][1]});});
    ends.sort(function(a,b){return a.y-b.y;});for(var i=1;i<ends.length;i++){if(ends[i].y-ends[i-1].y<14)ends[i].y=ends[i-1].y+14;}
    ends.forEach(function(e){g+='<text class="lab" x="'+(W-R+10)+'" y="'+(e.y+4)+'">'+MOL[e.m].label+"</text>";});
    $("lines").innerHTML=g+"</svg>";bindTips($("lines"));
    $("lines-table").innerHTML=table([{t:"Molecule"}].concat(years.map(function(y){return {t:String(y),n:1};})),shown.map(function(m){return [MOL[m].label].concat(years.map(function(y){return num(nat[y].mol[m].clms);}));}));
  })();
  // ---- brands table
  (function(){var rows=D.geo[Y].national.slice().sort(function(a,b){return b.clms-a.clms;});
    $("brand-h").textContent="Brands in "+Y;
    $("brands").innerHTML=table([{t:"Brand"},{t:"Claims",n:1},{t:"Cost",n:1},{t:"Per claim",n:1},{t:"Patients",n:1},{t:"Prescribers",n:1}],
      rows.map(function(r){return ['<i class="dot" style="background:'+MOL[molKey(r.mol)].color+'"></i>'+esc(r.brand),num(r.clms),"$"+big(r.cost),"$"+num(r.cost/r.clms),r.benes?num(r.benes):"n/a",r.prscrbrs?num(r.prscrbrs):"n/a"];}));
    $("brand-note").textContent="Patients and prescribers are counted per brand and cannot be added up, because one person can appear under several brands.";
    var tzY=nat[Y].mol.tirzepatide.clms,tzP=nat[P].mol.tirzepatide.clms,seY=nat[Y].mol.semaglutide.clms,seP=nat[P].mol.semaglutide.clms,duY=nat[Y].mol.dulaglutide.clms,duP=nat[P].mol.dulaglutide.clms;
    var li=[];
    li.push("<b>Tirzepatide</b> claims went from "+big(tzP)+" in "+P+" to "+big(tzY)+" in "+Y+", "+(tzP?(tzY/tzP).toFixed(1)+" times":"from zero")+".");
    li.push("<b>Semaglutide</b> "+(seY>=seP?"grew ":"fell ")+pct(Math.abs(seY/seP-1),0)+" over the same year and is still the largest molecule at "+pct(sh(Y,"semaglutide"),0)+" of claims.");
    li.push("<b>Dulaglutide</b> "+(duY>=duP?"grew ":"fell ")+pct(Math.abs(duY/duP-1),0)+" from "+P+" to "+Y+". It held "+pct(sh(f,"dulaglutide"),0)+" of claims in "+f+" and "+pct(sh(Y,"dulaglutide"),0)+" in "+Y+".");
    $("market-findings").innerHTML=li.map(function(t){return "<li>"+t+"</li>";}).join("");
  })();

  // ---- who writes
  var pyears=Object.keys(D.provider).map(Number).sort();
  function fillYears(sel,cb){sel.innerHTML=pyears.slice().reverse().map(function(y){return "<option>"+y+"</option>";}).join("");sel.addEventListener("change",function(){cb(+sel.value);});cb(Y);}
  function hbars(el,rows,opt){ // rows: {label, vals:[{v,color,tip}], text}
    var W=560,rowH=opt.rowH||44,L=opt.L||170,R=64,H=rows.length*rowH+8,max=opt.max||Math.max.apply(null,rows.map(function(r){return Math.max.apply(null,r.vals.map(function(a){return a.v;}));}));
    var g='<svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="'+esc(opt.aria||"Bar chart")+'">';
    rows.forEach(function(r,i){var y0=i*rowH+6,n=r.vals.length,bh=n>1?13:18;
      g+='<text class="lab" x="'+(L-10)+'" y="'+(y0+(n>1?17:13))+'" text-anchor="end">'+esc(r.label)+"</text>";
      r.vals.forEach(function(a,j){var w=Math.max(1,(W-L-R)*a.v/max),yy=y0+j*(bh+2);
        g+='<path d="M'+L+" "+yy+"h"+Math.max(0,w-4)+"a4 4 0 0 1 4 4v"+(bh-8)+"a4 4 0 0 1 -4 4h-"+Math.max(0,w-4)+'z" fill="'+a.color+'" tabindex="0" data-tip="'+a.tip+'"/>';
        g+='<text class="val" x="'+(L+w+6)+'" y="'+(yy+bh-2.5)+'">'+a.text+"</text>";});});
    el.innerHTML=g+"</svg>";bindTips(el);}
  function specYear(y){var p=D.provider[y],rows=SPEC.filter(function(k){return p.specialty[k];}).map(function(k){var s=p.specialty[k];return {k:k,n:s.n,clms:s.clms,sn:s.n/p.writers,sc:s.clms/p.clms};});
    hbars($("spec"),rows.map(function(r){return {label:r.k,vals:[
      {v:r.sn,color:"var(--ink-3)",text:pct(r.sn,0),tip:"<b>"+r.k+", "+y+"</b>"+num(r.n)+" listed prescribers, "+pct(r.sn)+" of all"},
      {v:r.sc,color:"var(--petrol)",text:pct(r.sc,0),tip:"<b>"+r.k+", "+y+"</b>"+num(r.clms)+" claims, "+pct(r.sc)+" of all"}]};}),{aria:"Share of prescribers and of claims by specialty, "+y});
    $("spec-table").innerHTML=table([{t:"Specialty"},{t:"Prescribers",n:1},{t:"Share",n:1},{t:"Claims",n:1},{t:"Share",n:1},{t:"Claims per prescriber",n:1}],rows.map(function(r){return [r.k,num(r.n),pct(r.sn),num(r.clms),pct(r.sc),num(r.clms/r.n)];}));
    $("who-cov").textContent=num(p.writers)+" listed prescribers. The file covers "+pct(p.coverage,0)+" of all "+y+" GLP-1 claims.";}
  fillYears($("who-year"),specYear);
  (function(){var W=560,H=250,L=44,R=120,T=12,B=28,ser=[["Nurse practitioner","var(--sema)"],["Physician assistant","var(--tz)"]],max=0;
    var val=function(y,k){var p=D.provider[y];return p.specialty[k]?p.specialty[k].clms/p.clms:0;};
    ser.forEach(function(s){pyears.forEach(function(y){max=Math.max(max,val(y,s[0]));});});var top=Math.ceil(max*20)/20;
    var x=function(i){return L+(W-L-R)*i/(pyears.length-1);},yv=function(v){return T+(H-T-B)*(1-v/top);};
    var g='<svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="Nurse practitioner and physician assistant share of claims by year">';
    for(var v=0;v<=top+1e-9;v+=.05){g+='<line class="grid" x1="'+L+'" x2="'+(W-R)+'" y1="'+yv(v)+'" y2="'+yv(v)+'"/><text class="ax" x="'+(L-6)+'" y="'+(yv(v)+4)+'" text-anchor="end">'+Math.round(v*100)+"%</text>";}
    pyears.forEach(function(y,i){g+='<text class="ax" x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle">'+y+"</text>";});
    ser.forEach(function(s){var pts=pyears.map(function(y,i){return [x(i),yv(val(y,s[0]))];});
      g+='<polyline fill="none" stroke="'+s[1]+'" stroke-width="2" points="'+pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1);}).join(" ")+'"/>';
      pyears.forEach(function(y,i){g+='<circle cx="'+pts[i][0].toFixed(1)+'" cy="'+pts[i][1].toFixed(1)+'" r="4.5" fill="'+s[1]+'" stroke="#fff" stroke-width="2" tabindex="0" data-tip="<b>'+s[0]+", "+y+"</b>"+pct(val(y,s[0]))+' of claims"/>';});
      g+='<text class="lab" x="'+(W-R+10)+'" y="'+(pts[pts.length-1][1]+4)+'">'+s[0]+"</text>";});
    $("nppa").innerHTML=g+"</svg>";bindTips($("nppa"));
    var p=D.provider[Y],f0=pyears[0],np=function(y){return val(y,"Nurse practitioner")+val(y,"Physician assistant");},e=p.specialty.Endocrinology,pc=p.specialty["Primary care physician"];
    var li=[];
    if(pc)li.push("<b>Primary care physicians</b> wrote "+pct(pc.clms/p.clms,0)+" of listed GLP-1 claims in "+Y+".");
    if(e)li.push("<b>Endocrinologists</b> are "+pct(e.n/p.writers)+" of listed prescribers and write "+pct(e.clms/p.clms)+" of claims, about "+num(e.clms/e.n)+" claims each against "+num(p.clms/p.writers)+" for the average listed prescriber.");
    li.push("<b>Nurse practitioners and physician assistants</b> wrote "+pct(np(f0),0)+" of claims in "+f0+" and "+pct(np(Y),0)+" in "+Y+".");
    $("who-findings").innerHTML=li.map(function(t){return "<li>"+t+"</li>";}).join("");
  })();

  // ---- concentration
  function concYear(y){var p=D.provider[y],c=p.concentration,lab=["Top 10%","2nd","3rd","4th","5th","6th","7th","8th","9th","Bottom 10%"];
    hbars($("deciles"),c.deciles.map(function(v,i){return {label:lab[i],vals:[{v:v,color:i===0?"var(--petrol)":"var(--ink-3)",text:pct(v,0),tip:"<b>"+lab[i]+" of prescribers, "+y+"</b>"+pct(v)+" of claims"}]};}),{rowH:28,L:96,aria:"Share of claims by tenth of prescribers, "+y});
    $("deciles-table").innerHTML=table([{t:"Group of prescribers"},{t:"Share of claims",n:1}],[["Top 1%",pct(c.top1)],["Top 5%",pct(c.top5)],["Top 10%",pct(c.top10)],["Top 20%",pct(c.top20)],["Top 50%",pct(c.top50)]].concat(c.deciles.map(function(v,i){return ["Tenth "+(i+1),pct(v)];})));
    var order=["11-24","25-49","50-99","100-199","200-499","500-"],names={"500-":"500 or more"};
    hbars($("hist"),order.filter(function(k){return p.hist[k];}).map(function(k){var v=p.hist[k];return {label:(names[k]||k.replace("-"," to "))+" claims",vals:[{v:v,color:"var(--petrol)",text:big(v),tip:"<b>"+(names[k]||k.replace("-"," to "))+" claims, "+y+"</b>"+num(v)+" prescribers, "+pct(v/p.writers)+" of listed"}]};}),{rowH:30,L:140,aria:"Prescribers by claim volume, "+y});
    $("conc-findings").innerHTML=["The <b>top 10%</b> of listed prescribers wrote <b>"+pct(c.top10,0)+"</b> of "+y+" GLP-1 claims. The top 1% wrote "+pct(c.top1,0)+".",
      "The bottom half of listed prescribers wrote "+pct(1-c.top50,0)+".",
      "The median listed prescriber had "+num(c.median)+" claims in the year. The 90th percentile had "+num(c.p90)+" and the 99th had "+num(c.p99)+"."].map(function(t){return "<li>"+t+"</li>";}).join("");}
  fillYears($("conc-year"),concYear);

  // ---- where
  var AB={};Object.keys(ST).forEach(function(n){AB[ST[n]]=n;});
  var states=Object.keys(GRID).map(function(ab){var g=D.geo[Y].state[AB[ab]]||{},gp=D.geo[P].state[AB[ab]]||{},tot=0,totp=0;
    Object.keys(g).forEach(function(m){tot+=g[m].clms;});Object.keys(gp).forEach(function(m){totp+=gp[m].clms;});
    var pv=D.provider[Y].state[ab]||{n:0,clms:0,tz_writers:0},ws=(D.segmentation.whitespace_state||{})[ab]||{n:0};
    return {ab:ab,name:AB[ab],clms:tot,tz:tot?((g.tirzepatide||{}).clms||0)/tot:0,sema:tot?((g.semaglutide||{}).clms||0)/tot:0,growth:totp?tot/totp-1:0,n:pv.n,per:pv.n?pv.clms/pv.n:0,ws:ws.n};});
  var METRIC={tz:{t:"Tirzepatide share",f:function(v){return pct(v,0);}},sema:{t:"Semaglutide share",f:function(v){return pct(v,0);}},growth:{t:"Growth "+P+" to "+Y,f:function(v){return (v>=0?"+":"")+pct(v,0);}},per:{t:"Claims per listed prescriber",f:function(v){return num(v);}}};
  var RAMP=["#e4efed","#b9d6d2","#86b9b3","#4f9690","#1f746f","#0a5c5a","#063f3e"];
  function drawMap(){var k=$("map-metric").value,vals=states.map(function(s){return s[k];}),lo=Math.min.apply(null,vals),hi=Math.max.apply(null,vals);
    var h="";for(var r=0;r<8;r++){for(var c=0;c<11;c++){var s=states.filter(function(z){return GRID[z.ab][0]===c&&GRID[z.ab][1]===r;})[0];
      if(!s){h+="<span></span>";continue;}var t=hi>lo?(s[k]-lo)/(hi-lo):0,idx=Math.min(RAMP.length-1,Math.floor(t*RAMP.length));
      h+='<button class="tile'+(idx>=3?" dark":"")+'" style="background:'+RAMP[idx]+'" data-tip="<b>'+s.name+"</b>"+METRIC[k].t+": "+METRIC[k].f(s[k])+"<br>"+num(s.clms)+" GLP-1 claims in "+Y+"<br>"+num(s.n)+' listed prescribers">'+s.ab+"<small>"+METRIC[k].f(s[k])+"</small></button>";}}
    $("tiles").innerHTML=h;bindTips($("tiles"));
    $("tiles").querySelectorAll(".tile").forEach(function(t){t.addEventListener("click",function(){showState(t.textContent.slice(0,2));});});
    $("ramp").innerHTML="<span>"+METRIC[k].f(lo)+"</span>"+RAMP.map(function(c){return '<i style="background:'+c+'"></i>';}).join("")+"<span>"+METRIC[k].f(hi)+"</span>";}
  function showState(ab){var s=states.filter(function(z){return z.ab===ab;})[0];if(!s)return;var g=D.geo[Y].state[s.name]||{},mm={};ORDER.forEach(function(m){mm[m]=0;});
    Object.keys(g).forEach(function(m){mm[molKey(m)]+=g[m].clms;});
    var bar='<div class="strip" style="height:26px;margin:8px 0 6px">';ORDER.forEach(function(m){var v=mm[m];if(v<=0)return;var w=v/s.clms;
      bar+='<div class="seg'+(MOL[m].light?" light":"")+'" tabindex="0" style="flex:'+w.toFixed(5)+' 1 0;background:'+MOL[m].color+'" data-tip="<b>'+MOL[m].label+", "+s.name+"</b>"+num(v)+" claims, "+pct(w)+'">'+(w>.12?"<span>"+pct(w,0)+"</span>":"")+"</div>";});
    bar+="</div>";
    var nt=sh(Y,"tirzepatide"),d=s.tz-nt;
    $("state-detail").innerHTML="<h3>"+s.name+", "+Y+"</h3>"+bar+'<p class="note" style="margin:0">'+num(s.clms)+" GLP-1 claims, "+(s.growth>=0?"up ":"down ")+pct(Math.abs(s.growth),0)+" on "+P+". Tirzepatide share "+pct(s.tz)+", "+(Math.abs(d)<.005?"in line with":(d>0?pct(d)+" points above":pct(-d)+" points below").replace("%",""))+" the national "+pct(nt)+". "+num(s.n)+" listed prescribers, about "+num(s.per)+" claims each. "+num(s.ws)+" high-volume prescribers with no tirzepatide listed.</p>";
    bindTips($("state-detail"));}
  $("map-metric").addEventListener("change",drawMap);drawMap();
  showState(states.slice().sort(function(a,b){return b.tz-a.tz;})[0].ab);
  var sortK="clms",sortD=-1,COLS=[["name","State",0],["clms","Claims",1],["tz","Tirzepatide",1],["growth","Growth",1],["n","Prescribers",1],["ws","Open targets",1]];
  function drawStates(){var rows=states.slice().sort(function(a,b){return (a[sortK]>b[sortK]?1:a[sortK]<b[sortK]?-1:0)*sortD;});
    var h="<table><thead><tr>"+COLS.map(function(c){return "<th"+(c[2]?' class="n"':"")+(sortK===c[0]?' aria-sort="'+(sortD>0?"ascending":"descending")+'"':"")+'><button data-k="'+c[0]+'">'+c[1]+"</button></th>";}).join("")+"</tr></thead><tbody>";
    rows.forEach(function(s){h+="<tr><td>"+s.name+'</td><td class="n">'+num(s.clms)+'</td><td class="n">'+pct(s.tz)+'</td><td class="n">'+(s.growth>=0?"+":"")+pct(s.growth,0)+'</td><td class="n">'+num(s.n)+'</td><td class="n">'+num(s.ws)+"</td></tr>";});
    $("states").innerHTML=h+"</tbody></table>";
    $("states").querySelectorAll("th button").forEach(function(b){b.addEventListener("click",function(){var k=b.getAttribute("data-k");if(k===sortK)sortD=-sortD;else{sortK=k;sortD=k==="name"?1:-1;}drawStates();});});}
  drawStates();
  (function(){var by=function(k){return states.slice().sort(function(a,b){return b[k]-a[k];});},tz=by("tz"),gr=by("growth"),natTz=sh(Y,"tirzepatide");
    $("where-findings").innerHTML=["Tirzepatide's share of GLP-1 claims runs from <b>"+pct(tz[tz.length-1].tz,0)+" in "+tz[tz.length-1].name+"</b> to <b>"+pct(tz[0].tz,0)+" in "+tz[0].name+"</b>. Nationally it is "+pct(natTz,0)+".",
      "Highest share after "+tz[0].name+": "+tz.slice(1,4).map(function(s){return s.name+" ("+pct(s.tz,0)+")";}).join(", ")+".",
      "Fastest growth in total GLP-1 claims from "+P+" to "+Y+": "+gr.slice(0,3).map(function(s){return s.name+" (+"+pct(s.growth,0)+")";}).join(", ")+"."].map(function(t){return "<li>"+t+"</li>";}).join("");})();

  // ---- targeting
  (function(){var S=D.segmentation,T=["A","B","C","D"],Bk=[["none","None listed"],["under25","Under 25%"],["25to50","25 to 50%"],["50plus","50% or more"]],tn={A:"A, top 10%",B:"B, next 20%",C:"C, next 30%",D:"D, bottom 40%"};
    $("seg-h").textContent="Prescribers by volume tier and tirzepatide share, "+Y;
    var max=0;T.forEach(function(t){Bk.forEach(function(b){var c=S.cells[t+"|"+b[0]];if(c)max=Math.max(max,c.n);});});
    var h="<table><thead><tr><th>Tier</th>"+Bk.map(function(b){return '<th class="n">'+b[1]+"</th>";}).join("")+'<th class="n">Class claims</th></tr></thead><tbody>';
    var totC=0;T.forEach(function(t){totC+=S.tiers[t].clms;});
    T.forEach(function(t){h+="<tr><td>"+tn[t]+"</td>";Bk.forEach(function(b){var c=S.cells[t+"|"+b[0]]||{n:0,clms:0},a=c.n/max;
      h+='<td class="cell'+((t==="A"||t==="B")&&b[0]==="none"?" hl":"")+'" style="background:rgba(10,92,90,'+(a*.55).toFixed(3)+')" tabindex="0" data-tip="<b>Tier '+t+", "+b[1]+"</b>"+num(c.n)+" prescribers<br>"+num(c.clms)+' GLP-1 claims">'+num(c.n)+"</td>";});
      h+='<td class="n">'+pct(S.tiers[t].clms/totC,0)+"</td></tr>";});
    $("seg").innerHTML=h+"</tbody></table>";bindTips($("seg"));
    var ws=SPEC.filter(function(k){return S.whitespace_specialty[k];}).map(function(k){return {k:k,n:S.whitespace_specialty[k].n,c:S.whitespace_specialty[k].clms};}).sort(function(a,b){return b.n-a.n;});
    hbars($("ws-spec"),ws.map(function(r){return {label:r.k,vals:[{v:r.n,color:"var(--tz)",text:big(r.n),tip:"<b>"+r.k+"</b>"+num(r.n)+" prescribers in tiers A and B with no tirzepatide listed<br>"+num(r.c)+" GLP-1 claims between them"}]};}),{rowH:30,aria:"High-volume prescribers with no tirzepatide listed, by specialty"});
    var mv=D.provider[Y].movers||{},ad=mv.tz_adoption_by_prev_tier||{};
    $("adopt-h").textContent="Who started writing tirzepatide between "+P+" and "+Y;
    hbars($("adopt"),T.filter(function(t){return ad[t]&&ad[t].had_no_tz;}).map(function(t){var a=ad[t],v=a.started_tz/a.had_no_tz;return {label:"Tier "+tn[t],vals:[{v:v,color:"var(--tz)",text:pct(v,0),tip:"<b>Tier "+t+" in "+P+"</b>"+num(a.had_no_tz)+" had no tirzepatide listed in "+P+"<br>"+num(a.started_tz)+" had it listed in "+Y}]};}),{rowH:34,L:150,max:1,aria:"Share of prescribers who started tirzepatide by prior-year tier"});
    $("adopt-note").textContent="Of prescribers listed in both years with no tirzepatide in "+P+", the share with tirzepatide listed in "+Y+". Tiers are based on "+P+" GLP-1 claims.";
    var bk=[["down25","Down 25% or more"],["down","Down 5% to 25%"],["flat","Within 5%"],["up","Up 5% to 25%"],["up25","Up 25% to 100%"],["doubled","Doubled or more"]],cb=mv.change_buckets||{};
    $("mov-h").textContent="Change in each prescriber's GLP-1 claims, "+P+" to "+Y;
    hbars($("movers"),bk.map(function(b){var v=cb[b[0]]||0;return {label:b[1],vals:[{v:v,color:"var(--petrol)",text:big(v),tip:"<b>"+b[1]+"</b>"+num(v)+" prescribers, "+pct(v/mv.both)+" of those listed in both years"}]};}),{rowH:30,L:150,aria:"Prescribers by change in claims"});
    $("mov-note").textContent=num(mv.both)+" prescribers are listed in both years. "+num(mv.new)+" appear only in "+Y+" and "+num(mv.gone)+" only in "+P+".";
    var cA=S.cells["A|none"]||{n:0,clms:0},cB=S.cells["B|none"]||{n:0,clms:0},allTz=D.provider[Y].tz_writers,a=ad.A||{},d=ad.D||{};
    var li=["<b>"+num(cA.n+cB.n)+" high-volume prescribers</b> (tiers A and B) have no tirzepatide listed. They wrote "+big(cA.clms+cB.clms)+" GLP-1 claims in "+Y+" for other molecules.",
      pct(allTz/D.provider[Y].writers,0)+" of listed GLP-1 prescribers have tirzepatide listed in "+Y+". In "+P+" it was "+pct(D.provider[P].tz_writers/D.provider[P].writers,0)+"."];
    if(a.had_no_tz&&d.had_no_tz)li.push("Volume predicts adoption: "+pct(a.started_tz/a.had_no_tz,0)+" of "+P+" tier A prescribers without tirzepatide had it listed a year later, against "+pct(d.started_tz/d.had_no_tz,0)+" in tier D.");
    $("target-findings").innerHTML=li.map(function(t){return "<li>"+t+"</li>";}).join("");
  })();

  // ---- checks
  (function(){var rc=D.row_checks,bad=Object.keys(rc).filter(function(y){return rc[y].expected_rows!==rc[y].unique_rows;});
    var tot=0;Object.keys(rc).forEach(function(y){tot+=rc[y].unique_rows;});
    $("checks").innerHTML="Last run read "+num(tot)+" prescriber-level rows. "+(bad.length?'<span class="err">Row counts did not match what CMS reported for '+bad.join(", ")+". Treat those years with care.</span>":"Row counts matched what the CMS API reported for every year.")+" Aggregates were rebuilt "+esc(D.generated_utc.replace("T"," ").replace("Z"," UTC"))+".";})();
}
})();

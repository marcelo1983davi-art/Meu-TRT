/* Meu TRT v1.2.0 — Etapa 1 local. Somente Marcelo tem acesso. */
const APP_VERSION="1.2.0";
const $=s=>document.querySelector(s);
let sb=null,user=null,doses=[],exams=[],body=[],editingDoseId=null;
function toast(m){const t=$("#toast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,3500)}
function showError(e){toast(e.message||String(e))}
const Demo={users:JSON.parse(localStorage.getItem("trt-users")||"[]"),
 saveUsers(){localStorage.setItem("trt-users",JSON.stringify(this.users))},
 load(k){return JSON.parse(localStorage.getItem("trt-"+k)||"[]")},
 save(k,v){localStorage.setItem("trt-"+k,JSON.stringify(v))}};
async function init(){
 document.querySelector("[data-app-version]").textContent=APP_VERSION;
 const today=new Date().toISOString().slice(0,10);
 ["#dose-date","#exam-date","#body-date"].forEach(s=>$(s).value=today);
 if(window.APP_CONFIG.supabaseUrl&&window.supabase)sb=window.supabase.createClient(window.APP_CONFIG.supabaseUrl,window.APP_CONFIG.supabaseAnonKey);
 if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
 bind();checkVersion();
 if(sb){try{const{data,error}=await sb.auth.getUser();
   if(data.user){user=data.user;localStorage.setItem("trt-session",JSON.stringify({id:user.id,email:user.email,name:user.user_metadata?.name}));await enter();}
   else if(error||!navigator.onLine){const s=localStorage.getItem("trt-session");if(s){user=JSON.parse(s);await enter();}}
 }catch{const s=localStorage.getItem("trt-session");if(s){user=JSON.parse(s);await enter();}}}
 else{const s=localStorage.getItem("trt-session");if(s){user=JSON.parse(s);await enter();}}
}
function bind(){
 $("#login-form").addEventListener("submit",async e=>{e.preventDefault();try{
  const email=$("#login-email").value.trim(),password=$("#login-password").value;
  if(sb){const{data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;user=data.user;localStorage.setItem("trt-session",JSON.stringify({id:user.id,email:user.email,name:user.user_metadata?.name}));}
  else{const u=Demo.users.find(u=>u.email===email&&u.password===password);if(!u)throw new Error("E-mail ou senha não conferem.");user={id:u.email,email,name:u.name};localStorage.setItem("trt-session",JSON.stringify(user));}
  await enter();}catch(err){showError(err)}});
 $("#signup-form").addEventListener("submit",async e=>{e.preventDefault();try{
  const name=$("#signup-name").value.trim(),email=$("#signup-email").value.trim(),password=$("#signup-password").value;
  if(sb){const{data,error}=await sb.auth.signUp({email,password,options:{data:{name}}});if(error)throw error;user=data.user;}
  else{if(Demo.users.some(u=>u.email===email))throw new Error("Essa conta já existe.");Demo.users.push({name,email,password});Demo.saveUsers();user={id:email,email,name};localStorage.setItem("trt-session",JSON.stringify(user));}
  await enter();toast("Conta criada. Bem-vindo!");}catch(err){showError(err)}});
 $("#logout").addEventListener("click",async()=>{if(sb)await sb.auth.signOut();localStorage.removeItem("trt-session");location.reload()});
 $("#dose-sub").addEventListener("change",e=>{$("#dose-sub-other-wrap").hidden=e.target.value!=="Outra"});
 $("#dose-form").addEventListener("submit",async e=>{e.preventDefault();try{
  const row={substance:$("#dose-sub").value==="Outra"?($("#dose-sub-other").value.trim()||"Outra"):$("#dose-sub").value,amount:$("#dose-amount").value.trim(),date:$("#dose-date").value,site:$("#dose-site").value,interval_days:Number($("#dose-interval").value)||7};
  if(editingDoseId){await updateDose(editingDoseId,row);cancelEditDose();toast("Aplicação corrigida.");}
  else{await add("trt_doses",row);toast("Aplicação salva.");}}catch(err){showError(err)}});
 $("#dose-cancel-edit").addEventListener("click",cancelEditDose);
 $("#exam-form").addEventListener("submit",async e=>{e.preventDefault();try{
  await add("trt_exams",{name:$("#exam-name").value,value:$("#exam-value").value.trim(),date:$("#exam-date").value});
  toast("Exame salvo.");}catch(err){showError(err)}});
 $("#body-form").addEventListener("submit",async e=>{e.preventDefault();try{
  const num=id=>Number($(id).value)||null;
  await add("trt_body",{weight:Number($("#body-weight").value),waist:num("#body-waist"),body_fat:num("#body-fat"),muscle_mass:num("#body-muscle"),skeletal_muscle:num("#body-skeletal"),bmi:num("#body-bmi"),basal_metabolic:num("#body-basal"),waist_hip:num("#body-whr"),source_url:$("#body-link").value.trim()||null,date:$("#body-date").value});
  toast("Medidas salvas.");}catch(err){showError(err)}});
}
async function add(table,row){
 if(sb){const{error}=await sb.from(table).insert({...row,created_by:user.email});if(error)throw error;await load();}
 else{row.id=Date.now();const k=table==="trt_body"?"body":table.replace("trt_","");const list=Demo.load(k);list.unshift(row);Demo.save(k,list);await load();}
}
async function updateDose(id,row){
 if(sb){const{error}=await sb.from("trt_doses").update(row).eq("id",id);if(error)throw error;await load();}
 else{const list=Demo.load("doses");const i=list.findIndex(d=>String(d.id)===String(id));if(i>=0)list[i]={...list[i],...row};Demo.save("doses",list);await load();}
}
function editDose(id){
 const d=doses.find(x=>String(x.id)===String(id));if(!d)return;
 editingDoseId=d.id;
 const opts=[...$("#dose-sub").options].map(o=>o.value);
 if(opts.includes(d.substance)){$("#dose-sub").value=d.substance;$("#dose-sub-other-wrap").hidden=true;$("#dose-sub-other").value="";}
 else{$("#dose-sub").value="Outra";$("#dose-sub-other-wrap").hidden=false;$("#dose-sub-other").value=d.substance;}
 $("#dose-amount").value=d.amount||"";$("#dose-date").value=d.date||"";$("#dose-site").value=d.site;$("#dose-interval").value=d.interval_days||7;
 $("#dose-form-title").textContent="Editar aplicação";$("#dose-submit").textContent="Salvar correção";$("#dose-cancel-edit").hidden=false;
 $("#dose-form").scrollIntoView({behavior:"smooth",block:"start"});toast("Corrija o que errou e toque em Salvar correção.");
}
function cancelEditDose(){
 editingDoseId=null;$("#dose-form").reset();$("#dose-date").value=new Date().toISOString().slice(0,10);$("#dose-interval").value=7;$("#dose-sub-other-wrap").hidden=true;
 $("#dose-form-title").textContent="Registrar aplicação";$("#dose-submit").textContent="Salvar aplicação";$("#dose-cancel-edit").hidden=true;
}
async function enter(){$("#auth-view").hidden=true;$("#app-view").hidden=false;$("#user-name").textContent="Olá, "+(user.name||user.user_metadata?.name||user.email);await load()}
async function load(){
 const cached=()=>{doses=JSON.parse(localStorage.getItem("trt-cache-doses")||"[]");exams=JSON.parse(localStorage.getItem("trt-cache-exams")||"[]");body=JSON.parse(localStorage.getItem("trt-cache-body")||"[]");};
 if(sb&&!navigator.onLine){cached();}
 else if(sb){try{
   for(const[table,key]of[["trt_doses","doses"],["trt_exams","exams"],["trt_body","body"]]){
     const{data,error}=await sb.from(table).select("*").order("date",{ascending:false});if(error)throw error;
     if(key==="doses")doses=data;else if(key==="exams")exams=data;else body=data;
     localStorage.setItem("trt-cache-"+key,JSON.stringify(data));}
 }catch{cached();}}
 else{doses=Demo.load("trt_doses");exams=Demo.load("trt_exams");body=Demo.load("body");}
 render();
}
const fmt=d=>d?d.split("-").reverse().join("/"):"";
function render(){
 const last=doses[0];
 if(last){const next=new Date(last.date+"T12:00:00");next.setDate(next.getDate()+(last.interval_days||7));
  $("#next-dose").textContent=`${last.substance} em ${next.toLocaleDateString("pt-BR")} (última: ${fmt(last.date)}, ${last.site}). Próximo local sugerido: ${last.site.includes("direit")?last.site.replace("direit","esquerd"):last.site.replace("esquerd","direit")}.`;}
 $("#dose-list").innerHTML=doses.length?doses.map(d=>`<li>💉 ${d.substance} · ${d.amount}<br><small>${fmt(d.date)} · ${d.site} · a cada ${d.interval_days||7} dias</small><br><button type="button" class="btn" data-edit-dose="${d.id}">✏️ Editar</button></li>`).join(""):"<li>Nenhuma aplicação ainda.</li>";
 document.querySelectorAll("[data-edit-dose]").forEach(b=>b.addEventListener("click",()=>editDose(b.dataset.editDose)));
 $("#exam-list").innerHTML=exams.length?exams.map(x=>`<li>🧪 ${x.name}: <strong>${x.value}</strong><br><small>${fmt(x.date)}</small></li>`).join(""):"<li>Nenhum exame ainda.</li>";
 $("#body-list").innerHTML=body.length?body.map(b=>{
  const parts=[`⚖️ ${b.weight} kg`];
  if(b.waist)parts.push(`cintura ${b.waist} cm`);
  if(b.body_fat)parts.push(`gordura ${b.body_fat}%`);
  if(b.muscle_mass)parts.push(`massa muscular ${b.muscle_mass} kg`);
  if(b.skeletal_muscle)parts.push(`músculo esquelético ${b.skeletal_muscle}%`);
  if(b.bmi)parts.push(`IMC ${b.bmi}`);
  if(b.basal_metabolic)parts.push(`metabolismo ${b.basal_metabolic} kcal`);
  if(b.waist_hip)parts.push(`cintura/quadril ${b.waist_hip}`);
  const link=b.source_url?`<br><a href="${b.source_url}" target="_blank" rel="noopener">Ver avaliação completa</a>`:"";
  return `<li>${parts.join(" · ")}<br><small>${fmt(b.date)}</small>${link}</li>`;
 }).join(""):"<li>Nenhuma medida ainda.</li>";
}
async function checkVersion(){try{const r=await fetch("version.json",{cache:"no-store"});if(!r.ok)return;const v=await r.json();
 if(v.version&&v.version!==APP_VERSION){toast(`Nova versão ${v.version} disponível. Atualizando...`);
 if("serviceWorker" in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg)await reg.update()}
 if(sessionStorage.getItem("updated-to")!==v.version){sessionStorage.setItem("updated-to",v.version);setTimeout(()=>location.reload(),2500)}}}catch{}}
document.addEventListener("DOMContentLoaded",()=>init().catch(showError));

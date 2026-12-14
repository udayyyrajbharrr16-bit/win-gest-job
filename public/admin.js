const $ = s => document.querySelector(s);
let adminData = null;
async function api(url, options={}) {
  const res = await fetch(url, {headers:{"Content-Type":"application/json"}, ...options});
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
function showDashboard() { $("#loginView").classList.add("hidden"); $("#dashboard").classList.remove("hidden"); }
function showLogin() { $("#dashboard").classList.add("hidden"); $("#loginView").classList.remove("hidden"); }
async function boot() {
  try { await api("/api/admin/me"); await loadAdmin(); showDashboard(); }
  catch { showLogin(); }
}
async function loadAdmin() {
  adminData = await api("/api/admin/data");
  renderAdminJobs();
  $("#brandName").value = adminData.settings.brand || "GigFast";
  $("#chatWelcome").value = adminData.settings.chatWelcome || "";
  $("#chatReply").value = adminData.settings.chatReply || "";
  $("#chatMessages").value = (adminData.settings.chatMessages || []).join("\n");
}
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("#loginError").textContent = "";
  try {
    await api("/api/admin/login", {method:"POST",body:JSON.stringify({username:$("#username").value,password:$("#password").value})});
    $("#password").value = ""; await loadAdmin(); showDashboard();
  } catch(err) { $("#loginError").textContent = err.message; }
});
$("#logout").addEventListener("click", async () => { await api("/api/admin/logout",{method:"POST"}); showLogin(); });
document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===btn));
  document.querySelectorAll(".tab-panel").forEach(x=>x.classList.toggle("hidden",x.id!==btn.dataset.tab));
}));
function renderAdminJobs() {
  const wrap=$("#jobsAdminList"); wrap.innerHTML="";
  if (!adminData.jobs.length) { wrap.textContent="No jobs published yet."; return; }
  adminData.jobs.forEach(job=>{
    const item=document.createElement("div");item.className="job-admin-item";
    const info=document.createElement("div");const strong=document.createElement("strong");strong.textContent=job.title;
    const small=document.createElement("small");small.textContent=job.location||"Location not specified";info.append(strong,small);
    const actions=document.createElement("div");actions.className="job-actions";
    const edit=document.createElement("button");edit.className="edit";edit.textContent="Edit";edit.onclick=()=>editJob(job);
    const del=document.createElement("button");del.className="delete";del.textContent="Delete";del.onclick=()=>deleteJob(job.id);
    actions.append(edit,del);item.append(info,actions);wrap.append(item);
  });
}
function resetJobForm() {
  $("#jobForm").reset();$("#jobId").value="";$("#jobApplyLabel").value="Apply";
  $("#jobForm").classList.add("hidden");$("#jobError").textContent="";
}
function editJob(j) {
  $("#jobForm").classList.remove("hidden");$("#formTitle").textContent="Edit job";
  $("#jobId").value=j.id;$("#jobTitle").value=j.title;$("#jobSalary").value=j.salary||"";
  $("#jobLocation").value=j.location||"";$("#jobTags").value=(j.tags||[]).join(", ");
  $("#jobAge").value=j.age||"";$("#jobWork").value=j.workContent||"";
  $("#jobDescription").value=j.description||"";$("#jobApplyUrl").value=j.applyUrl;
  $("#jobApplyLabel").value=j.applyLabel||"Apply";$("#jobForm").scrollIntoView({behavior:"smooth"});
}
$("#newJob").addEventListener("click",()=>{resetJobForm();$("#jobForm").classList.remove("hidden");$("#formTitle").textContent="Add job";});
$("#cancelEdit").addEventListener("click",resetJobForm);
$("#jobForm").addEventListener("submit",async e=>{
  e.preventDefault();$("#jobError").textContent="";
  const id=$("#jobId").value;
  const body={title:$("#jobTitle").value,salary:$("#jobSalary").value,location:$("#jobLocation").value,
    tags:$("#jobTags").value.split(",").map(x=>x.trim()).filter(Boolean),age:$("#jobAge").value,
    workContent:$("#jobWork").value,description:$("#jobDescription").value,
    applyUrl:$("#jobApplyUrl").value,applyLabel:$("#jobApplyLabel").value};
  try {
    await api(id?`/api/admin/jobs/${encodeURIComponent(id)}`:"/api/admin/jobs",
      {method:id?"PUT":"POST",body:JSON.stringify(body)});
    await loadAdmin();resetJobForm();
  } catch(err){$("#jobError").textContent=err.message;}
});
async function deleteJob(id) {
  if(!confirm("Delete this job?"))return;
  try{await api(`/api/admin/jobs/${encodeURIComponent(id)}`,{method:"DELETE"});await loadAdmin();}
  catch(err){alert(err.message);}
}
$("#settingsForm").addEventListener("submit",async e=>{
  e.preventDefault();$("#settingsStatus").textContent="";
  try{
    await api("/api/admin/settings",{method:"PUT",body:JSON.stringify({
      brand:$("#brandName").value,chatWelcome:$("#chatWelcome").value,chatReply:$("#chatReply").value,
      chatMessages:$("#chatMessages").value.split("\n").map(x=>x.trim()).filter(Boolean)
    })});
    $("#settingsStatus").textContent="Settings saved.";
  }catch(err){$("#settingsStatus").textContent=err.message;}
});
boot();

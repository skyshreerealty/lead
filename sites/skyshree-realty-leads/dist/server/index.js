const stages = ["New lead","Active negotiation","Site visit","Closed deal","Lost lead"];
const sources = ["Instagram","WhatsApp","Facebook","Google Maps","Broker referral"];
const types = ["Apartment","Bungalow / Villa","Office","Shop / Showroom","Plot / Land","Warehouse","Other"];
const leadFields = [
  ["name","Client name"],["mobile","Mobile number"],["requirement","Requirement"],
  ["budget","Budget"],["area","Preferred area in Ahmedabad"],["type","Property type"],
  ["source","Lead source"],["date","Next follow-up date"],["status","Status"],
  ["broker","Assigned broker"],["notes","Notes"]
];
const defaults = [
  {id:"intro",name:"First response",body:"Hi {name}, this is {broker} from SkyShree Realty. Thanks for your property enquiry. Is {area} still your preferred area? When can we speak about your requirements?"},
  {id:"visit",name:"Schedule a site visit",body:"Hi {name}, I have a {type} option in {area} to show you. What day and time would suit you for a site visit? — {broker}, SkyShree Realty"},
  {id:"review",name:"Follow up after a visit",body:"Hi {name}, thanks for visiting the property in {area}. What did you think? I can clarify the pricing or share other options if helpful. — {broker}, SkyShree Realty"}
];
const json = (data,status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (request.method === "GET" && path === "/") return new Response(page, {headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
    if (request.method === "GET" && path === "/app.js") return new Response("(" + client.toString() + ")()",{headers:{"Content-Type":"application/javascript; charset=utf-8"}});
    if (request.method === "GET" && path === "/config.js") return new Response("window.config="+JSON.stringify({stages,sources,types,leadFields,defaults}),{headers:{"Content-Type":"application/javascript; charset=utf-8"}});
    if (path !== "/api/leads" && path !== "/api/templates") return json({error:"Page not found."},404);
    const table = path === "/api/leads" ? "leads" : "templates";
    try {
      if (request.method === "GET") {
        const {results} = await env.DB.prepare("SELECT id,data,updated FROM "+table+" ORDER BY updated DESC").all();
        return json(results.map(row=>({...JSON.parse(row.data),id:row.id,updated:row.updated})));
      }
      if (request.method !== "POST") return json({error:"Method not allowed."},405);
      if (request.headers.get("origin") !== new URL(request.url).origin || !request.headers.get("content-type")?.startsWith("application/json")) return json({error:"Invalid request."},403);
      const input = await request.json();
      const fields = table === "leads" ? leadFields.map(([key])=>key) : ["name","body"];
      const data = Object.fromEntries(fields.map(key=>[key, typeof input[key] === "string" ? input[key].trim().slice(0,4000) : ""]));
      if (!data.name || (table === "templates" && !data.body)) return json({error:"Fill in the required fields."},400);
      if (table === "leads") {
        if (!data.requirement || !/^(?:[6-9]\d{9}|\+[1-9]\d{7,14})$/.test(data.mobile) || !stages.includes(data.status) || !sources.includes(data.source) || !types.includes(data.type) || (data.date && !/^\d{4}-\d{2}-\d{2}$/.test(data.date))) return json({error:"Check the mobile number and required lead fields."},400);
        data.lastContact = /^\d{4}-\d{2}-\d{2}$/.test(input.lastContact) ? input.lastContact : "";
      }
      const id = input.id || crypto.randomUUID();
      const updated = new Date().toISOString();
      const result = input.updated
        ? await env.DB.prepare("UPDATE "+table+" SET data=?,updated=? WHERE id=? AND updated=?").bind(JSON.stringify(data),updated,id,input.updated).run()
        : await env.DB.prepare("INSERT INTO "+table+" (id,data,updated) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING").bind(id,JSON.stringify(data),updated).run();
      return result.meta.changes ? json({...data,id,updated}) : json({error:"This record changed in another session. Refresh and reopen it before saving."},409);
    } catch (error) {
      console.error(error.message);
      return json({error:"Unable to access saved records. Please try again."},500);
    }
  }
};
const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SkyShree Realty | Lead workspace</title>
<style>
:root{color-scheme:light;--nav:#142a23;--ink:#142921;--muted:#50645b;--line:#dce6de;--bg:#f2f6f1;--green:#1b5e44;--mint:#d7eddf;font:16px system-ui,sans-serif}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink)}button,input,select,textarea{font:inherit}button{cursor:pointer}button,a,input,select,textarea{border-radius:8px}button,.action{border:1px solid var(--line);background:white;color:var(--ink);padding:10px 14px;font-weight:650;text-decoration:none}button:hover,.action:hover{background:#e9f3eb}button:disabled{opacity:.5;cursor:default}.primary{background:var(--green);border-color:var(--green);color:#fff}.primary:hover{background:#124631}button:focus-visible,a:focus-visible{outline:3px solid #70ab8b;outline-offset:3px}.layout{display:grid;grid-template-columns:236px minmax(0,1fr);min-height:100vh}aside{background:var(--nav);color:white;padding:26px 18px;display:flex;flex-direction:column;gap:40px}.brand{display:flex;gap:12px;align-items:center;font-weight:750}.mark{display:grid;place-items:center;background:#dbede0;color:#194a35;width:41px;height:41px;border-radius:11px;flex:none}.brand small,aside footer{color:#c8dbd0;font-weight:450;display:block;font-size:14px}nav{display:grid;gap:6px}nav button{text-align:left;color:#e3eee7;background:transparent;border-color:transparent}nav button:hover,nav button[aria-current="page"]{background:#28493b;color:white}aside footer{margin-top:auto;padding:0 8px}main{width:100%;max-width:1580px;padding:32px clamp(18px,3vw,46px) 52px;margin:auto;align-self:start}.row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.eyebrow{font-size:13px;font-weight:750;letter-spacing:.12em;text-transform:uppercase;color:#48725e}h1,h2,h3,p{margin:0}h1{font-family:Georgia,serif;font-size:clamp(34px,4vw,56px);font-weight:500;letter-spacing:-.05em;margin:4px 0 8px}h2{font-size:22px;letter-spacing:-.025em}h3{font-size:17px}.muted,small{color:var(--muted)}small{font-size:13px}.metrics{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:26px 0 18px}.metric{padding:16px;text-align:left;min-height:100px;display:grid;gap:10px;border-radius:12px}.metric span{font-size:14px}.metric strong{font:500 34px Georgia,serif}.metric[aria-pressed=true]{background:var(--mint);border-color:#92c4a6}.panel{background:#fff;border:1px solid var(--line);border-radius:14px;padding:19px;margin:0 0 18px}.queue{background:#e6f1e8}.queue-list{display:grid;gap:8px;margin-top:12px}.queue-list button{text-align:left;display:flex;justify-content:space-between;gap:12px}.filters{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.filters input{flex:1 1 220px}.filters select{flex:0 1 auto;max-width:100%}input,select,textarea{padding:9px 11px;border:1px solid #bfcfc4;background:white;color:var(--ink);min-width:0;width:100%}select{appearance:none;padding-right:30px;background:white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'%3E%3Cpath d='m3 5 4 4 4-4' fill='none' stroke='%23445c50' stroke-width='1.5'/%3E%3C/svg%3E") no-repeat right 9px center}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;text-align:left;font-size:14px}th,td{padding:11px 9px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);background:#f4f7f4;white-space:nowrap}td small{display:block;margin-top:4px}td input[type=checkbox]{width:auto}td button.link{padding:0;border:0;background:none;color:var(--green);text-align:left}.badge{display:inline-block;padding:4px 8px;border-radius:20px;background:#e6eef9;color:#274167;font-weight:650;white-space:nowrap}.s1{background:#f6ead3;color:#6e4a15}.s2{background:#ede6fa;color:#53377c}.s3{background:#ddf0e4;color:#235840}.s4,.overdue{background:#f8e6e3;color:#822f28}.empty{padding:24px 0;color:var(--muted)}.status{margin:12px 0;color:#822f28}.status:empty{display:none}dialog{width:min(720px,calc(100% - 24px));max-height:90vh;border:1px solid var(--line);border-radius:16px;padding:22px;color:var(--ink)}dialog::backdrop{background:#0c2019aa}.formgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}.wide{grid-column:1/-1}label{display:grid;gap:5px;font-size:14px;font-weight:650}textarea{resize:vertical;min-height:78px}.templates{display:grid;gap:12px;margin-top:15px}.templates article{border:1px solid var(--line);padding:14px;border-radius:10px}.templates p{margin:8px 0;white-space:pre-wrap}.hidden,[hidden]{display:none!important}.attention{font-weight:700;color:#822f28}.notice{margin:12px 0}.linkbar{margin-top:16px}.nowrap{white-space:nowrap}@media(max-width:980px){.metrics{grid-template-columns:repeat(auto-fit,minmax(132px,1fr))}.layout{grid-template-columns:185px minmax(0,1fr)}}@media(max-width:690px){.layout{display:block}aside{padding:14px;gap:11px}nav{display:flex;flex-wrap:wrap}aside footer{display:none}main{padding-top:21px}.formgrid{grid-template-columns:1fr}.metrics{grid-template-columns:repeat(auto-fit,minmax(105px,1fr))}}
</style></head><body><div class="layout">
<aside><div class="brand"><div class="mark" aria-hidden="true">SS</div><div>SkyShree Realty<small>Ahmedabad</small></div></div><nav aria-label="Workspace"><button data-view="dashboard" aria-current="page">Dashboard</button><button data-view="leads">All leads</button><button data-view="followups">Follow-ups</button><button data-view="templates">WhatsApp templates</button></nav><footer>Private lead workspace</footer></aside>
<main><header class="row"><div><div class="eyebrow" id="clock"></div><h1 id="title">Lead dashboard</h1><p class="muted" id="subtitle">Manage your Ahmedabad enquiries, visits and deals.</p></div><button id="add" class="primary">+ Add lead</button></header>
<p class="status" id="loadError" role="alert"></p>
<div id="metrics" class="metrics"></div>
<section id="queue" class="panel queue"><div class="row"><h2>Needs attention</h2><button data-view="followups">View follow-ups</button></div><div id="queueList" class="queue-list"></div></section>
<section id="pipeline" class="panel"><div class="row"><h2 id="pipelineTitle">Lead pipeline</h2><button id="compare" disabled>Compare selected</button></div><div class="filters" id="filters"><input id="search" type="search" aria-label="Search leads" placeholder="Search name, mobile, area or budget"></div><div class="table-wrap" id="records"></div></section>
<section id="templatePanel" class="panel" hidden><div class="row"><h2>Saved templates</h2><button id="addTemplate">+ Add template</button></div><p class="notice muted">Use {name}, {area}, {type} and {broker} to personalize messages from a lead.</p><div class="templates" id="templateList"></div></section>
</main></div>
<dialog id="modal"><div class="row"><h2 id="modalTitle"></h2><button type="button" id="close">Close</button></div><div id="modalBody"></div><p class="status" id="modalError" role="alert"></p></dialog>
<script src="/config.js" defer></script><script src="/app.js" defer></script></body></html>`;
function client() {
  const {stages,sources,types,leadFields,defaults} = window.config;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const iso = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"});
  const today = () => iso.format(new Date());
  const dateText = date => date ? new Date(date+"T12:00:00+05:30").toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",year:"numeric"}) : "Unscheduled";
  const stageLabels = ["New leads","Active negotiations","Site visits","Closed deals","Lost leads"];
  const options = (items,current) => items.map(x=>'<option'+(x===current?' selected':'')+'>'+esc(x)+'</option>').join("");
  const select = (id, label, items) => '<select id="'+id+'" aria-label="'+label+'"><option value="">'+label+'</option>'+options(items)+'</select>';
  const live = lead => !stages.slice(3).includes(lead.status);
  const due = lead => live(lead) && (!lead.date ? lead.status===stages[0] : lead.date<=today());
  const dateOrder = (a,b) => (a.date || (due(a) ? today() : "9999")).localeCompare(b.date || (due(b) ? today() : "9999"));
  const selected = new Set();
  let leads = [], templates = [], view = "dashboard", filterStatus = "";
  $("filters").insertAdjacentHTML("beforeend",select("stageFilter","All statuses",stages)+select("sourceFilter","All sources",sources)+select("typeFilter","All property types",types)+select("brokerFilter","All brokers",[])+'<button id="clearFilters">Clear</button>');
  const filterIds=["sourceFilter","typeFilter","brokerFilter"];
  const api = async (table, data) => {
    const response = await fetch("/api/"+table,data ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)} : {});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to save.");
    return result;
  };
  function compareLabel() {
    $("compare").disabled = selected.size<2;
    $("compare").textContent = "Compare selected"+(selected.size ? " ("+selected.size+")" : "");
  }
  function render() {
    $("clock").textContent = new Date().toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",weekday:"long",month:"long",day:"numeric"});
    $("metrics").hidden=$("queue").hidden=view!=="dashboard";
    $("pipeline").hidden=view==="templates";
    $("templatePanel").hidden=view!=="templates";
    for (const button of document.querySelectorAll("nav button")) button.setAttribute("aria-current",button.dataset.view===view?"page":"false");
    $("title").textContent={dashboard:"Lead dashboard",leads:"All leads",followups:"Follow-ups",templates:"WhatsApp templates"}[view];
    $("subtitle").textContent={dashboard:"Manage your Ahmedabad enquiries, visits and deals.",leads:"Search, filter and compare your Ahmedabad leads.",followups:"Review overdue, upcoming and unscheduled follow-ups.",templates:"Save messages you can personalize for each client."}[view];
    $("pipelineTitle").textContent=view==="followups"?"Follow-up queue":"Lead pipeline";
    $("metrics").innerHTML=stages.map((stage,i)=>'<button class="metric" data-stage="'+i+'" aria-pressed="'+(filterStatus===stage)+'"><span>'+stageLabels[i]+'</span><strong>'+leads.filter(l=>l.status===stage).length+'</strong></button>').join("");
    const queue=leads.filter(due).sort(dateOrder);
    $("queueList").innerHTML=queue.length?queue.slice(0,5).map(l=>'<button data-lead="'+esc(l.id)+'"><span>'+esc(l.name)+' · '+esc(l.area||l.type)+'</span><span class="'+(l.date && l.date<today()?"attention":"muted")+'">'+(!l.date?"New · unscheduled":l.date===today()?"Due today":"Overdue · "+dateText(l.date))+'</span></button>').join(""):'<p class="muted">No open leads need attention today.</p>';
    const broker=$("brokerFilter").value;
    $("brokerFilter").innerHTML='<option value="">All brokers</option>'+options([...new Set(leads.map(l=>l.broker).filter(Boolean))].sort(),broker);
    $("stageFilter").value=filterStatus;
    const search=$("search").value.trim().toLowerCase();
    const filtered=leads.filter(l=>(view!=="followups"||live(l))&&(!filterStatus||l.status===filterStatus)&&(! $("sourceFilter").value || l.source===$("sourceFilter").value)&&(! $("typeFilter").value||l.type===$("typeFilter").value)&&(!broker||l.broker===broker)&&[l.name,l.mobile,l.area,l.budget,l.requirement,l.broker].some(v=>v.toLowerCase().includes(search)));
    if(view==="followups") filtered.sort(dateOrder);
    $("records").innerHTML=filtered.length?'<table><thead><tr><th scope="col">Compare</th><th scope="col">Client</th><th scope="col">Property</th><th scope="col">Budget</th><th scope="col">Status</th><th scope="col">Follow-up</th><th scope="col">Broker</th></tr></thead><tbody>'+filtered.map(l=>'<tr><td><input type="checkbox" data-select="'+esc(l.id)+'" aria-label="Compare '+esc(l.name)+'" '+(selected.has(l.id)?"checked":"")+'></td><td><button class="link" data-lead="'+esc(l.id)+'">'+esc(l.name)+'</button><small>'+esc(l.mobile)+' · '+esc(l.source)+'</small></td><td>'+esc(l.type)+'<small>'+esc(l.area)+'</small></td><td>'+esc(l.budget||"—")+'</td><td><span class="badge s'+stages.indexOf(l.status)+'">'+esc(l.status)+'</span></td><td class="nowrap '+(due(l)?"attention":"")+'">'+dateText(l.date)+(due(l)&&l.date?"<small>"+(l.date===today()?"Due today":"Overdue")+"</small>":"")+'</td><td>'+esc(l.broker||"Unassigned")+'</td></tr>').join("")+'</tbody></table>':'<p class="empty">'+(leads.length?"No leads match this view.":"No leads yet. Add an enquiry to start your pipeline.")+'</p>';
    $("templateList").innerHTML=allTemplates().map(t=>'<article><div class="row"><h3>'+esc(t.name)+'</h3><button data-template="'+esc(t.id)+'">Edit</button></div><p class="muted">'+esc(t.body)+'</p></article>').join("");
    compareLabel();
  }
  function allTemplates() {
    return [...defaults.filter(t=>!templates.some(saved=>saved.id===t.id)),...templates];
  }
  function dialog(title, body) {
    $("modalTitle").textContent=title;
    $("modalBody").innerHTML=body;
    $("modalError").textContent="";
    if(!$("modal").open) $("modal").showModal();
  }
  function leadForm(lead={}) {
    const states={status:stages,source:sources,type:types};
    const placeholders={budget:"e.g. ₹75 lakh–₹1 crore",area:"e.g. Thaltej, Bodakdev, SG Highway",mobile:"e.g. +91 98765 43210",requirement:"e.g. Buy a 3 BHK with covered parking"};
    const areas='<datalist id="areas">'+["Thaltej","Bodakdev","Sindhu Bhavan Road","SG Highway","Prahlad Nagar","Satellite","South Bopal","Shela","Shilaj","Gota","Science City","Navrangpura","Ambli","Bopal"].map(a=>'<option value="'+a+'"></option>').join("")+'</datalist>';
    const fields=leadFields.map(([key,label])=>{
      const value=lead[key]||"";
      const list=states[key];
      const required=["name","mobile","requirement","source","status","type"].includes(key)?" required":"";
      let control;
      if(list) control='<select name="'+key+'"'+required+'>'+(key==="status"?"":'<option value="">Choose '+label.toLowerCase()+'</option>')+options(list,value)+'</select>';
      else if(["notes","requirement"].includes(key)) control='<textarea name="'+key+'" maxlength="4000"'+required+' placeholder="'+esc(placeholders[key])+'">'+esc(value)+'</textarea>';
      else control='<input name="'+key+'" type="'+({date:"date",mobile:"tel"}[key]||"text")+'" value="'+esc(value)+'" placeholder="'+esc(placeholders[key])+'" maxlength="240"'+required+(key==="area"?' list="areas"':'')+'>';
      return '<label class="'+(["notes","requirement"].includes(key)?"wide":"")+'">'+label+control+'</label>';
    }).join("");
    dialog(lead.id?"Edit lead":"Add lead",'<form id="editor"><div class="formgrid">'+fields+areas+'<label>Last contacted<input name="lastContact" type="date" value="'+esc(lead.lastContact)+'" max="'+today()+'"></label></div><div class="row"><button class="primary" type="submit">Save lead</button>'+(lead.id?'<button type="button" id="message">WhatsApp message</button><button type="button" id="contacted">Set last contacted to today</button>':'')+'</div></form>');
    if(lead.id) {
      $("message").onclick=()=>messageForm(lead);
      $("contacted").onclick=()=>{$("editor").elements.lastContact.value=today();};
    }
    bindSave("leads",lead,(data)=>{
      data.mobile=data.mobile.replace(/[\s()-]/g,"");
      if(/^91[6-9]\d{9}$/.test(data.mobile)) data.mobile="+"+data.mobile;
      return data;
    });
  }
  function bindSave(table,record,transform=(data)=>data) {
    const form=$("editor");
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector('[type="submit"]');
      button.disabled=true;
      $("modalError").textContent="";
      try {
        const saved=await api(table,transform({...Object.fromEntries(new FormData(form)),id:record.id,updated:record.updated}));
        if(table==="leads") leads=[saved,...leads.filter(l=>l.id!==saved.id)];
        else templates=[saved,...templates.filter(t=>t.id!==saved.id)];
        if($("editor")===form) $("modal").close();
        render();
      } catch(e) {
        if($("editor")===form) $("modalError").textContent=e.message;
      } finally { button.disabled=false; }
    };
  }
  function templateForm(template={}) {
    dialog(template.id?"Edit WhatsApp template":"Add WhatsApp template",'<form id="editor"><div class="formgrid"><label class="wide">Template name<input name="name" maxlength="120" required value="'+esc(template.name)+'"></label><label class="wide">Message<textarea name="body" maxlength="4000" required>'+esc(template.body)+'</textarea></label></div><button class="primary" type="submit">Save template</button></form>');
    bindSave("templates",template);
  }
  function messageForm(lead) {
    const templates=allTemplates();
    dialog("WhatsApp · "+lead.name,'<div class="formgrid"><label class="wide">Template<select id="chooseTemplate">'+templates.map((t,i)=>'<option value="'+i+'">'+esc(t.name)+'</option>').join("")+'</select></label><label class="wide">Message<textarea id="draft" rows="5"></textarea></label></div><div class="row"><a class="action primary" id="whatsapp" target="_blank" rel="noopener noreferrer">Open WhatsApp</a><button id="copy">Copy message</button><button id="backLead">Back to lead</button></div>');
    const fill=()=>{
      $("draft").value=templates[Number($("chooseTemplate").value)].body.replace(/\{(name|area|type|broker)\}/g,(_,key)=>lead[key]||({area:"your preferred area",type:"property",broker:"the team"}[key]));
      update();
    };
    const update=()=>{
      const number=lead.mobile.startsWith("+")?lead.mobile.slice(1):"91"+lead.mobile;
      $("whatsapp").href="https://wa.me/"+number+"?text="+encodeURIComponent($("draft").value);
    };
    $("chooseTemplate").onchange=fill;
    $("draft").oninput=update;
    $("backLead").onclick=()=>leadForm(lead);
    $("copy").onclick=async()=>{
      try { await navigator.clipboard.writeText($("draft").value); $("copy").textContent="Copied"; }
      catch { $("draft").select(); $("modalError").textContent="Copy the selected message using your keyboard."; }
    };
    fill();
  }
  function showCompare() {
    const rows=leads.filter(l=>selected.has(l.id));
    dialog("Compare leads",'<div class="table-wrap"><table><thead><tr><th>Field</th>'+rows.map(l=>'<th>'+esc(l.name)+'</th>').join("")+'</tr></thead><tbody>'+leadFields.slice(1).map(([key,label])=>'<tr><th scope="row">'+label+'</th>'+rows.map(l=>'<td>'+esc(key==="date"?dateText(l.date):l[key]||"—")+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>');
  }
  document.addEventListener("click", e=>{
    const button=e.target.closest("button");
    if(!button) return;
    if(button.dataset.view) { view=button.dataset.view;filterStatus="";render(); }
    if(button.dataset.stage!==undefined) { const stage=stages[Number(button.dataset.stage)];filterStatus=filterStatus===stage?"":stage;render(); }
    if(button.dataset.lead) leadForm(leads.find(l=>l.id===button.dataset.lead));
    if(button.dataset.template) templateForm(allTemplates().find(t=>t.id===button.dataset.template));
  });
  $("records").addEventListener("change",e=>{
    if(!e.target.dataset.select) return;
    const id=e.target.dataset.select;
    if(e.target.checked && selected.size>=4) { e.target.checked=false; $("loadError").textContent="Select up to four leads to compare."; return; }
    $("loadError").textContent="";
    if(e.target.checked) selected.add(id);
    else selected.delete(id);
    compareLabel();
  });
  $("search").oninput=render;
  $("stageFilter").onchange=()=>{filterStatus=$("stageFilter").value;render();};
  filterIds.forEach(id=>{$(id).onchange=render;});
  $("clearFilters").onclick=()=>{filterStatus="";["search",...filterIds].forEach(id=>{$(id).value="";});render();};
  $("add").onclick=()=>leadForm();
  $("addTemplate").onclick=()=>templateForm();
  $("compare").onclick=showCompare;
  $("close").onclick=()=>$("modal").close();
  async function load() {
    try { [leads,templates]=await Promise.all([api("leads"),api("templates")]); }
    catch(e) { $("loadError").textContent=e.message; }
    render();
  }
  load();
}

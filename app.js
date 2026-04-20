const STORAGE_KEY = "surumeika_log_final";

let state = "idle";
let operationStartTime = null;
let positionLogs = [];
let timerId = null;

/* ===== ボタン ===== */
const startBtn = document.getElementById("startBtn");
const stopBtn  = document.getElementById("stopBtn");
const endBtn   = document.getElementById("endBtn");

startBtn.onclick = startOperation;
stopBtn.onclick  = stopOperation;
endBtn.onclick   = endOperation;

/* ===== ボタン制御 ===== */
function updateButtons(){
  startBtn.disabled = state !== "idle";
  stopBtn.disabled  = state !== "operating";
  endBtn.disabled   = state !== "stopped";
}

/* ===== 座標 ===== */
function toDMS(deg,isLat){
  if(deg == null) return "--";
  const a=Math.abs(deg);
  const d=Math.floor(a);
  const m=Math.floor((a-d)*60);
  const s=(((a-d)*60-m)*60).toFixed(1);
  const dir=isLat?(deg>=0?"N":"S"):(deg>=0?"E":"W");
  return `${d}°${m}′${s}″${dir}`;
}

function logPosition(type){
  navigator.geolocation.getCurrentPosition(p=>{
    const lat=toDMS(p.coords.latitude,true);
    const lon=toDMS(p.coords.longitude,false);
    document.getElementById("lat").textContent=lat;
    document.getElementById("lon").textContent=lon;
    positionLogs.push({time:new Date().toLocaleString(),type,lat,lon});
    save();
  });
}

/* ===== 30分 ===== */
function start30minTimer(){
  clearTimeout(timerId);
  if(state!=="operating")return;

  const n=new Date(),t=new Date(n);
  if(n.getMinutes()<30)t.setMinutes(30,0,0);
  else t.setHours(n.getHours()+1,0,0,0);

  timerId=setTimeout(()=>{
    logPosition("30min");
    start30minTimer();
  },t-n);
}

/* ===== 銘柄入力（★修正済み） ===== */
function initBoxButtons(){
  document.querySelectorAll(".box-row").forEach(r=>{
    const box = r.querySelector("input.box"); // ← 必ず input
    const hai = r.querySelector("input.hai");

    r.querySelector("button.down.box").onclick = ()=>{
      box.value = Math.max(0, Number(box.value) - 1);
      save();
    };
    r.querySelector("button.up.box").onclick = ()=>{
      box.value = Number(box.value) + 1;
      save();
    };
    r.querySelector("button.down.hai").onclick = ()=>{
      hai.value = Math.max(0, Number(hai.value) - 1);
      save();
    };
    r.querySelector("button.up.hai").onclick = ()=>{
      hai.value = Number(hai.value) + 1;
      save();
    };
  });
}

/* ===== テーブル ===== */
function generateTable(){
  const tb=document.querySelector("#timeTable tbody");
  tb.innerHTML="";
  const base=new Date(); base.setMinutes(0,0,0);

  for(let i=0;i<12;i++){
    const h=new Date(base); h.setHours(base.getHours()+i);
    const tr=document.createElement("tr");
    tr.innerHTML=`
      <td>${h.getHours().toString().padStart(2,"0")}</td>
      <td><input type="checkbox"></td>
      <td class="catch-box"><button>▼</button><input value="0" readonly><button>▲</button></td>
      <td><input type="checkbox"></td>
      <td><input type="checkbox"></td>
      <td><input type="checkbox"></td>
    `;
    const cnt=tr.querySelector("input[readonly]");
    tr.querySelectorAll("button")[0].onclick=()=>{cnt.value=Math.max(0,+cnt.value-1);save();};
    tr.querySelectorAll("button")[1].onclick=()=>{cnt.value=+cnt.value+1;save();};
    tr.querySelectorAll("input[type=checkbox]").forEach(c=>c.onchange=save);
    tb.appendChild(tr);
  }
}

/* ===== 操業 ===== */
function startOperation(){
  state="operating";
  operationStartTime=new Date();
  document.getElementById("status").textContent=
    `${operationStartTime.getHours()}時${operationStartTime.getMinutes().toString().padStart(2,"0")}分から記録中`;
  generateTable();
  logPosition("ON");
  start30minTimer();
  updateButtons();
  save();
}

function stopOperation(){
  state="stopped";
  document.getElementById("status").textContent="操業終了";
  clearTimeout(timerId);
  logPosition("OFF");
  updateButtons();
  save();
}

/* ===== 提出 ===== */
function endOperation(){
  state="ended";

  const d=JSON.parse(localStorage.getItem(STORAGE_KEY));
  const lines=[];
  lines.push("■ スルメイカ操業ログ\n");

  lines.push("【銘柄別】");
  d.boxes.forEach(b=>{
    const sum=b.box*b.size+b.hai;
    lines.push(`${b.label}：${b.box}箱 ${b.hai}杯（${sum}杯）`);
  });

  lines.push("\n【時間帯別】");
  d.table.forEach(r=>{
    lines.push(`${r.time} 主:${r.main?"◯":"-"} 台数:${r.machine} イルカ:${r.iruka?"◯":"-"} サバ:${r.saba?"◯":"-"} イワシ:${r.iwashi?"◯":"-"}`);
  });

  lines.push("\n【位置ログ】");
  d.positionLogs.forEach(p=>{
    lines.push(`${p.time} [${p.type}] ${p.lat} / ${p.lon}`);
  });

  window.location.href=
    "mailto:alh840011998@gmail.com"+
    "?subject="+encodeURIComponent("【電子野帳】スルメイカ操業")+
    "&body="+encodeURIComponent(lines.join("\n"));

  localStorage.removeItem(STORAGE_KEY);
  updateButtons();
}

/* ===== 保存 ===== */
function save(){
  localStorage.setItem(STORAGE_KEY,JSON.stringify({
    state,
    operationStartTime,
    positionLogs,
    boxes:[...document.querySelectorAll(".box-row")].map(r=>({
      label:r.querySelector(".label").textContent,
      size:+r.dataset.size,
      box:+r.querySelector("input.box").value,
      hai:+r.querySelector("input.hai").value
    })),
    table:[...document.querySelectorAll("#timeTable tbody tr")].map(tr=>({
      time:tr.cells[0]?.textContent,
      main:tr.cells[1]?.querySelector("input")?.checked,
      machine:tr.querySelector("input[readonly]")?.value,
      iruka:tr.cells[3]?.querySelector("input")?.checked,
      saba:tr.cells[4]?.querySelector("input")?.checked,
      iwashi:tr.cells[5]?.querySelector("input")?.checked
    }))
  }));
}

/* ===== 起動 ===== */
window.onload=()=>{
  initBoxButtons();
  const raw=localStorage.getItem(STORAGE_KEY);
  if(raw){
    const d=JSON.parse(raw);
    state=d.state;
    operationStartTime=d.operationStartTime?new Date(d.operationStartTime):null;
    positionLogs=d.positionLogs||[];
    if(state==="operating"){
      document.getElementById("status").textContent=
        `${operationStartTime.getHours()}時${operationStartTime.getMinutes().toString().padStart(2,"0")}分から記録継続中`;
      generateTable();
      start30minTimer();
    }
    if(state==="stopped"){
      document.getElementById("status").textContent="操業終了";
      generateTable();
    }
  }
  updateButtons();
};

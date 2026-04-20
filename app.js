/* =====================
   状態管理
===================== */
let state = "idle";   // idle → towing → ended
let netCount = 1;
let logs = [];

let towStart = null;
let towEnd = null;

/* =====================
   DOM取得
===================== */
const btnStart  = document.getElementById("btnStart");
const btnEnd    = document.getElementById("btnEnd");
const btnSave   = document.getElementById("btnSave");
const btnSubmit = document.getElementById("btnSubmit");

const guideMsg  = document.getElementById("guideMsg");
const netTitle  = document.getElementById("netTitle");
const saveLabel = document.getElementById("saveLabel");
const logList   = document.getElementById("logList");

/* =====================
   UI更新
===================== */
function updateUI() {
  netTitle.textContent = `網入れ回数：${netCount}回目`;
  saveLabel.textContent = `${netCount}回目の網を記録`;

  btnStart.disabled = state !== "idle";
  btnEnd.disabled   = state !== "towing";
  btnSave.disabled  = state !== "ended";

  if (state === "idle") {
    guideMsg.textContent = "曳網開始を押してください";
  } else if (state === "towing") {
    guideMsg.textContent = "曳網終了を押してください";
  } else {
    guideMsg.textContent = "内容を確認して「網を記録」を押してください";
  }
}

/* =====================
   入力リセット
===================== */
function resetInputs() {
  katagani.value = 0;
  kuroko.value = 0;
  d_kuroko.value = 0;
  d_akako.value = 0;
  d_manjyu.value = 0;
  target.value = "";
}

/* =====================
   曳網開始
===================== */
btnStart.addEventListener("click", () => {
  navigator.geolocation.getCurrentPosition(pos => {
    towStart = {
      time: new Date().toTimeString().slice(0, 8),
      lat: pos.coords.latitude,
      lon: pos.coords.longitude
    };
    state = "towing";
    updateUI();
  }, () => {
    alert("位置情報が取得できません（開始）");
  });
});

/* =====================
   曳網終了
===================== */
btnEnd.addEventListener("click", () => {
  navigator.geolocation.getCurrentPosition(pos => {
    towEnd = {
      time: new Date().toTimeString().slice(0, 8),
      lat: pos.coords.latitude,
      lon: pos.coords.longitude
    };
    state = "ended";
    updateUI();
  }, () => {
    alert("位置情報が取得できません（終了）");
  });
});

/* =====================
   ログ記録
===================== */
btnSave.addEventListener("click", () => {
  if (!towStart || !towEnd) {
    alert("曳網開始と終了を行ってください");
    return;
  }

  const log = {
    net_count: netCount,

    start_time: towStart.time,
    start_lat: towStart.lat,
    start_lon: towStart.lon,

    end_time: towEnd.time,
    end_lat: towEnd.lat,
    end_lon: towEnd.lon,

    katagani: Number(katagani.value),
    kuroko: Number(kuroko.value),
    discard_kuroko: Number(d_kuroko.value),
    discard_akako: Number(d_akako.value),
    discard_manjyu: Number(d_manjyu.value),
    target: target.value
  };

  logs.push(log);
  addLogView(log);

  netCount++;
  state = "idle";
  towStart = null;
  towEnd = null;

  resetInputs();
  updateUI();
});

/* =====================
   ログ表示（位置も確認可）
===================== */
function addLogView(l) {
  if (logs.length === 1) {
    logList.innerHTML = "";
  }

  const div = document.createElement("div");
  div.className = "log-item";
  div.innerHTML =
    `<b>${l.net_count}回目</b> ${l.start_time}-${l.end_time}<br>` +
    `開始: ${l.start_lat.toFixed(4)}, ${l.start_lon.toFixed(4)}<br>` +
    `終了: ${l.end_lat.toFixed(4)}, ${l.end_lon.toFixed(4)}<br>` +
    `漁獲：カタ${l.katagani} クロ${l.kuroko}<br>` +
    `<span class="log-discard">投棄：クロ${l.discard_kuroko} ` +
    `アカ${l.discard_akako} マン${l.discard_manjyu}</span>`;

  logList.appendChild(div);
}

/* =====================
   野帳提出（Gmail作成）
===================== */
btnSubmit.addEventListener("click", () => {
  if (logs.length === 0) {
    alert("ログがありません");
    return;
  }

  // CSV作成（緯度経度込み）
  let csv =
    "net_count," +
    "start_time,start_lat,start_lon," +
    "end_time,end_lat,end_lon," +
    "katagani_mai,kuroko_mizugani_mai," +
    "discard_kuroko_mai,discard_akako_mai,discard_manjyu_mai\n";

  logs.forEach(l => {
    csv +=
      `${l.net_count},` +
      `${l.start_time},${l.start_lat},${l.start_lon},` +
      `${l.end_time},${l.end_lat},${l.end_lon},` +
      `${l.katagani},${l.kuroko},` +
      `${l.discard_kuroko},${l.discard_akako},${l.discard_manjyu}\n`;
  });

  const subject = encodeURIComponent("カニ電子野帳 提出");
  const body = encodeURIComponent(csv);

  // 提出先アドレスに変更
  window.location.href =
    `mailto:submit@example.com?subject=${subject}&body=${body}`;

  // 初期化
  logs = [];
  netCount = 1;
  state = "idle";
  logList.innerHTML = "まだ記録がありません";
  resetInputs();
  updateUI();
});

/* =====================
   初期化
===================== */
updateUI();

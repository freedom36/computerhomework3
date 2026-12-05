const BASE_URL = "";
const TIMEOUT = 8000;

const tipEl = document.getElementById("tip");
const tipText = document.getElementById("tipText");
const retryBtn = document.getElementById("retryBtn");
const expSelect = document.getElementById("expSelect");
const categorySelect = document.getElementById("categorySelect");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const resetBtn = document.getElementById("resetBtn");
const expInfoEl = document.getElementById("expInfo");
const backTopBtn = document.getElementById("backTop");
const themeToggle = document.getElementById("themeToggle");

let allExpList = [];
let currentExp = null;
let retryAction = null;

/* ============================================
   主题切换
   ============================================ */
const THEME_KEY = "huayan-theme";

function applyTheme(theme) {
  if (theme === "light") {
    document.body.classList.add("light");
    themeToggle.textContent = "☀️";
    themeToggle.title = "切换到霓虹暗色";
  } else {
    document.body.classList.remove("light");
    themeToggle.textContent = "🌙";
    themeToggle.title = "切换到浅色模式";
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (e) {
    saved = null;
  }
  applyTheme(saved === "light" ? "light" : "dark");
}

themeToggle.onclick = function () {
  const isLight = document.body.classList.contains("light");
  const next = isLight ? "dark" : "light";
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (e) {
    // 本地存储不可用时忽略，不影响切换
  }
  showToast(next === "light" ? "已切换到浅色模式" : "已切换到霓虹暗色", "success");
};

/* ============================================
   状态提示条
   ============================================ */
function setStatus(text, type, action) {
  tipEl.className = "status-bar " + (type || "loading");
  tipText.textContent = text;

  if (type === "error") {
    retryAction = typeof action === "function" ? action : loadExpList;
    retryBtn.classList.add("show");
  } else {
    retryAction = null;
    retryBtn.classList.remove("show");
  }
}

retryBtn.onclick = function () {
  if (typeof retryAction === "function") {
    retryAction();
  }
};

/* ============================================
   控件启用 / 禁用
   ============================================ */
function setControlsDisabled(disabled) {
  searchBtn.disabled = disabled;
  resetBtn.disabled = disabled;
  expSelect.disabled = disabled;
  categorySelect.disabled = disabled;
}

/* ============================================
   带超时的请求
   ============================================ */
async function fetchJSON(url) {
  const controller = new AbortController();
  const timer = setTimeout(function () {
    controller.abort();
  }, TIMEOUT);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error("服务器返回状态码 " + res.status);
    }
    return await res.json();
  } catch (e) {
    if (e.name === "AbortError") {
      throw new Error("请求超时，后端可能没有启动");
    }
    if (e instanceof TypeError) {
      throw new Error("数据加载失败，请检查网络后重试");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/* ============================================
   加载实验列表
   ============================================ */
async function loadExpList() {
  setStatus("正在加载实验数据……", "loading");
  setControlsDisabled(true);

  try {
    const json = await fetchJSON(BASE_URL + "/api/experiment-list");

    if (json.code !== 200) {
      throw new Error(json.msg || "接口返回异常");
    }

    allExpList = json.data || [];

    if (allExpList.length === 0) {
      setStatus("后端返回的实验列表是空的", "error", loadExpList);
      setControlsDisabled(false);
      return;
    }

    filterAndRender();
    setStatus("加载完成，共 " + allExpList.length + " 个实验", "success");
    setControlsDisabled(false);

  } catch (e) {
    console.error(e);
    setStatus(e.message || "实验列表加载失败", "error", loadExpList);
    setControlsDisabled(true);
    expInfoEl.innerHTML = "";
  }
}

/* ============================================
   分类 + 关键词过滤
   ============================================ */
function filterAndRender() {
  const catVal = categorySelect.value;
  const keyword = searchInput.value.trim().toLowerCase();

  let list = allExpList;

  if (catVal) {
    list = list.filter(function (item) {
      return item.category === catVal;
    });
  }

  if (keyword) {
    list = list.filter(function (item) {
      return matchExp(item, keyword);
    });
  }

  renderList(list);
  return list;
}

function renderList(list) {
  expSelect.innerHTML = '<option value="">--请选择实验--</option>';
  list.forEach(function (item) {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.innerText = item.category ? "[" + item.category + "] " + item.name : item.name;
    expSelect.appendChild(opt);
  });
}

function matchExp(item, keyword) {
  const name = (item.name || "").toLowerCase();
  if (name.indexOf(keyword) !== -1) return true;
  for (let i = 0; i < keyword.length; i++) {
    if (name.indexOf(keyword[i]) === -1) return false;
  }
  return true;
}

/* ============================================
   详情区：加载中 / 出错
   ============================================ */
function showDetailLoading() {
  expInfoEl.innerHTML =
    '<div class="loading-card">' +
      '<span class="spinner"></span>正在读取实验详情…' +
    '</div>';
}

function showDetailError(msg, id) {
  expInfoEl.innerHTML =
    '<div class="error-card">' +
      '<p>😢 ' + msg + '</p>' +
      '<button id="detailRetry" class="btn-retry-detail">重新加载</button>' +
    '</div>';
  const btn = document.getElementById("detailRetry");
  if (btn) {
    btn.onclick = function () {
      loadDetail(id);
    };
  }
}

/* ============================================
   加载详情
   ============================================ */
async function loadDetail(id) {
  setStatus("正在读取实验详情……", "loading");
  showDetailLoading();

  try {
    const ret = await fetchJSON(BASE_URL + "/api/experiment-info?id=" + id);

    if (ret.code !== 200) {
      showDetailError(ret.msg || "没有找到该实验", id);
      setStatus(ret.msg || "读取失败", "error", function () {
        loadDetail(id);
      });
      return;
    }

    const exp = ret.data;
    currentExp = exp;

    let stepHtml = "";
    if (exp.step) {
      const steps = exp.step.split("||");
      stepHtml = '<ol class="step-list">';
      steps.forEach(function (s) {
        stepHtml += "<li>" + s.trim() + "</li>";
      });
      stepHtml += "</ol>";
    }

    expInfoEl.innerHTML =
      '<div class="detail-bar">' +
        '<span class="detail-bar-title">📑 预习内容</span>' +
        '<button id="btnCopy" class="btn-copy">📋 复制全部内容</button>' +
      '</div>' +
      '<div class="section-card"><h3>🔬 实验名称</h3><p>' + (exp.name || "") +
        (exp.category ? ' 【' + exp.category + '】' : '') + '</p></div>' +
      '<div class="section-card"><h3>📖 实验原理</h3><p>' + (exp.principle || "") + '</p></div>' +
      '<div class="section-card"><h3>🧪 仪器与试剂</h3>' +
        '<p><strong>仪器：</strong>' + (exp.instrument || "") + '</p>' +
        '<p><strong>试剂：</strong>' + (exp.reagent || "") + '</p></div>' +
      '<div class="section-card"><h3>📝 实验步骤</h3>' + stepHtml + '</div>' +
      '<div class="section-card"><h3>📊 预期结果</h3><p>' + (exp.result || "") + '</p></div>' +
      '<div class="section-card caution"><h3>⚠️ 注意事项</h3><p>' + (exp.caution || "") + '</p></div>';

    const copyBtn = document.getElementById("btnCopy");
    if (copyBtn) {
      copyBtn.onclick = function () {
        copyCurrentExp(copyBtn);
      };
    }

    setStatus("详情加载成功", "success");

  } catch (e) {
    console.error(e);
    showDetailError(e.message || "读取实验详情失败", id);
    setStatus("详情加载失败", "error", function () {
      loadDetail(id);
    });
  }
}

/* ============================================
   复制功能
   ============================================ */
function buildCopyText(exp) {
  let text = "";
  if (exp.category) text += "【实验分类】" + exp.category + "\n";
  text += "【实验名称】" + (exp.name || "") + "\n\n";
  text += "【实验原理】" + (exp.principle || "") + "\n\n";
  text += "【仪器】" + (exp.instrument || "") + "\n\n";
  text += "【试剂】" + (exp.reagent || "") + "\n\n";
  text += "【实验步骤】\n";
  if (exp.step) {
    const steps = exp.step.split("||");
    steps.forEach(function (s, i) {
      text += (i + 1) + ". " + s.trim() + "\n";
    });
  }
  text += "\n【预期结果】" + (exp.result || "") + "\n\n";
  text += "【注意事项】" + (exp.caution || "") + "\n";
  return text;
}

function copyCurrentExp(btn) {
  if (!currentExp) {
    showToast("还没有打开任何实验", "warn");
    return;
  }
  const text = buildCopyText(currentExp);

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(function () {
      onCopySuccess(btn);
    }).catch(function () {
      fallbackCopy(text, btn);
    });
  } else {
    fallbackCopy(text, btn);
  }
}

function fallbackCopy(text, btn) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  ta.style.top = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    const ok = document.execCommand("copy");
    if (ok) {
      onCopySuccess(btn);
    } else {
      showToast("复制失败，请手动选择文本", "warn");
    }
  } catch (e) {
    showToast("复制失败，请手动选择文本", "warn");
    console.error(e);
  }
  document.body.removeChild(ta);
}

function onCopySuccess(btn) {
  if (btn) {
    const oldText = btn.innerHTML;
    btn.innerHTML = "✅ 已复制";
    btn.classList.add("copied");
    setTimeout(function () {
      btn.innerHTML = oldText;
      btn.classList.remove("copied");
    }, 1800);
  }
  showToast("已复制到剪贴板，可直接粘贴进预习报告", "success");
}

/* ============================================
   顶部浮窗提示
   ============================================ */
let toastTimer = null;
function showToast(msg, type) {
  let toast = document.getElementById("toastBox");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toastBox";
    document.body.appendChild(toast);
  }
  toast.className = "toast " + (type || "success");
  toast.textContent = msg;
  void toast.offsetWidth;
  toast.classList.add("show");

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("show");
  }, 2200);
}

/* ============================================
   搜索 / 重置
   ============================================ */
function doSearch() {
  const list = filterAndRender();

  if (list.length === 0) {
    expInfoEl.innerHTML = '<p class="no-result">没有找到匹配的实验，换个关键词试试</p>';
    setStatus("没有匹配结果", "error");
    return;
  }

  setStatus("找到 " + list.length + " 个相关实验", "success");
  expSelect.value = list[0].id;
  loadDetail(list[0].id);
}

function doReset() {
  searchInput.value = "";
  categorySelect.value = "";
  filterAndRender();
  expSelect.value = "";
  expInfoEl.innerHTML = "";
  currentExp = null;
  setStatus("已重置，共 " + allExpList.length + " 个实验", "success");
}

/* ============================================
   事件绑定
   ============================================ */
searchBtn.onclick = doSearch;
resetBtn.onclick = doReset;

searchInput.addEventListener("keydown", function (e) {
  if (e.key === "Enter") doSearch();
});

searchInput.addEventListener("input", function () {
  if (allExpList.length === 0) return;
  filterAndRender();
});

categorySelect.onchange = function () {
  if (allExpList.length === 0) return;
  filterAndRender();
  expInfoEl.innerHTML = "";
  currentExp = null;
  setStatus("已切换到 " + (this.value || "全部分类"), "success");
};

expSelect.onchange = function () {
  const id = this.value;
  if (!id) {
    expInfoEl.innerHTML = "";
    currentExp = null;
    return;
  }
  loadDetail(id);
};

/* ============================================
   返回顶部
   ============================================ */
window.addEventListener("scroll", function () {
  if (window.scrollY > 260) {
    backTopBtn.classList.add("show");
  } else {
    backTopBtn.classList.remove("show");
  }
});

backTopBtn.onclick = function () {
  window.scrollTo({ top: 0, behavior: "smooth" });
};

/* ============================================
   启动
   ============================================ */
initTheme();
loadExpList();

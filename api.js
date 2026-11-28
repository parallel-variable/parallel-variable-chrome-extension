const PV_BASE_URL = "https://api.parallelvariable.com";
const PV_API_PREFIX = "/api/open-platform/v1";
const PV_CONSOLE_URL = "https://parallelvariable.com/console";
const STORAGE_API_KEY = "pv_api_key";

class PvApiError extends Error {
  constructor({ status = 0, code = "API_ERROR", message = "请求失败", details = {}, actionUrl = "", actionLabel = "" }) {
    super(message);
    this.name = "PvApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.actionUrl = actionUrl;
    this.actionLabel = actionLabel;
  }
}

function getStoredApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_API_KEY], (res) => {
      resolve(typeof res[STORAGE_API_KEY] === "string" ? res[STORAGE_API_KEY].trim() : "");
    });
  });
}

function setStoredApiKey(apiKey) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_API_KEY]: (apiKey || "").trim() }, () => resolve());
  });
}

function clearStoredApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.remove([STORAGE_API_KEY], () => resolve());
  });
}

async function pvRequest(method, path, { query = null, body = null } = {}) {
  const apiKey = await getStoredApiKey();
  if (!apiKey) {
    throw new PvApiError({
      status: 401,
      code: "API_KEY_NOT_CONFIGURED",
      message: "请先点击右上角「设置 API Key」配置您的平行变量开放平台密钥。",
      actionUrl: PV_CONSOLE_URL,
      actionLabel: "前往官网领 Key / 充值",
    });
  }

  let url = `${PV_BASE_URL}${PV_API_PREFIX}${path.startsWith("/") ? path : "/" + path}`;
  if (query && typeof query === "object") {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") {
        params.set(k, String(v));
      }
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  const init = { method: method.toUpperCase(), headers };
  if (body !== null && body !== undefined) {
    headers["Content-Type"] = "application/json; charset=utf-8";
    init.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new PvApiError({
      status: 503,
      code: "NETWORK_ERROR",
      message: "网络连接异常，无法访问平行变量开放平台，请检查网络后重试。",
    });
  }

  let parsed = null;
  try {
    parsed = await response.json();
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const errObj = parsed && typeof parsed.error === "object" ? parsed.error : {};
    const code = String(errObj.code || "API_ERROR");
    let message = String(errObj.message || `请求失败（HTTP ${response.status}）`);
    let actionUrl = "";
    let actionLabel = "";

    if (code === "POLICY_WHITELIST_REQUIRED") {
      message = "公共政策推演（PUBLIC_POLICY）仅对已实名开通白名单的政企/科研账号开放。";
      actionUrl = PV_CONSOLE_URL;
      actionLabel = "前往官网申请白名单";
    } else if (code === "INSUFFICIENT_MINIMUM_START_BALANCE" || code === "INSUFFICIENT_BALANCE") {
      message = "推演点数余额不足（启动推演需账户可用余额 ≥ 10.00 点），请先前往控制台充值。";
      actionUrl = PV_CONSOLE_URL;
      actionLabel = "前往控制台充值";
    } else if (code === "UNAUTHENTICATED") {
      message = "API Key 无效或已失效，请在设置中更新正确的密钥。";
      actionUrl = PV_CONSOLE_URL;
      actionLabel = "前往控制台管理 Key";
    } else if (code === "ACCOUNT_FROZEN") {
      message = "当前账号已被风控冻结，请联系平台客服处理。";
      actionUrl = PV_CONSOLE_URL;
      actionLabel = "查看控制台";
    }

    throw new PvApiError({
      status: response.status,
      code,
      message,
      details: errObj,
      actionUrl,
      actionLabel,
    });
  }

  return parsed && typeof parsed.data === "object" ? parsed.data : parsed || {};
}

const PvApi = {
  CONSOLE_URL: PV_CONSOLE_URL,
  PvApiError,
  getStoredApiKey,
  setStoredApiKey,
  clearStoredApiKey,
  listRegions: () => pvRequest("GET", "/regions"),
  getTargetingOptions: () => pvRequest("GET", "/targeting/options"),
  getAccountBalance: () => pvRequest("GET", "/account/balance"),
  getAccountEntitlements: () => pvRequest("GET", "/account/entitlements"),
  clarifyScenario: (payload) => pvRequest("POST", "/scenarios/clarify", { body: payload }),
  estimatePopulation: (payload) => pvRequest("POST", "/populations/plan", { body: payload }),
  createPipeline: (payload) => pvRequest("POST", "/pipelines", { body: payload }),
  confirmPopulation: (pipelineId) =>
    pvRequest("POST", `/pipelines/${encodeURIComponent(pipelineId)}/confirm-population`),
  launchPipeline: (pipelineId) =>
    pvRequest("POST", `/pipelines/${encodeURIComponent(pipelineId)}/launch`),
  getPipeline: (pipelineId) => pvRequest("GET", `/pipelines/${encodeURIComponent(pipelineId)}`),
  getPipelineObservations: (pipelineId, limit = 100) =>
    pvRequest("GET", `/pipelines/${encodeURIComponent(pipelineId)}/observations`, {
      query: { limit, offset: 0 },
    }),
};

window.PvApi = PvApi;

(() => {
  const PENDING_SELECTION_KEY = "pv_pending_selection";
  const POLL_INTERVAL_MS = 3000;

  const state = {
    clarifiedCategory: null,
    clarifiedGoals: [],
    clarifiedPriceYuan: null,
    maxSampleSize: 1000,
    activePipelineId: null,
    pollTimer: null,
    estimateTimer: null,
  };

  const els = {
    pointsBadge: document.getElementById("pointsBadge"),
    planBadge: document.getElementById("planBadge"),
    toggleSettingsBtn: document.getElementById("toggleSettingsBtn"),
    settingsDrawer: document.getElementById("settingsDrawer"),
    apiKeyInput: document.getElementById("apiKeyInput"),
    saveKeyBtn: document.getElementById("saveKeyBtn"),
    clearKeyBtn: document.getElementById("clearKeyBtn"),
    alertBox: document.getElementById("alertBox"),
    alertText: document.getElementById("alertText"),
    alertAction: document.getElementById("alertAction"),
    descriptionInput: document.getElementById("descriptionInput"),
    clarifyBtn: document.getElementById("clarifyBtn"),
    clarifySummary: document.getElementById("clarifySummary"),
    populationBadge: document.getElementById("populationBadge"),
    regionSelect: document.getElementById("regionSelect"),
    sampleSizeInput: document.getElementById("sampleSizeInput"),
    stepsInput: document.getElementById("stepsInput"),
    stepUnitSelect: document.getElementById("stepUnitSelect"),
    genderSelect: document.getElementById("genderSelect"),
    ageMinInput: document.getElementById("ageMinInput"),
    ageMaxInput: document.getElementById("ageMaxInput"),
    educationGroup: document.getElementById("educationGroup"),
    narrowWarning: document.getElementById("narrowWarning"),
    costEstimateText: document.getElementById("costEstimateText"),
    confirmSpendCheckbox: document.getElementById("confirmSpendCheckbox"),
    launchBtn: document.getElementById("launchBtn"),
    resultSection: document.getElementById("resultSection"),
    pipelineStateBadge: document.getElementById("pipelineStateBadge"),
    progressBar: document.getElementById("progressBar"),
    progressText: document.getElementById("progressText"),
    metricsGrid: document.getElementById("metricsGrid"),
    stanceSection: document.getElementById("stanceSection"),
    heatSection: document.getElementById("heatSection"),
    quotesSection: document.getElementById("quotesSection"),
  };

  function showAlert(message, actionUrl = "", actionLabel = "") {
    els.alertText.textContent = message;
    if (actionUrl && actionLabel) {
      els.alertAction.href = actionUrl;
      els.alertAction.textContent = `${actionLabel} ↗`;
      els.alertAction.classList.remove("hidden");
    } else {
      els.alertAction.classList.add("hidden");
    }
    els.alertBox.classList.remove("hidden");
  }

  function hideAlert() {
    els.alertBox.classList.add("hidden");
  }

  function handleError(err) {
    if (err && err.name === "PvApiError") {
      showAlert(err.message, err.actionUrl, err.actionLabel);
      if (err.code === "API_KEY_NOT_CONFIGURED" || err.code === "UNAUTHENTICATED") {
        els.settingsDrawer.classList.remove("hidden");
      }
      return;
    }
    showAlert(err && err.message ? err.message : "操作失败，请稍后重试。");
  }

  function planLabel(planTier) {
    if (planTier === "ENTERPRISE_PRO") return "企业专业版";
    if (planTier === "CUSTOM") return "定制版";
    return "体验版";
  }

  function stateLabel(st) {
    const map = {
      QUEUED: "排队中",
      RUNNING: "推演中",
      COMPLETED: "已完成",
      CANCELLED: "已取消",
      PAUSED_INSUFFICIENT_BALANCE: "余额不足已暂停",
      PAUSED_INSUFFICIENT_POPULATION: "人数不足待确认",
      NO_MATCHED_POPULATION: "无匹配居民",
      FAILED: "推演失败",
    };
    return map[st] || st || "处理中";
  }

  function getSelectedEducationLevels() {
    const checked = els.educationGroup.querySelectorAll('input[type="checkbox"]:checked');
    return Array.from(checked).map((el) => el.value);
  }

  function collectFilterPayload() {
    const payload = {
      region_code: els.regionSelect.value || "110105",
      requested_sample_size: Math.max(1, parseInt(els.sampleSizeInput.value || "30", 10) || 30),
    };
    const gender = els.genderSelect.value;
    if (gender && gender !== "ALL") payload.gender = gender;

    const ageMin = parseInt(els.ageMinInput.value, 10);
    const ageMax = parseInt(els.ageMaxInput.value, 10);
    if (!Number.isNaN(ageMin)) payload.age_min = ageMin;
    if (!Number.isNaN(ageMax)) payload.age_max = ageMax;

    const edus = getSelectedEducationLevels();
    if (edus.length > 0) payload.education_levels = edus;
    return payload;
  }

  function updateCostEstimate() {
    const sample = Math.max(1, parseInt(els.sampleSizeInput.value || "30", 10) || 30);
    const steps = Math.max(1, Math.min(31, parseInt(els.stepsInput.value || "7", 10) || 7));
    // Exposure ~ 0.002 yuan/step + Decision ~ 0.05 yuan/effective decision (typical 15%-35% decision ratio)
    const lowYuan = (sample * steps * (0.002 * 0.5 + 0.05 * 0.12)).toFixed(2);
    const highYuan = (sample * steps * (0.002 * 0.8 + 0.05 * 0.35)).toFixed(2);
    els.costEstimateText.textContent = `约 ${lowYuan} ~ ${highYuan} 点（1 点 = ¥1，按实际触达与决策据实扣除）`;
  }

  function syncLaunchButton() {
    const hasDesc = els.descriptionInput.value.trim().length > 0;
    els.launchBtn.disabled = !(hasDesc && els.confirmSpendCheckbox.checked);
  }

  async function refreshAccountAndRegions() {
    const key = await window.PvApi.getStoredApiKey();
    if (!key) {
      els.pointsBadge.textContent = "余额 -- 点";
      els.planBadge.textContent = "未配置 Key";
      els.settingsDrawer.classList.remove("hidden");
      populateRegions([{ region_code: "110105", region_name: "北京市朝阳区" }]);
      return;
    }

    hideAlert();
    try {
      const [bal, ent, regData] = await Promise.all([
        window.PvApi.getAccountBalance(),
        window.PvApi.getAccountEntitlements(),
        window.PvApi.listRegions(),
      ]);

      const totalFen = Number(bal.total_spendable_fen ?? bal.available_fen ?? 0);
      els.pointsBadge.textContent = `余额 ${(totalFen / 100).toFixed(2)} 点`;
      els.planBadge.textContent = planLabel(ent.plan_tier);
      if (ent.max_sample_size) {
        state.maxSampleSize = Number(ent.max_sample_size);
        els.sampleSizeInput.max = String(state.maxSampleSize);
      }

      const regions = Array.isArray(regData.regions)
        ? regData.regions.filter((r) => r.enabled !== false)
        : [{ region_code: "110105", region_name: "北京市朝阳区" }];
      populateRegions(regions);
      schedulePopulationEstimate(50);
    } catch (err) {
      handleError(err);
    }
  }

  function populateRegions(regions) {
    const prev = els.regionSelect.value;
    els.regionSelect.innerHTML = "";
    const list = regions.length > 0 ? regions : [{ region_code: "110105", region_name: "北京市朝阳区" }];
    for (const r of list) {
      const opt = document.createElement("option");
      opt.value = r.region_code;
      opt.textContent = `${r.region_name || r.region_code} (${r.region_code})`;
      els.regionSelect.appendChild(opt);
    }
    if (prev && Array.from(els.regionSelect.options).some((o) => o.value === prev)) {
      els.regionSelect.value = prev;
    }
  }

  function schedulePopulationEstimate(delayMs = 350) {
    if (state.estimateTimer) clearTimeout(state.estimateTimer);
    state.estimateTimer = setTimeout(runPopulationEstimate, delayMs);
  }

  async function runPopulationEstimate() {
    const key = await window.PvApi.getStoredApiKey();
    if (!key) {
      els.populationBadge.textContent = "配置 Key 后免费预估";
      return;
    }
    els.populationBadge.textContent = "正在免费预估...";
    els.narrowWarning.classList.add("hidden");
    try {
      const res = await window.PvApi.estimatePopulation(collectFilterPayload());
      const count = Number(res.matched_count ?? res.available_population_count ?? 0);
      els.populationBadge.textContent = `预计覆盖 ${count.toLocaleString("zh-CN")} 名数字居民`;
      if (res.is_narrow && res.narrowing_warning) {
        els.narrowWarning.textContent = `提示：${res.narrowing_warning}`;
        els.narrowWarning.classList.remove("hidden");
      } else if (res.can_fulfill_requested_sample === false) {
        els.narrowWarning.textContent = `当前筛选覆盖人数（${count}）少于目标样本量，建议放宽筛选条件。`;
        els.narrowWarning.classList.remove("hidden");
      }
    } catch (err) {
      els.populationBadge.textContent = "预估暂不可用";
      if (err && err.code !== "API_KEY_NOT_CONFIGURED") {
        handleError(err);
      }
    }
  }

  async function runClarify() {
    const desc = els.descriptionInput.value.trim();
    if (!desc) {
      showAlert("请先输入或划选需要测试的商业构想或社会议题。");
      return;
    }
    hideAlert();
    els.clarifyBtn.disabled = true;
    els.clarifyBtn.textContent = "拆解中...";
    try {
      const res = await window.PvApi.clarifyScenario({
        description: desc,
        region_code: els.regionSelect.value || "110105",
      });

      if (res.supported === false) {
        if (res.policy_whitelist_required || res.status === "POLICY_WHITELIST_REQUIRED") {
          showAlert(
            "该构想属于高敏公共政策推演（PUBLIC_POLICY），需政企/科研实名白名单后方可发起。",
            window.PvApi.CONSOLE_URL,
            "前往官网申请白名单"
          );
        } else {
          showAlert(res.reason || res.message || "该场景暂不在开放平台 1.0 支持范围内。");
        }
        return;
      }

      state.clarifiedCategory = res.scenario_category || null;
      state.clarifiedGoals = Array.isArray(res.recommended_observation_goals)
        ? res.recommended_observation_goals
        : [];
      state.clarifiedPriceYuan =
        res.extracted_facts && typeof res.extracted_facts.price_yuan === "number"
          ? res.extracted_facts.price_yuan
          : null;

      if (res.recommended_step_unit) {
        els.stepUnitSelect.value = res.recommended_step_unit;
      }
      if (res.recommended_step_count) {
        els.stepsInput.value = String(res.recommended_step_count);
      }
      const recAgeMin = res.recommended_age_min ?? (res.extracted_facts && res.extracted_facts.recommended_age_min);
      if (typeof recAgeMin === "number" && !els.ageMinInput.value) {
        els.ageMinInput.value = String(recAgeMin);
      }

      updateCostEstimate();
      schedulePopulationEstimate(100);

      els.clarifySummary.innerHTML = "";
      const head = document.createElement("div");
      head.innerHTML = "";
      const strong = document.createElement("strong");
      strong.textContent = `已识别场景：${res.scenario_category || "通用推演"}`;
      head.appendChild(strong);
      const stepSpan = document.createElement("span");
      stepSpan.textContent = ` · 推荐 ${res.recommended_step_count || els.stepsInput.value} ${res.recommended_step_unit || "DAY"}`;
      head.appendChild(stepSpan);
      els.clarifySummary.appendChild(head);

      if (state.clarifiedGoals.length > 0) {
        const ul = document.createElement("ul");
        for (const g of state.clarifiedGoals.slice(0, 5)) {
          const li = document.createElement("li");
          li.textContent = g;
          ul.appendChild(li);
        }
        els.clarifySummary.appendChild(ul);
      }
      els.clarifySummary.classList.remove("hidden");
    } catch (err) {
      handleError(err);
    } finally {
      els.clarifyBtn.disabled = false;
      els.clarifyBtn.textContent = "AI 拆解方案";
    }
  }

  function stopPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  async function launchSimulation() {
    const desc = els.descriptionInput.value.trim();
    if (!desc) return;
    hideAlert();
    stopPolling();

    const filter = collectFilterPayload();
    const payload = {
      description: desc,
      region_code: filter.region_code,
      sample_size: filter.requested_sample_size,
      observation_days: Math.max(1, Math.min(31, parseInt(els.stepsInput.value || "7", 10) || 7)),
      step_unit: els.stepUnitSelect.value || "DAY",
    };
    if (filter.gender) payload.gender = filter.gender;
    if (filter.age_min !== undefined) payload.age_min = filter.age_min;
    if (filter.age_max !== undefined) payload.age_max = filter.age_max;
    if (filter.education_levels) payload.education_levels = filter.education_levels;
    if (state.clarifiedCategory) payload.scenario_category = state.clarifiedCategory;
    if (state.clarifiedGoals.length > 0) payload.observation_goals = state.clarifiedGoals.slice(0, 8);
    if (typeof state.clarifiedPriceYuan === "number") payload.price_yuan = state.clarifiedPriceYuan;

    els.launchBtn.disabled = true;
    els.launchBtn.textContent = "正在创建并提交排队...";
    try {
      let created = await window.PvApi.createPipeline(payload);
      const pipelineId = created.pipeline_id;
      if (created.state === "NO_MATCHED_POPULATION") {
        showAlert("未匹配到符合条件的数字居民，请放宽筛选条件后重试。");
        return;
      }
      if (created.state === "PAUSED_INSUFFICIENT_POPULATION") {
        created = await window.PvApi.confirmPopulation(pipelineId);
      }
      await window.PvApi.launchPipeline(pipelineId);

      state.activePipelineId = pipelineId;
      els.resultSection.classList.remove("hidden");
      await pollPipelineOnce();
      state.pollTimer = setInterval(pollPipelineOnce, POLL_INTERVAL_MS);
    } catch (err) {
      handleError(err);
    } finally {
      els.launchBtn.textContent = "确认消耗点数并开始推演";
      syncLaunchButton();
    }
  }

  async function pollPipelineOnce() {
    if (!state.activePipelineId) return;
    try {
      const p = await window.PvApi.getPipeline(state.activePipelineId);
      let obs = null;
      try {
        obs = await window.PvApi.getPipelineObservations(state.activePipelineId, 100);
      } catch {
        obs = null;
      }
      renderResults(p, obs);

      if (["COMPLETED", "CANCELLED", "FAILED", "PAUSED_INSUFFICIENT_BALANCE"].includes(p.state)) {
        stopPolling();
        refreshAccountAndRegions();
        if (p.state === "PAUSED_INSUFFICIENT_BALANCE") {
          showAlert(
            "推演过程中余额不足已自动暂停，请前往官网充值后再续跑。",
            window.PvApi.CONSOLE_URL,
            "前往控制台充值"
          );
        }
      }
    } catch (err) {
      stopPolling();
      handleError(err);
    }
  }

  function pct(val) {
    return `${(Number(val || 0) * 100).toFixed(1)}%`;
  }

  function renderResults(pipeline, obs) {
    const st = pipeline.state;
    els.pipelineStateBadge.textContent = stateLabel(st);
    const totalSteps = Math.max(1, Number(pipeline.observation_days || 1));
    const doneSteps = Number(pipeline.completed_days || 0);
    const ratio = st === "COMPLETED" ? 100 : Math.max(8, Math.min(95, Math.round((doneSteps / totalSteps) * 100)));
    els.progressBar.style.width = `${ratio}%`;
    const chargedYuan = pipeline.billing ? (Number(pipeline.billing.total_charged_fen || 0) / 100).toFixed(2) : "0.00";
    els.progressText.textContent = `进度：${doneSteps}/${totalSteps} 步 · 已消耗 ${chargedYuan} 点 · 任务 ${pipeline.pipeline_id}`;

    // Unique resident metrics
    els.metricsGrid.innerHTML = "";
    const uniq = obs && obs.unique_resident_summary ? obs.unique_resident_summary : null;
    const cards = uniq
      ? [
          { label: "独立样本人数", val: `${uniq.sample_size ?? pipeline.final_sample_size ?? "-"} 人` },
          { label: "独立触达率", val: pct(uniq.unique_reached_rate) },
          { label: "有效决策率", val: pct(uniq.unique_decision_rate) },
          { label: "采取行动人数", val: `${uniq.unique_take_action_count ?? 0} 人 (${pct(uniq.unique_take_action_rate)})` },
        ]
      : [
          { label: "样本人数", val: `${pipeline.final_sample_size ?? pipeline.requested_sample_size ?? "-"} 人` },
          { label: "当前状态", val: stateLabel(st) },
        ];
    for (const c of cards) {
      const div = document.createElement("div");
      div.className = "metric-card";
      const l = document.createElement("div");
      l.className = "metric-label";
      l.textContent = c.label;
      const v = document.createElement("div");
      v.className = "metric-val";
      v.textContent = c.val;
      div.appendChild(l);
      div.appendChild(v);
      els.metricsGrid.appendChild(div);
    }

    // Stance bar & hot-search potential
    const social = obs && obs.social_summary ? obs.social_summary : null;
    if (social && social.stance_distribution) {
      const s = Number(social.stance_distribution.SUPPORT || 0);
      const n = Number(social.stance_distribution.NEUTRAL || 0);
      const o = Number(social.stance_distribution.OPPOSE || 0);
      els.stanceSection.innerHTML = "";
      const title = document.createElement("div");
      title.className = "sub-title";
      title.textContent = "居民态度分布";
      const bar = document.createElement("div");
      bar.className = "bar-row";
      const b1 = document.createElement("div");
      b1.className = "bar-support";
      b1.style.width = `${(s * 100).toFixed(1)}%`;
      const b2 = document.createElement("div");
      b2.className = "bar-neutral";
      b2.style.width = `${(n * 100).toFixed(1)}%`;
      const b3 = document.createElement("div");
      b3.className = "bar-oppose";
      b3.style.width = `${(o * 100).toFixed(1)}%`;
      bar.append(b1, b2, b3);
      const legend = document.createElement("div");
      legend.className = "bar-legend";
      legend.textContent = `支持 ${pct(s)} · 中立 ${pct(n)} · 反对 ${pct(o)}`;
      els.stanceSection.append(title, bar, legend);
      els.stanceSection.classList.remove("hidden");
    } else {
      els.stanceSection.classList.add("hidden");
    }

    if (social && social.public_opinion_heat) {
      const heat = social.public_opinion_heat;
      els.heatSection.innerHTML = "";
      const title = document.createElement("div");
      title.className = "sub-title";
      title.textContent = "舆情热搜潜质评级";
      const body = document.createElement("div");
      body.textContent = `评级：${heat.hot_search_potential || "LOW"} · 公开讨论率 ${pct(heat.public_post_rate)} · 极化指数 ${Number(heat.polarization_index || 0).toFixed(2)}`;
      els.heatSection.append(title, body);
      els.heatSection.classList.remove("hidden");
    } else {
      els.heatSection.classList.add("hidden");
    }

    // Featured resident quotes
    const items = obs && Array.isArray(obs.items) ? obs.items : [];
    const quotes = items.filter((it) => Array.isArray(it.what_resident_said) && it.what_resident_said.length > 0).slice(0, 8);
    if (quotes.length > 0) {
      els.quotesSection.innerHTML = "";
      const title = document.createElement("div");
      title.className = "sub-title";
      title.textContent = `精选数字居民原话（已脱敏，展示 ${quotes.length} 条）`;
      els.quotesSection.appendChild(title);

      for (const q of quotes) {
        const card = document.createElement("div");
        card.className = "quote-card";
        const prof = q.resident_profile || {};
        const sexLabel = prof.sex === "male" ? "男" : prof.sex === "female" ? "女" : "";
        const ageLabel = prof.age ? `${prof.age}岁` : "";
        const occLabel = prof.occupation_label || prof.primary_activity || "";
        const meta = document.createElement("div");
        meta.className = "quote-meta";
        meta.textContent = `${[ageLabel, sexLabel, occLabel].filter(Boolean).join(" · ") || "脱敏居民"} | 第 ${q.day_index || 1} 步`;
        const text = document.createElement("div");
        text.className = "quote-text";
        text.textContent = `“${q.what_resident_said.join(" ")}”`;
        card.append(meta, text);
        els.quotesSection.appendChild(card);
      }
      els.quotesSection.classList.remove("hidden");
    } else {
      els.quotesSection.classList.add("hidden");
    }
  }

  function applyPendingSelection(payload) {
    if (payload && typeof payload.text === "string" && payload.text.trim()) {
      els.descriptionInput.value = payload.text.trim();
      syncLaunchButton();
    }
  }

  function bindEvents() {
    els.toggleSettingsBtn.addEventListener("click", () => {
      els.settingsDrawer.classList.toggle("hidden");
    });

    els.saveKeyBtn.addEventListener("click", async () => {
      const val = els.apiKeyInput.value.trim();
      if (!val) {
        showAlert("请输入有效的平行变量 API Key。");
        return;
      }
      await window.PvApi.setStoredApiKey(val);
      els.apiKeyInput.value = "";
      els.settingsDrawer.classList.add("hidden");
      await refreshAccountAndRegions();
    });

    els.clearKeyBtn.addEventListener("click", async () => {
      await window.PvApi.clearStoredApiKey();
      els.pointsBadge.textContent = "余额 -- 点";
      els.planBadge.textContent = "未配置 Key";
      showAlert("已清除本地 API Key。", window.PvApi.CONSOLE_URL, "前往官网管理 Key");
    });

    els.clarifyBtn.addEventListener("click", runClarify);
    els.launchBtn.addEventListener("click", launchSimulation);
    els.descriptionInput.addEventListener("input", syncLaunchButton);
    els.confirmSpendCheckbox.addEventListener("change", syncLaunchButton);

    const filterInputs = [
      els.regionSelect,
      els.sampleSizeInput,
      els.stepsInput,
      els.stepUnitSelect,
      els.genderSelect,
      els.ageMinInput,
      els.ageMaxInput,
    ];
    for (const el of filterInputs) {
      el.addEventListener("change", () => {
        updateCostEstimate();
        schedulePopulationEstimate();
      });
    }
    els.educationGroup.addEventListener("change", () => schedulePopulationEstimate());

    if (chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((msg) => {
        if (msg && msg.type === "PV_SELECTION_UPDATED") {
          applyPendingSelection(msg.payload);
        }
      });
    }
  }

  async function init() {
    bindEvents();
    updateCostEstimate();
    chrome.storage.local.get([PENDING_SELECTION_KEY], (res) => {
      if (res && res[PENDING_SELECTION_KEY]) {
        applyPendingSelection(res[PENDING_SELECTION_KEY]);
      }
    });
    await refreshAccountAndRegions();
    syncLaunchButton();
  }

  init();
})();

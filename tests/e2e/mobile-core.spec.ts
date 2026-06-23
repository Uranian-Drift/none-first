import { expect, test } from "@playwright/test";

async function onboard(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "继续设置" }).click();
  await page.getByRole("button", { name: "继续" }).click();
  await page.getByRole("button", { name: "进入今日" }).click();
}

test("mobile onboarding, record persistence, history edit, export, navigation and AI states", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/ai/status", async (route) => {
    await route.fulfill({ json: { configured: false, defaultModel: "deepseek-v4-flash", proModelAvailable: false } });
  });
  await page.goto("/");
  await expect(page.getByText("情绪自主与关系训练系统")).toBeVisible();
  await page.getByRole("button", { name: "继续设置" }).click();
  await page.getByRole("button", { name: "继续" }).click();
  await page.getByRole("button", { name: "进入今日" }).click();

  await expect(page.getByText(/NEON BOND/)).toBeVisible();
  await expect(page.getByText("今日训练")).toBeVisible();
  await page.getByRole("button", { name: "今日训练已完成" }).click();
  await page.getByLabel("实际训练分钟数").fill("5");
  await page.getByLabel("一句话总结").fill("完成了第一天，孤独感可以被记录。");
  await page.getByRole("button", { name: /保存记录/ }).click();
  await expect(page.getByText("今日记录已保存。")).toBeVisible();

  await page.reload();
  await expect(page.getByText("今日已保存")).toBeVisible();

  await page.getByRole("link", { name: /训练/ }).click();
  await page.getByRole("link", { name: "历史" }).click();
  await expect(page.getByText("完成了第一天")).toBeVisible();
  await page.getByLabel("编辑").first().click();
  await page.getByLabel("一句话总结").fill("历史页编辑后的总结。");
  await page.getByRole("button", { name: "保存编辑" }).click();
  await expect(page.getByText("历史记录已更新。")).toBeVisible();

  await page.getByRole("link", { name: /设置/ }).click();
  await expect(page.getByText("API配置状态：未配置")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /导出全部Markdown/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/NEON-ANCHOR-\d{4}-\d{2}-\d{2}\.md/);

  await page.getByRole("link", { name: /训练/ }).click();
  await page.getByRole("link", { name: "趋势" }).click();
  await expect(page.getByText("记录不足，暂不判断趋势")).toBeVisible();
  await page.getByRole("link", { name: /AI陪练/ }).click();
  await expect(page.getByText("暂无今日AI报告")).toBeVisible();

  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

test("AI analyze mock success and failure are visible", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/ai/status", async (route) => {
    await route.fulfill({ json: { configured: true, defaultModel: "deepseek-v4-flash", proModelAvailable: true } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "继续设置" }).click();
  await page.getByRole("button", { name: "启用AI分析" }).click();
  await page.getByRole("button", { name: "继续" }).click();
  await page.getByRole("button", { name: "进入今日" }).click();
  await page.getByRole("button", { name: "今日训练已完成" }).click();
  await page.getByLabel("实际训练分钟数").fill("5");
  await page.getByLabel("一句话总结").fill("用于AI mock的记录。");

  await page.route("**/api/ai/analyze", async (route) => {
    await route.fulfill({
      json: {
        analysis: {
          version: "1.0",
          analysisDate: "2026-06-18",
          model: "deepseek-v4-flash",
          dataWindow: { startDate: "2026-06-18", endDate: "2026-06-18", recordCount: 1 },
          confidence: "low",
          headline: "mock AI报告",
          briefValidation: "这条记录足以做当天复盘。",
          tendency: "insufficient_data",
          observations: [],
          behaviorLoop: null,
          progressSignals: [],
          attentionSignals: [],
          actions: [],
          reflectionQuestion: "今天的触发是什么？",
          weeklyFocus: "继续记录",
          safety: { level: "none", message: "" },
          sourceHash: "mock",
          createdAt: "2026-06-18T12:00:00.000Z",
          usage: {}
        }
      }
    });
  });
  await page.getByRole("button", { name: /AI分析/ }).click();
  await page.getByRole("button", { name: "确认并分析" }).click();
  await expect(page.getByText("mock AI报告")).toBeVisible();

  await page.route("**/api/ai/analyze", async (route) => {
    await route.fulfill({ status: 503, json: { error: "AI分析暂不可用" } });
  });
  await page.getByRole("button", { name: /AI分析/ }).click();
  await page.getByRole("button", { name: "确认并分析" }).click();
  await expect(page.getByText("AI分析暂不可用")).toBeVisible();
});

test("game systems work without AI and rewards are settled once", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/ai/status", (route) => route.fulfill({ json: { configured: false, defaultModel: "deepseek-v4-flash", proModelAvailable: false } }));
  await onboard(page);

  await page.getByText("立刻采取能获得回应的行动").click();
  await expect(page.getByText(/稳健替代/)).toBeVisible();

  await page.getByRole("button", { name: /开始挑战/ }).click();
  await page.getByLabel("挑战记录").fill("完成一次现实挑战并记录过程。当前结果不由他人回应决定。");
  await page.getByRole("button", { name: "完成记录" }).click();
  await expect(page.getByText("挑战记录已完成")).toBeVisible();

  await page.getByRole("button", { name: "今日训练已完成" }).click();
  await page.getByLabel("实际训练分钟数").fill("10");
  await page.getByLabel("一句话总结").fill("正式保存并结算一次奖励。");
  await page.getByRole("button", { name: /保存记录/ }).click();
  await expect(page.getByText("新成就")).toBeVisible();
  await page.getByRole("button", { name: "关闭成就提示" }).click();

  const rewardCount = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("neon_anchor_db"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    return new Promise<number>((resolve, reject) => { const request = database.transaction("rewardEvents").objectStore("rewardEvents").count(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  });
  await page.getByRole("button", { name: /保存记录/ }).click();
  const rewardCountAfterEdit = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("neon_anchor_db"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    return new Promise<number>((resolve, reject) => { const request = database.transaction("rewardEvents").objectStore("rewardEvents").count(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  });
  expect(rewardCountAfterEdit).toBe(rewardCount);

  await page.goto("/archetypes");
  await page.getByRole("button", { name: "加入适配探索" }).first().click();
  await expect(page.getByRole("button", { name: /已加入适配探索/ }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("gamification can be disabled and calibration is opt-in", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await onboard(page);
  await page.goto("/calibration");
  await expect(page.getByText("校准舱默认关闭")).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("button", { name: "开启心动对象现实校准舱" }).click();
  await page.goto("/calibration");
  await page.getByLabel("对象代号").fill("A");
  await page.getByLabel("已确认事实").fill("对方主动约过我一次");
  await page.getByLabel("下一步行动").fill("进行一次低压力沟通");
  await page.getByLabel("停止继续投入的条件").fill("对方明确拒绝");
  await page.getByRole("button", { name: "保存观察档案" }).click();
  await expect(page.getByRole("button", { name: "A" })).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("button", { name: "开启完整游戏化" }).click();
  await page.goto("/");
  await expect(page.getByText(/NEON BOND/)).toHaveCount(0);
  await expect(page.getByText("今日训练")).toBeVisible();
});

test("old version records survive upgrade and PWA reads data offline", async ({ page, context }) => {
  await page.goto("/offline.html");
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => { const request = indexedDB.deleteDatabase("neon_anchor_db"); request.onsuccess = () => resolve(); request.onerror = () => resolve(); });
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("neon_anchor_db", 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        const settings = database.createObjectStore("settings", { keyPath: "id" }); settings.createIndex("updatedAt", "updatedAt");
        const records = database.createObjectStore("dailyRecords", { keyPath: "id" }); records.createIndex("date", "date", { unique: true }); records.createIndex("trainingDay", "trainingDay"); records.createIndex("phase", "phase"); records.createIndex("completedAt", "completedAt"); records.createIndex("updatedAt", "updatedAt");
        database.createObjectStore("aiReports", { keyPath: "id" }); database.createObjectStore("drafts", { keyPath: "id" }); database.createObjectStore("coachMessages", { keyPath: "id" }); database.createObjectStore("appMeta", { keyPath: "key" });
      };
      request.onsuccess = () => {
        const database = request.result; const tx = database.transaction(["settings", "dailyRecords"], "readwrite");
        tx.objectStore("settings").put({ id: "default", schemaVersion: 1, onboardingCompleted: true, trainingStartDate: "2026-06-01", progressionMode: "completion", manualTrainingDay: null, dailyTargetTime: "", aiEnabled: false, autoAnalyzeAfterSave: false, aiDataWindow: 7, allowTodayFreeText: false, allowRecentFreeText: false, previewBeforeAI: true, exportIncludeAI: true, exportIncludeDrafts: false, weeklyReportModel: "deepseek-v4-flash", animationMode: "full", fontSizeMode: "standard", highContrast: false, dateFormat: "yyyy-MM-dd", updatedAt: "2026-06-01" });
        tx.objectStore("dailyRecords").put({ id: "legacy-1", date: "2026-06-01", trainingDay: 1, phase: "建立独处安全感", curriculumTitle: "旧记录", createdAt: "2026-06-01", updatedAt: "2026-06-01", completedAt: "2026-06-01", exposure: { done: true, plannedMinutes: 5, actualMinutes: 5, mode: "sitting", lonelinessBefore: 7, lonelinessAfter: 6, emotionKeywords: [], bodySensations: [], firstEscapeUrgeMinute: null, notes: "" }, independentAction: { done: null, category: "life", content: "", durationMinutes: 0, avoidanceLevel: null }, connection: { occurred: false, type: "", purpose: "", relationshipCategory: "", responseDependence: null, checkedRepeatedly: false, sentFollowUpFromAnxiety: false, notes: "" }, expression: { feeling: "", need: "", oldPattern: "", matureExpression: "" }, regulation: { contactUrgeBefore: null, contactUrgeAfter: null, delayedMinutes: 0, delaySucceeded: false, idealizationOccurred: false, reassuranceSeekingOccurred: false, boundaryKept: null }, selfRatings: { emotionalStability: null, behavioralStability: null, relationshipStability: null }, summary: "旧用户记录仍在" });
        tx.oncomplete = () => { database.close(); resolve(); }; tx.onerror = () => reject(tx.error);
      };
      request.onerror = () => reject(request.error);
    });
  });
  await page.goto("/history");
  await expect(page.getByText("旧用户记录仍在")).toBeVisible();
  await page.goto("/archive");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("夜航档案")).toBeVisible();
  await context.setOffline(false);
});

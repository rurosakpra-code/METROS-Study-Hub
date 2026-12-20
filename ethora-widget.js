(() => {
  const launcher = document.getElementById("ai-assistant-launch");
  const status = document.getElementById("ai-assistant-status");
  const appId = typeof window.ETHORA_APP_ID === "string" ? window.ETHORA_APP_ID.trim() : "";
  if (!launcher || !appId || appId === "YOUR_APP_ID") {
    launcher?.classList.add("hidden");
    if (!appId || appId === "YOUR_APP_ID") console.info("Ethora assistant is not loaded. Set ETHORA_APP_ID in ethora-config.js.");
    return;
  }

  let chargedForSession = false;
  let loading = false;
  let themeObserver = null;
  let widgetMountObserver = null;
  let widgetShadowObserver = null;

  function getWidgetTheme() {
    const body = document.body;
    const bodyStyle = window.getComputedStyle(body);
    const isDark = body.classList.contains("theme-dark");
    const hasShopTheme = Boolean(body.dataset.themeId);
    const read = (name, fallback) => bodyStyle.getPropertyValue(name).trim() || fallback;
    const surface = hasShopTheme
      ? read("--white", isDark ? "#17262e" : "#ffffff")
      : isDark ? "#17262e" : "#ffffff";

    return {
      isDark,
      primary: read("--teal", "#087f8c"),
      secondary: read("--teal-dark", "#06636e"),
      surface,
      text: read("--ink", isDark ? "#f0f5f7" : "#172b3a"),
      muted: read("--muted", isDark ? "#c1cdd3" : "#647583"),
      border: read("--line", isDark ? "#455963" : "#e3eaf0"),
      soft: read("--theme-soft", isDark ? "#1b343b" : "#e5f5f3"),
      raised: read("--surface-raised", surface)
    };
  }

  function setWidgetScriptTheme(script) {
    const theme = getWidgetTheme();
    script.dataset.colorScheme = theme.isDark ? "dark" : "light";
    script.dataset.primaryColor = theme.primary;
    script.dataset.secondaryColor = theme.secondary;
    script.dataset.iconsColor = theme.secondary;
    script.dataset.ownBubbleBg = theme.primary;
    script.dataset.otherBubbleBg = theme.soft;
    script.dataset.inputBg = theme.raised;
  }

  function applyWidgetTheme() {
    const script = document.getElementById("chat-content-assistant");
    if (script) setWidgetScriptTheme(script);

    const root = document.querySelector("#chat-widget")?.shadowRoot?.querySelector(".ew-root");
    if (!root) return false;

    const theme = getWidgetTheme();
    root.dataset.ewScheme = theme.isDark ? "dark" : "light";
    root.style.setProperty("--ew-primary", theme.primary);
    root.style.setProperty("--ew-surface", theme.surface);
    root.style.setProperty("--ew-text", theme.text);
    root.style.setProperty("--ew-text-2", theme.muted);
    root.style.setProperty("--ew-hair", theme.border);
    root.style.setProperty("--ew-hover", theme.soft);
    root.style.setProperty("--ew-glow-ring", `color-mix(in srgb, ${theme.primary} 16%, transparent)`);
    root.style.setProperty("--ew-glow-soft", `color-mix(in srgb, ${theme.primary} 34%, transparent)`);
    root.style.setProperty("--ew-glow-strong", `color-mix(in srgb, ${theme.primary} 58%, transparent)`);
    return true;
  }

  function watchWidgetRoot(host) {
    if (!host.shadowRoot || widgetShadowObserver) return;
    widgetShadowObserver = new MutationObserver(() => {
      if (applyWidgetTheme()) {
        widgetShadowObserver.disconnect();
        widgetShadowObserver = null;
      }
    });
    widgetShadowObserver.observe(host.shadowRoot, { childList: true, subtree: true });
    if (applyWidgetTheme()) {
      widgetShadowObserver.disconnect();
      widgetShadowObserver = null;
    }
  }

  function watchWidgetTheme() {
    if (!themeObserver) {
      themeObserver = new MutationObserver(applyWidgetTheme);
      themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class", "data-theme-id", "style"]
      });
    }

    const host = document.getElementById("chat-widget");
    if (host) {
      watchWidgetRoot(host);
      return;
    }
    if (widgetMountObserver) return;
    widgetMountObserver = new MutationObserver(() => {
      const mountedWidget = document.getElementById("chat-widget");
      if (!mountedWidget) return;
      widgetMountObserver.disconnect();
      widgetMountObserver = null;
      watchWidgetRoot(mountedWidget);
    });
    widgetMountObserver.observe(document.body, { childList: true, subtree: true });
  }

  function loadWidget() {
    if (document.getElementById("chat-content-assistant")) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://app.chat.ethora.com/widget/assistant.js";
      script.id = "chat-content-assistant";
      script.async = true;
      script.dataset.appId = appId;
      script.dataset.apiBase = "https://api.chat.ethora.com/v1";
      script.dataset.position = "left";
      setWidgetScriptTheme(script);
      watchWidgetTheme();
      script.onload = () => {
        applyWidgetTheme();
        resolve();
      };
      script.onerror = () => {
        script.remove();
        reject(new Error("The AI assistant could not be loaded. Check your connection and retry."));
      };
      document.body.appendChild(script);
    });
  }

  launcher.addEventListener("click", async () => {
    if (loading) return;
    loading = true;
    launcher.disabled = true;
    try {
      if (typeof window.medstudyCanUseAi !== "function" || !window.medstudyCanUseAi()) {
        throw new Error("The AI assistant is available to signed-in members only.");
      }
      if (!chargedForSession) {
        if (typeof window.medstudySpendAiGem !== "function") throw new Error("Gem confirmation is unavailable. Refresh and try again.");
        const approved = await window.medstudySpendAiGem();
        if (!approved) return;
        chargedForSession = true;
      }
      if (status) status.textContent = "Loading the AI assistant…";
      await loadWidget();
      launcher.classList.add("hidden");
      if (status) status.textContent = "AI assistant ready. Open it from its floating icon.";
    } catch (error) {
      console.error("Could not start the AI assistant.", error);
      launcher.textContent = chargedForSession ? "Retry loading AI assistant" : "Open AI assistant · 10 Gems";
      if (status) {
        status.textContent = chargedForSession
          ? `${error.message} Your 10-Gem session charge was already applied; retrying will not charge again.`
          : error.message;
        status.classList.add("error");
      }
    } finally {
      loading = false;
      launcher.disabled = false;
    }
  });
})();

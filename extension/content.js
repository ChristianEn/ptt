(() => {
  const KEY_CODES = new Set(["Backquote", "IntlBackslash"]);
  const KEY_VALUES = new Set(["^", "Dead", "`"]);
  let isPressed = false;

  const log = (message) => {
    console.log(`[Codex-PTT] ${message}`);
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const isTargetKey = (event) => {
    if (event.repeat) {
      return false;
    }
    if (KEY_CODES.has(event.code)) {
      return true;
    }
    if (event.key && KEY_VALUES.has(event.key)) {
      return true;
    }
    return false;
  };

  const isTextInput = (element) => {
    if (!element) return false;
    const tag = element.tagName;
    if (!tag) return false;
    if (tag === "INPUT" || tag === "TEXTAREA") {
      return true;
    }
    if (element.isContentEditable) {
      return true;
    }
    return false;
  };

  const textMatches = (nodeText, needles) => {
    if (!nodeText) return false;
    const normalized = nodeText.trim().toLowerCase();
    return needles.some((needle) => normalized.includes(needle));
  };

  const findClickable = (root, filters) => {
    const elements = root.querySelectorAll("button, [role='button'], a");
    for (const element of elements) {
      const label = `${element.getAttribute("aria-label") || ""} ${element.textContent || ""}`;
      if (filters.some((filter) => filter(label))) {
        return element;
      }
    }
    return null;
  };

  const findLaunchButton = () => {
    const root = document;
    const texts = [
      "chatgpt fragen",
      "chatgpt ask",
      "chatgpt öffnen",
      "ask chatgpt",
      "open chatgpt"
    ];
    const filters = [
      (label) => textMatches(label, texts),
      (label) => /chatgpt/i.test(label) && /fragen|ask|öffnen|open/i.test(label)
    ];
    const explicitSelectors = [
      "button[data-testid='chatgpt-launch']",
      "button[data-testid='chatgpt-sidebar-launch']",
      "button[aria-label*='ChatGPT fragen']",
      "button[aria-label*='ChatGPT anfragen']"
    ];

    for (const selector of explicitSelectors) {
      const element = root.querySelector(selector);
      if (element) {
        return element;
      }
    }

    return findClickable(root, filters);
  };

  const findSidebarRoot = () => {
    const candidates = [
      "[data-testid='chatgpt-sidebar']",
      "aside[class*='chatgpt']",
      "div[class*='chatgpt'][class*='sidebar']"
    ];
    for (const selector of candidates) {
      const element = document.querySelector(selector);
      if (element) {
        return element;
      }
    }
    const allAsides = Array.from(document.querySelectorAll("aside"));
    for (const aside of allAsides) {
      if (textMatches(aside.textContent, ["chatgpt"])) {
        return aside;
      }
    }
    return null;
  };

  const findMicButton = (root) => {
    const container = root || document;
    const selectors = [
      "button[data-testid='mic-button']",
      "button[data-testid='voice-record-button']",
      "button[aria-label*='Diktieren']",
      "button[aria-label*='dikti']",
      "button[aria-label*='Mikro']",
      "button[aria-label*='micro']",
      "button[aria-label*='Spracheingabe']"
    ];
    for (const selector of selectors) {
      const element = container.querySelector(selector);
      if (element) {
        return element;
      }
    }
    const labels = [
      "mikro",
      "micro",
      "dikt",
      "sprache",
      "aufnehmen",
      "record"
    ];
    return findClickable(container, [
      (label) => textMatches(label, labels)
    ]);
  };

  const findSendButton = (root) => {
    const container = root || document;
    const selectors = [
      "button[data-testid='send-button']",
      "button[type='submit']",
      "button[aria-label*='Senden']",
      "button[aria-label*='Send']"
    ];
    for (const selector of selectors) {
      const element = container.querySelector(selector);
      if (element) {
        return element;
      }
    }
    const labels = [
      "senden",
      "send",
      "abschicken",
      "übermitteln"
    ];
    return findClickable(container, [
      (label) => textMatches(label, labels)
    ]);
  };

  const waitForElement = async (getter, timeout = 2000, interval = 100) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const element = getter();
      if (element) {
        return element;
      }
      await sleep(interval);
    }
    return null;
  };

  const handleKeyDown = async (event) => {
    if (!isTargetKey(event)) {
      return;
    }
    if (isTextInput(event.target)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    if (isPressed) {
      return;
    }
    isPressed = true;

    log("Taste erkannt");

    const launchButton = findLaunchButton();
    if (launchButton) {
      log("Launch-Button gefunden");
      launchButton.click();
      log("Launch-Button geklickt");
    } else {
      log("Launch-Button nicht gefunden");
    }

    const sidebar = await waitForElement(findSidebarRoot, 1500);
    if (sidebar) {
      log("Sidebar geöffnet");
    } else {
      log("Sidebar nicht gefunden");
    }

    const micButton = await waitForElement(() => findMicButton(sidebar || document), 1500);
    if (micButton) {
      micButton.click();
      log("Mic-Button geklickt");
    } else {
      log("Mic-Button nicht gefunden");
    }
  };

  const handleKeyUp = async (event) => {
    if (!isPressed) {
      return;
    }
    if (!isTargetKey(event)) {
      return;
    }
    if (isTextInput(event.target)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    isPressed = false;
    log("Loslassen erkannt");

    const sidebar = findSidebarRoot();
    const sendButton = await waitForElement(() => findSendButton(sidebar || document), 1500);
    if (sendButton) {
      sendButton.click();
      log("Send-Button geklickt");
    } else {
      log("Send-Button nicht gefunden");
    }
  };

  log("Codex-PTT gestartet");
  log("Erweiterung gestartet");

  document.addEventListener("keydown", handleKeyDown, true);
  document.addEventListener("keyup", handleKeyUp, true);
})();

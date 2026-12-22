const MODEL_VIEWER_MODULE = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";
let parts = [];
let currentPart = null;
let currentViewer = null;
let active = false;
let activationRequestId = 0;
let controlsInitialized = false;
let categoriesInitialized = false;
let systemsInitialized = false;
let adminOpen = false;
let labelsVisible = true;
let addLabelMode = false;
let currentStudyTarget = null;
let studyNotes = {};
let studyNotesLoaded = false;
let tourIndex = -1;
let quizMode = false;
let quizTarget = null;
let quizOptions = [];
let quizAnswered = false;
let quizScore = 0;
let quizStreak = 0;
let labelsVisibleBeforeQuiz = true;
let materialBaselines = new Map();
let hiddenMaterials = new Set();
let isolatedMaterial = null;
let selectedMaterial = null;
let selectedMaterialName = "";
let xrayEnabled = false;
let xrayOpacity = 0.35;
let prefetchedModels = new Set();
let modelAvailability = new Map();
let modelScanRequest = 0;
let modelScanController = null;
let modelUrlRequestId = 0;
let modelUrlController = null;
let activeDemoIds = new Set();
let previewState = null;
let modelsFolderHandle = null;
let adminHotspotDraft = null;
let adminHotspotCaptureMode = "";
let selectedAdminHotspotId = "";
let modelViewerPromise = null;
let partsPromise = null;
let menuLayoutQuery = null;
let menuLayoutListener = null;
const STUDY_NOTES_KEY = "metros:anatomy-study-notes:v1";

const byId = id => document.getElementById(id);

function setLabelStatus(text, isError = false) {
  const status = byId("anatomy-label-status");
  status.textContent = text;
  status.classList.toggle("error", isError);
}

function loadParts() {
  if (!partsPromise) {
    partsPromise = fetch("./anatomyParts.json")
      .then(response => {
        if (!response.ok) throw new Error(`Could not load anatomyParts.json (HTTP ${response.status}).`);
        return response.json();
      })
      .then(data => {
        validateAnatomyParts(data);
        parts = data;
        return parts;
      })
      .catch(error => {
        partsPromise = null;
        throw error;
      });
  }
  return partsPromise;
}

function vectorComponents(value, unitsRequired = false) {
  if (typeof value !== "string") return null;
  const components = value.trim().split(/\s+/);
  if (components.length !== 3) return null;
  const values = [];
  for (const component of components) {
    const match = component.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(m)?$/i);
    if (!match || (unitsRequired && !match[2])) return null;
    const number = Number(match[1]);
    if (!Number.isFinite(number)) return null;
    values.push(number);
  }
  return values;
}

function hasPlacedCoordinates(structure) {
  const position = vectorComponents(structure?.position, true);
  const normal = vectorComponents(structure?.normal);
  return Boolean(position && normal && Math.hypot(...normal) > 0);
}

function validateStructureRecords(part, records, fieldName, minimum = 0) {
  if (!Array.isArray(records)) {
    throw new Error(`${part.id}: ${fieldName} must be an array.`);
  }
  if (records.length < minimum) {
    throw new Error(`${part.id}: add at least ${minimum} ${fieldName} records.`);
  }
  const ids = new Set();
  records.forEach((record, index) => {
    if (!record || typeof record !== "object" ||
      ["id", "label", "detail"].some(field => typeof record[field] !== "string" || !record[field].trim())) {
      throw new Error(`${part.id}: ${fieldName} item ${index + 1} needs id, label, and detail.`);
    }
    if (ids.has(record.id)) throw new Error(`${part.id}: duplicate ${fieldName} id "${record.id}".`);
    ids.add(record.id);
    if ((record.position !== null || record.normal !== null) && !hasPlacedCoordinates(record)) {
      throw new Error(`${part.id}: ${fieldName} "${record.id}" has incomplete or invalid position/normal coordinates.`);
    }
  });
}

function validateAnatomyParts(data) {
  if (!Array.isArray(data)) throw new Error("anatomyParts.json must contain a JSON array.");
  const ids = new Set();
  const issues = [];
  data.forEach((part, index) => {
    if (!part || typeof part !== "object" || Array.isArray(part)) {
      issues.push(`Entry ${index + 1} must be an object.`);
      return;
    }
    if (typeof part.id !== "string" || !part.id.trim()) issues.push(`Entry ${index + 1} needs an id.`);
    else if (ids.has(part.id)) issues.push(`Duplicate part id "${part.id}".`);
    else ids.add(part.id);
    if (typeof part.name !== "string" || !part.name.trim()) issues.push(`${part.id || `Entry ${index + 1}`}: missing name.`);
    if (typeof part.modelUrl !== "string" || !part.modelUrl.trim()) issues.push(`${part.id || `Entry ${index + 1}`}: missing modelUrl.`);
    if (!Array.isArray(part.hotspots)) issues.push(`${part.id || `Entry ${index + 1}`}: hotspots must be an array.`);
  });
  const atlas = data.filter(part => part && typeof part === "object" && part.region);
  atlas.forEach(part => {
    const partIssues = [];
    for (const field of ["name", "latinName", "overview", "region", "system"]) {
      if (typeof part[field] !== "string" || !part[field].trim()) {
        partIssues.push(`${part.id}: missing ${field}.`);
      }
    }
    if (!systemsOf(part).length) partIssues.push(`${part.id}: system must contain at least one value.`);
    try {
      validateStructureRecords(part, part.hotspots, "hotspots", 3);
      if (part.quizStructures !== undefined) validateStructureRecords(part, part.quizStructures, "quizStructures");
    } catch (error) {
      partIssues.push(error.message);
    }
    const modelUrl = String(part.modelUrl || "");
    if (/^https?:\/\//i.test(modelUrl)) {
      if (!isValidRemoteGlbUrl(modelUrl)) partIssues.push(`${part.id}: modelUrl must be an HTTPS URL ending in .glb.`);
    } else if (modelUrl !== canonicalLocalModelUrl(part)) {
      partIssues.push(`${part.id}: modelUrl must be ${canonicalLocalModelUrl(part)}.`);
    }
    if (!isValidRemoteGlbUrl(part.fallbackModelUrl)) {
      partIssues.push(`${part.id}: fallbackModelUrl must be an HTTPS .glb URL.`);
    }
    if (part.relatedPartIds !== undefined && !Array.isArray(part.relatedPartIds)) {
      partIssues.push(`${part.id}: relatedPartIds must be an array.`);
    }
    issues.push(...partIssues);
  });
  atlas.forEach(part => {
    (Array.isArray(part.relatedPartIds) ? part.relatedPartIds : []).forEach(id => {
      if (!ids.has(id)) issues.push(`${part.id}: related part "${id}" does not exist.`);
    });
  });
  if (issues.length) {
    throw new Error(`Invalid anatomyParts.json: ${issues.slice(0, 8).join(" ")}${issues.length > 8 ? ` And ${issues.length - 8} more issue(s).` : ""}`);
  }
}

function isValidRemoteGlbUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && /\.glb$/i.test(url.pathname);
  } catch {
    return false;
  }
}

function loadModelViewer() {
  if (!modelViewerPromise) {
    modelViewerPromise = import(MODEL_VIEWER_MODULE).catch(error => {
      modelViewerPromise = null;
      throw new Error(`Google Model Viewer could not be loaded: ${error.message}`);
    });
  }
  return modelViewerPromise;
}

function regionOf(part) {
  return part.region || part.category || "Other";
}

function systemsOf(part) {
  return String(part.system || "").split(/[;,|]/).map(system => system.trim()).filter(Boolean);
}

function formatSystems(part) {
  return systemsOf(part).join(" · ");
}

function modelFolderForRegion(region) {
  const normalized = String(region || "").toLocaleLowerCase();
  return ({
    "head, neck & neuroanatomy": "head-neck",
    "integumentary & microscopic": "integumentary",
    "pelvis & perineum": "pelvis",
    "upper limb": "upper-limb",
    "lower limb": "lower-limb"
  })[normalized] || normalized.replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function canonicalLocalModelUrl(part) {
  return `models/${modelFolderForRegion(regionOf(part))}/${part.id}.glb`;
}

function partModelUrl(part) {
  if (previewState?.partId === part.id) return previewState.url;
  const path = part.modelUrl.replace(/^\/+/, "");
  return part.region && path.startsWith("models/") ? `public/${path}` : part.modelUrl;
}

function isRemoteModelUrl(modelUrl) {
  try {
    return new URL(modelUrl, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

function atlasParts() {
  return parts.filter(part => part.region && part.modelUrl);
}

function expectedModelPath(part) {
  const path = part.modelUrl.replace(/^\/+/, "");
  return part.region && path.startsWith("models/") ? `public/${path}` : path;
}

function localCatalogModelUrl(part) {
  const path = part.modelUrl.replace(/^\/+/, "");
  if (path.startsWith("public/models/")) return path.replace(/^public\//, "");
  if (path.startsWith("models/")) return path;
  return canonicalLocalModelUrl(part);
}

function expectedLocalModelPath(part) {
  return `public/${localCatalogModelUrl(part)}`;
}

function adminStatusFor(part) {
  const status = modelAvailability.get(part.id)?.status;
  if (status === "error") return "error";
  if (previewState?.partId === part.id) return "preview";
  if (status === "ready" || status === "linked" || status === "checking" || status === "error") return status;
  if (status === "missing") return activeDemoIds.has(part.id) ? "fallback" : "missing";
  return "unknown";
}

function adminStatusLabel(status) {
  return ({
    ready: "Uploaded",
    linked: "URL Ready",
    checking: "Checking…",
    error: "Check failed",
    missing: "Needs .glb",
    fallback: "Using Demo Fallback",
    preview: "Preview ready",
    unknown: "Not checked"
  })[status] || "Not checked";
}

function setAdminMessage(message, isError = false) {
  const node = byId("anatomy-admin-message");
  if (!node) return;
  node.textContent = message;
  node.classList.toggle("is-error", isError);
}

function renderAdminCount() {
  const items = atlasParts();
  const available = items.filter(part => ["ready", "linked"].includes(modelAvailability.get(part.id)?.status)).length;
  const counter = byId("anatomy-admin-count");
  if (counter) counter.textContent = `${available} / ${items.length} Models Available`;
}

function renderAdminParts() {
  const container = byId("anatomy-admin-parts");
  if (!container) return;
  const region = byId("anatomy-admin-region").value;
  const statusFilter = byId("anatomy-admin-status-filter").value;
  const items = atlasParts().filter(part => (!region || part.region === region) &&
    (!statusFilter || adminStatusFor(part) === statusFilter));
  container.replaceChildren();
  renderAdminCount();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "anatomy-admin-empty";
    empty.textContent = "No atlas parts match these filters.";
    container.append(empty);
    return;
  }
  items.forEach(part => {
    const row = document.createElement("div");
    const status = adminStatusFor(part);
    row.className = `anatomy-admin-part${currentPart?.id === part.id ? " is-selected" : ""}`;
    row.dataset.status = status;
    const select = document.createElement("button");
    select.type = "button";
    select.className = "anatomy-admin-part-select";
    select.setAttribute("aria-current", String(currentPart?.id === part.id));
    const title = document.createElement("strong");
    title.textContent = part.name;
    const meta = document.createElement("small");
    meta.textContent = part.region;
    select.append(title, meta);
    select.addEventListener("click", () => selectPart(part));
    const badge = document.createElement("span");
    badge.className = `anatomy-admin-badge anatomy-admin-badge-${status}`;
    badge.textContent = adminStatusLabel(status);
    row.append(select, badge);
    const availability = modelAvailability.get(part.id);
    const checkDetail = availability?.error || (availability?.httpStatus ? `HTTP ${availability.httpStatus}` : "");
    row.title = `${adminStatusLabel(status)}${checkDetail ? ` (${checkDetail})` : ""} — ${expectedModelPath(part)}. Drop a .glb file here to preview it.`;
    row.addEventListener("dragover", event => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      row.classList.add("is-drop-target");
    });
    row.addEventListener("dragleave", event => {
      if (!row.contains(event.relatedTarget)) row.classList.remove("is-drop-target");
    });
    row.addEventListener("drop", event => {
      event.preventDefault();
      row.classList.remove("is-drop-target");
      const file = [...(event.dataTransfer?.files || [])].find(item => /\.glb$/i.test(item.name));
      if (!file) {
        setAdminMessage("Drop a .glb model file onto a part row.", true);
        return;
      }
      setPreviewFile(part, file);
    });
    container.append(row);
  });
}

function renderAdminEditor() {
  if (!byId("anatomy-admin-studio")) return;
  const selected = currentPart && atlasParts().some(part => part.id === currentPart.id);
  const part = selected ? currentPart : null;
  byId("anatomy-admin-part-name").textContent = part ? part.name : "Select an atlas part";
  byId("anatomy-admin-model-path").textContent = part
    ? `${isRemoteModelUrl(part.modelUrl) ? "Current model URL" : "Expected model file"}: ${expectedModelPath(part)}${previewState?.partId === part.id ? ` · Previewing ${previewState.file.name}` : ""}`
    : "Expected file path will appear here.";
  byId("anatomy-admin-model-url").disabled = !part;
  byId("anatomy-admin-model-url").value = part?.modelUrl || "";
  byId("anatomy-admin-model-url-check").disabled = !part;
  byId("anatomy-admin-copy-part").disabled = !part;
  byId("anatomy-admin-file").disabled = !part;
  byId("anatomy-admin-save-model").disabled = !part || previewState?.partId !== part.id;
  byId("anatomy-admin-download-model").disabled = !part || previewState?.partId !== part.id;
  byId("anatomy-admin-choose-folder").disabled = typeof window.showDirectoryPicker !== "function";
  byId("anatomy-admin-fields").querySelectorAll("[data-anatomy-admin-field]").forEach(input => {
    input.disabled = !part;
    const key = input.dataset.anatomyAdminField;
    input.value = part?.[key] || "";
  });
  byId("anatomy-admin-hotspot-select").disabled = !part;
  byId("anatomy-admin-hotspot-label").disabled = !part;
  byId("anatomy-admin-hotspot-detail").disabled = !part;
  byId("anatomy-admin-new-hotspot").disabled = !part;
  byId("anatomy-admin-place-hotspot").disabled = !part;
  byId("anatomy-admin-save-hotspot").disabled = !part;
  byId("anatomy-admin-remove-hotspot").disabled = !part || !selectedAdminHotspotId;
  renderAdminHotspotOptions(part);
  renderAdminHotspotDraft();
}

function renderAdminHotspotOptions(part) {
  const select = byId("anatomy-admin-hotspot-select");
  select.replaceChildren();
  const newOption = document.createElement("option");
  newOption.value = "";
  newOption.textContent = "New hotspot";
  select.append(newOption);
  (part?.hotspots || []).forEach(hotspot => {
    const option = document.createElement("option");
    option.value = hotspot.id;
    option.textContent = hotspot.label || hotspot.id;
    select.append(option);
  });
  if (selectedAdminHotspotId && part?.hotspots.some(hotspot => hotspot.id === selectedAdminHotspotId)) {
    select.value = selectedAdminHotspotId;
  } else {
    selectedAdminHotspotId = "";
    select.value = "";
  }
}

function renderAdminHotspotDraft() {
  const draft = adminHotspotDraft || {};
  byId("anatomy-admin-hotspot-label").value = draft.label || "";
  byId("anatomy-admin-hotspot-detail").value = draft.detail || "";
  byId("anatomy-admin-hotspot-position").textContent = draft.position || "Not placed";
  byId("anatomy-admin-hotspot-normal").textContent = draft.normal || "Not placed";
  byId("anatomy-admin-remove-hotspot").disabled = !currentPart || !selectedAdminHotspotId;
}

function renderAdminHotspotPreview() {
  if (!currentViewer || !adminHotspotDraft?.position || !adminHotspotDraft?.normal) return;
  const slot = `hotspot-${(selectedAdminHotspotId || adminHotspotDraft.id || "admin-preview").replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  currentViewer.querySelectorAll(".anatomy-admin-hotspot-preview").forEach(pin => pin.remove());
  if (selectedAdminHotspotId) {
    currentViewer.querySelectorAll(".anatomy-hotspot").forEach(pin => {
      if (pin.slot === slot) pin.remove();
    });
  }
  const pin = document.createElement("button");
  pin.type = "button";
  pin.className = "anatomy-hotspot anatomy-admin-hotspot-preview";
  pin.slot = slot;
  pin.dataset.position = adminHotspotDraft.position;
  pin.dataset.normal = adminHotspotDraft.normal;
  pin.textContent = adminHotspotDraft.label || "New hotspot";
  pin.setAttribute("aria-label", `Preview ${pin.textContent}`);
  currentViewer.append(pin);
}

function setPreviewFile(part, file) {
  if (!/\.glb$/i.test(file.name)) {
    setAdminMessage("Only .glb model files are supported.", true);
    return;
  }
  if (previewState) URL.revokeObjectURL(previewState.url);
  previewState = {partId: part.id, file, url: URL.createObjectURL(file)};
  modelAvailability.set(part.id, {status: "checking"});
  activeDemoIds.delete(part.id);
  setAdminMessage(`${file.name} is previewing for ${part.name}. Save it to the selected models folder or download it when ready.`);
  renderAdminParts();
  selectPart(part);
}

async function applyAdminModelUrl() {
  const part = currentPart && atlasParts().find(item => item.id === currentPart.id);
  if (!part) return;
  modelUrlController?.abort();
  modelUrlController = null;
  const requestId = ++modelUrlRequestId;
  const enteredUrl = byId("anatomy-admin-model-url").value.trim();
  if (!enteredUrl) {
    setAdminMessage("Enter a public .glb URL or a project-relative models/... path.", true);
    return;
  }
  const controller = new AbortController();
  modelUrlController = controller;
  try {
    let url;
    let modelUrl;
    const localModelPath = enteredUrl.replace(/^\/+/, "");
    if (/^models\/.+\.glb$/i.test(localModelPath)) {
      if (localModelPath !== canonicalLocalModelUrl(part)) {
        throw new Error(`Use this part's expected project path: ${canonicalLocalModelUrl(part)}.`);
      }
      modelUrl = localModelPath;
      url = new URL(`public/${localModelPath}`, window.location.href);
    } else {
      url = new URL(enteredUrl, window.location.href);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
        throw new Error("Use a public HTTP(S) URL without embedded credentials.");
      }
      if (url.protocol !== "https:" && url.origin !== window.location.origin) {
        throw new Error("External model URLs must use HTTPS.");
      }
      if (!/\.glb$/i.test(url.pathname)) {
        throw new Error("The URL must point directly to a .glb file.");
      }
      if (url.origin !== window.location.origin) {
        modelUrl = url.href;
      } else {
        const appPath = new URL("./", window.location.href).pathname;
        const relativePath = url.pathname.startsWith(appPath)
          ? url.pathname.slice(appPath.length)
          : url.pathname.replace(/^\/+/, "");
        const catalogPath = relativePath.replace(/^public\/models\//, "models/");
        if (catalogPath !== canonicalLocalModelUrl(part) || url.search || url.hash) {
          throw new Error(`Use this part's expected project path: ${canonicalLocalModelUrl(part)}.`);
        }
        modelUrl = catalogPath;
        url = new URL(`public/${catalogPath}`, window.location.href);
      }
    }
    const response = await fetch(url.href, {method: "HEAD", cache: "no-store", signal: controller.signal});
    if (requestId !== modelUrlRequestId || !active || !adminOpen || currentPart?.id !== part.id) return;
    modelUrlController = null;
    if (!response.ok) {
      setAdminMessage(`Model URL check failed with HTTP ${response.status}. The catalog URL was not changed.`, true);
      return;
    }
    if (previewState?.partId === part.id) {
      URL.revokeObjectURL(previewState.url);
      previewState = null;
    }
    part.modelUrl = modelUrl;
    activeDemoIds.delete(part.id);
    modelAvailability.set(part.id, {
      status: isRemoteModelUrl(modelUrl) ? "linked" : "ready",
      httpStatus: response.status
    });
    renderAdminParts();
    renderAdminEditor();
    await selectPart(part, {updateUrl: false});
    setAdminMessage(isRemoteModelUrl(modelUrl)
      ? "Remote URL passed the HEAD check; the viewer is loading it. The URL will be included in the exported JSON."
      : "Local model path passed the HEAD check; the viewer is loading it.");
  } catch (error) {
    if (controller.signal.aborted || requestId !== modelUrlRequestId || !active || !adminOpen || currentPart?.id !== part.id) return;
    modelUrlController = null;
    setAdminMessage(`Could not check or use this model URL: ${error.message} External hosts must allow browser CORS access.`, true);
  }
}

async function checkModelFiles() {
  modelScanController?.abort();
  const requestId = ++modelScanRequest;
  const controller = new AbortController();
  modelScanController = controller;
  const items = atlasParts();
  items.forEach(part => modelAvailability.set(part.id, {status: "checking"}));
  renderAdminParts();
  setAdminMessage(`Checking ${items.length} expected model files…`);
  let nextIndex = 0;
  const checkNext = async () => {
    while (nextIndex < items.length) {
      const part = items[nextIndex++];
      try {
        const url = new URL(expectedModelPath(part), window.location.href);
        const response = await fetch(url.href, {method: "HEAD", cache: "no-store", signal: controller.signal});
        const status = response.ok
          ? isRemoteModelUrl(part.modelUrl) ? "linked" : "ready"
          : response.status === 404 || response.status === 410 ? "missing" : "error";
        if (requestId === modelScanRequest) {
          modelAvailability.set(part.id, {status, httpStatus: response.status, ...(status === "error" ? {error: `HTTP ${response.status}`} : {})});
        }
      } catch (error) {
        if (controller.signal.aborted || requestId !== modelScanRequest) return;
        if (requestId === modelScanRequest) modelAvailability.set(part.id, {status: "error", error: error.message});
      }
    }
  };
  await Promise.all(Array.from({length: Math.min(6, items.length)}, checkNext));
  if (requestId !== modelScanRequest) return;
  modelScanController = null;
  const failed = items.filter(part => modelAvailability.get(part.id)?.status === "error");
  setAdminMessage(failed.length
    ? `Checked the catalog. ${failed.length} file checks failed: ${failed.slice(0, 3).map(part => `${part.id}: ${modelAvailability.get(part.id)?.error || "unknown error"}`).join("; ")}${failed.length > 3 ? "; see row tooltips for the rest" : ""}.`
    : `Model check complete. ${items.filter(part => ["ready", "linked"].includes(modelAvailability.get(part.id)?.status)).length} models are available.`);
}

function initAdminFilters() {
  const select = byId("anatomy-admin-region");
  if (select.options.length > 1) return;
  [...new Set(atlasParts().map(part => part.region))].sort().forEach(region => {
    const option = document.createElement("option");
    option.value = region;
    option.textContent = region;
    select.append(option);
  });
}

function updateAdminPartField(event) {
  const part = currentPart && atlasParts().find(item => item.id === currentPart.id);
  if (!part) return;
  const key = event.currentTarget.dataset.anatomyAdminField;
  const value = event.currentTarget.value.trim();
  if (key === "cameraOrbit") {
    if (value) part.cameraOrbit = value;
    else delete part.cameraOrbit;
    if (currentViewer) {
      if (value) currentViewer.setAttribute("camera-orbit", value);
      else currentViewer.removeAttribute("camera-orbit");
    }
  } else if (value) part[key] = value;
  else delete part[key];
}

function chooseAdminHotspot(hotspotId) {
  currentViewer?.querySelectorAll(".anatomy-admin-hotspot-preview").forEach(pin => pin.remove());
  if (currentViewer) renderHotspots();
  selectedAdminHotspotId = hotspotId;
  const hotspot = currentPart?.hotspots.find(item => item.id === hotspotId);
  adminHotspotDraft = hotspot ? {...hotspot} : {id: "", label: "", detail: "", position: null, normal: null};
  renderAdminHotspotDraft();
  byId("anatomy-admin-remove-hotspot").disabled = !hotspot;
}

function captureAdminHotspot(event) {
  const coordinates = currentViewer?.positionAndNormalFromPoint?.(event.clientX, event.clientY);
  if (!coordinates?.position || !coordinates?.normal) {
    setAdminMessage("No model surface was hit. Click directly on the loaded model to set hotspot coordinates.", true);
    return;
  }
  adminHotspotDraft = adminHotspotDraft || {id: "", label: "", detail: "", position: null, normal: null};
  adminHotspotDraft.position = `${coordinates.position.x}m ${coordinates.position.y}m ${coordinates.position.z}m`;
  adminHotspotDraft.normal = `${coordinates.normal.x} ${coordinates.normal.y} ${coordinates.normal.z}`;
  adminHotspotCaptureMode = "";
  renderAdminHotspotDraft();
  renderAdminHotspotPreview();
  setAdminMessage("Hotspot position captured. Add its title and detail, then save the hotspot.");
}

function saveAdminHotspot() {
  if (!currentPart || !atlasParts().some(part => part.id === currentPart.id)) return;
  const label = byId("anatomy-admin-hotspot-label").value.trim();
  const detail = byId("anatomy-admin-hotspot-detail").value.trim();
  if (!label) {
    setAdminMessage("Enter a hotspot label before saving.", true);
    byId("anatomy-admin-hotspot-label").focus();
    return;
  }
  if (!adminHotspotDraft?.position || !adminHotspotDraft?.normal) {
    setAdminMessage("Set this hotspot's position by clicking the model before saving.", true);
    return;
  }
  const slug = label.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "hotspot";
  const existingIndex = currentPart.hotspots.findIndex(item => item.id === selectedAdminHotspotId);
  const id = selectedAdminHotspotId || `${slug}-${Date.now().toString(36)}`;
  const hotspot = {...(existingIndex >= 0 ? currentPart.hotspots[existingIndex] : {}), ...adminHotspotDraft, id, label, detail};
  if (existingIndex >= 0) currentPart.hotspots.splice(existingIndex, 1, hotspot);
  else currentPart.hotspots.push(hotspot);
  selectedAdminHotspotId = id;
  adminHotspotDraft = {...hotspot};
  labelsVisible = true;
  updateLabelToggle();
  renderHotspots();
  renderTour();
  renderAdminEditor();
  showInspection(hotspot.label, hotspot.detail, hotspot.id, resolveConfiguredMaterial(hotspot.materialName), hotspot.pronunciation);
  setAdminMessage(`Saved "${hotspot.label}" to ${currentPart.name}. Export the catalog to keep this change.`);
}

function removeAdminHotspot() {
  if (!currentPart || !selectedAdminHotspotId) return;
  currentPart.hotspots = currentPart.hotspots.filter(hotspot => hotspot.id !== selectedAdminHotspotId);
  selectedAdminHotspotId = "";
  adminHotspotDraft = null;
  renderHotspots();
  renderTour();
  renderAdminEditor();
  setAdminMessage("Hotspot removed. Export the catalog to keep this change.");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyJsonSnippet(snippet, filename) {
  try {
    const writeText = navigator.clipboard?.writeText;
    if (typeof writeText !== "function") throw new Error("Clipboard access is unavailable in this browser context.");
    await writeText.call(navigator.clipboard, snippet);
    return {copied: true};
  } catch (error) {
    downloadBlob(new Blob([`${snippet}\n`], {type: "application/json"}), filename);
    return {copied: false, error};
  }
}

async function exportAdminCatalog() {
  const blob = new Blob([`${JSON.stringify(parts, null, 2)}\n`], {type: "application/json"});
  if (typeof window.showSaveFilePicker === "function") {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: "anatomyParts.json",
        types: [{description: "JSON file", accept: {"application/json": [".json"]}}]
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      setAdminMessage("Updated anatomyParts.json saved to the location you selected.");
    } catch (error) {
      if (error.name !== "AbortError") setAdminMessage(`Could not save anatomyParts.json: ${error.message}`, true);
    }
    return;
  }
  downloadBlob(blob, "anatomyParts.json");
  setAdminMessage("Downloaded anatomyParts.json. Replace the project copy with this file to keep your changes.");
}

async function copyAdminPart() {
  const part = currentPart && atlasParts().find(item => item.id === currentPart.id);
  if (!part) return;
  const snippet = JSON.stringify(part, null, 2);
  try {
    const result = await copyJsonSnippet(snippet, `${part.id}.json`);
    setAdminMessage(result.copied
      ? `Copied ${part.name} JSON to the clipboard.`
      : `Clipboard unavailable (${result.error.message}); downloaded ${part.id}.json instead.`);
  } catch (error) {
    setAdminMessage(`Could not copy or download ${part.name} JSON: ${error.message}`, true);
  }
}

async function chooseModelsFolder() {
  if (typeof window.showDirectoryPicker !== "function") {
    setAdminMessage("This browser cannot write to a selected folder. Use Download preview GLB instead.", true);
    return;
  }
  try {
    modelsFolderHandle = await window.showDirectoryPicker({mode: "readwrite"});
    setAdminMessage(`Selected "${modelsFolderHandle.name}" as the models folder.`);
  } catch (error) {
    if (error.name !== "AbortError") setAdminMessage(`Could not select the models folder: ${error.message}`, true);
  }
}

async function savePreviewModel() {
  const part = currentPart && atlasParts().find(item => item.id === currentPart.id);
  const preview = previewState;
  if (!part || preview?.partId !== part.id) return;
  if (!modelsFolderHandle) {
    setAdminMessage("Choose the public/models folder first, or download the preview GLB.", true);
    return;
  }
  try {
    const localModelUrl = localCatalogModelUrl(part);
    const relativePath = localModelUrl.replace(/^models\//, "");
    const segments = relativePath.split("/").filter(Boolean);
    const filename = segments.pop();
    let directory = modelsFolderHandle;
    for (const segment of segments) directory = await directory.getDirectoryHandle(segment, {create: true});
    const fileHandle = await directory.getFileHandle(filename, {create: true});
    const writable = await fileHandle.createWritable();
    await writable.write(preview.file);
    await writable.close();
    part.modelUrl = localModelUrl;
    if (previewState?.url === preview.url) {
      URL.revokeObjectURL(preview.url);
      previewState = null;
    }
    activeDemoIds.delete(part.id);
    modelAvailability.set(part.id, {status: "ready"});
    setAdminMessage(`Saved ${expectedLocalModelPath(part)}. Reloading the model from its local path.`);
    renderAdminParts();
    renderAdminEditor();
    await selectPart(part);
  } catch (error) {
    setAdminMessage(`Could not save the model file: ${error.message}`, true);
  }
}

function downloadPreviewModel() {
  const part = currentPart && atlasParts().find(item => item.id === currentPart.id);
  if (!part || previewState?.partId !== part.id) return;
  downloadBlob(previewState.file, `${part.id}.glb`);
  setAdminMessage(`Downloaded ${part.id}.glb. To use it locally, place it at ${expectedLocalModelPath(part)} and set Model URL to ${localCatalogModelUrl(part)}.`);
}

function filteredParts() {
  const search = byId("anatomy-search").value.trim().toLocaleLowerCase();
  const region = byId("anatomy-category").value;
  const system = byId("anatomy-system").value;
  return parts.filter(part => (!region || regionOf(part) === region) &&
    (!system || systemsOf(part).includes(system)) &&
    (!search || `${part.name} ${regionOf(part)} ${part.subcategory || ""} ${systemsOf(part).join(" ")}`.toLocaleLowerCase().includes(search)));
}

function renderPartList() {
  const list = byId("anatomy-part-list");
  list.replaceChildren();
  const visibleParts = filteredParts();
  if (!visibleParts.length) {
    const empty = document.createElement("p");
    empty.className = "anatomy-empty";
    empty.textContent = "No matching anatomy parts.";
    list.append(empty);
    return;
  }
  const regions = new Map();
  visibleParts.forEach(part => {
    const region = regionOf(part);
    if (!regions.has(region)) regions.set(region, new Map());
    const groups = regions.get(region);
    const groupName = part.subcategory || formatSystems(part) || "Other structures";
    if (!groups.has(groupName)) groups.set(groupName, []);
    groups.get(groupName).push(part);
  });
  regions.forEach((groups, region) => {
    const regionGroup = document.createElement("details");
    regionGroup.className = "anatomy-region-group";
    regionGroup.open = Boolean(byId("anatomy-category").value || byId("anatomy-search").value.trim() ||
      visibleParts.some(part => part.id === currentPart?.id && regionOf(part) === region));
    const regionTitle = document.createElement("summary");
    regionTitle.textContent = region;
    regionGroup.append(regionTitle);
    groups.forEach((regionParts, groupName) => {
      const subgroup = document.createElement("details");
      subgroup.className = "anatomy-subgroup";
      subgroup.open = regionGroup.open && Boolean(byId("anatomy-category").value || byId("anatomy-search").value.trim() ||
        regionParts.some(part => part.id === currentPart?.id));
      const heading = document.createElement("summary");
      heading.textContent = `${groupName} (${regionParts.length})`;
      subgroup.append(heading);
      regionParts.forEach(part => {
        const row = document.createElement("div");
        row.className = "anatomy-part-row";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "anatomy-part-option";
        button.setAttribute("aria-current", String(currentPart?.id === part.id));
        button.append(document.createTextNode(part.name));
        button.addEventListener("click", () => {
          selectPart(part);
          if (window.matchMedia("(max-width: 850px)").matches) byId("anatomy-menu").open = false;
        });
        button.addEventListener("pointerenter", () => prefetchModel(part));
        button.addEventListener("touchstart", () => prefetchModel(part), {passive: true});
        const pronounce = makePronounceButton(part.name, part.pronunciation, `Pronounce ${part.name}`);
        pronounce.classList.add("anatomy-part-pronounce");
        row.append(button, pronounce);
        subgroup.append(row);
      });
      regionGroup.append(subgroup);
    });
    list.append(regionGroup);
  });
}

function prefetchModel(part) {
  if (previewState?.partId === part.id) return;
  const url = new URL(partModelUrl(part), window.location.href);
  if ((url.protocol !== "https:" && url.origin !== window.location.origin) || prefetchedModels.has(url.href)) return;
  prefetchedModels.add(url.href);
  const link = document.createElement("link");
  link.rel = "prefetch";
  link.as = "fetch";
  link.href = url.href;
  link.crossOrigin = "anonymous";
  document.head.append(link);
}

function renderHotspots() {
  if (!currentViewer) return;
  currentViewer.querySelectorAll(".anatomy-hotspot").forEach(pin => pin.remove());
  if (!labelsVisible) return;
  currentPart.hotspots.forEach(hotspot => {
    if (!hotspot.id || !hotspot.label || !hotspot.position || !hotspot.normal) return;
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "anatomy-hotspot";
    pin.slot = `hotspot-${hotspot.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
    pin.dataset.position = hotspot.position;
    pin.dataset.normal = hotspot.normal;
    pin.textContent = hotspot.label;
    pin.hidden = !labelsVisible;
    pin.setAttribute("aria-label", `Inspect ${hotspot.label}`);
    pin.addEventListener("click", event => {
      event.stopPropagation();
      focusStructure(hotspot);
      showInspection(hotspot.label, hotspot.detail, hotspot.id, resolveConfiguredMaterial(hotspot.materialName), hotspot.pronunciation);
      syncTourToStructure(hotspot.id);
    });
    currentViewer.append(pin);
  });
}

function focusStructure(structure) {
  if (!currentViewer || !structure.position) return;
  currentViewer.setAttribute("camera-target", structure.position);
  const orbit = currentViewer.getAttribute("camera-orbit") || currentPart?.cameraOrbit;
  if (!orbit) return;
  const values = orbit.trim().split(/\s+/);
  const defaultRadius = currentPart?.cameraOrbit?.trim().split(/\s+/)[2];
  const radius = defaultRadius?.match(/^([\d.]+)(.*)$/);
  if (radius) values[2] = `${Math.max(Number(radius[1]) * 0.82, 0.01)}${radius[2]}`;
  currentViewer.setAttribute("camera-orbit", values.join(" "));
}

function getModelMaterials() {
  const materials = currentViewer?.model?.materials;
  return Array.isArray(materials) ? materials : [];
}

function snapshotMaterials() {
  materialBaselines = new Map();
  getModelMaterials().forEach(material => {
    const pbr = material.pbrMetallicRoughness;
    const color = pbr?.baseColorFactor;
    const colorValues = color && typeof color[Symbol.iterator] === "function" ? Array.from(color) : null;
    materialBaselines.set(material, {
      alphaMode: material.alphaMode || "OPAQUE",
      baseColorFactor: colorValues?.length >= 4 ? colorValues : null
    });
  });
  hiddenMaterials.clear();
  isolatedMaterial = null;
  selectedMaterial = null;
  selectedMaterialName = "";
  updateLayerActions();
  applyMaterialState();
}

function setMaterialAlphaMode(material, mode) {
  if (typeof material.setAlphaMode === "function") material.setAlphaMode(mode);
}

function setMaterialColor(material, color) {
  const pbr = material.pbrMetallicRoughness;
  if (typeof pbr?.setBaseColorFactor === "function") pbr.setBaseColorFactor(color);
}

function applyMaterialState() {
  for (const [material, baseline] of materialBaselines) {
    try {
      const color = baseline.baseColorFactor ? [...baseline.baseColorFactor] : null;
      let alpha = color?.[3] ?? 1;
      if (hiddenMaterials.has(material)) alpha = 0;
      else {
        if (xrayEnabled) alpha *= xrayOpacity;
        if (isolatedMaterial && material !== isolatedMaterial) alpha *= 0.12;
      }
      if (alpha < 0.999) {
        if (!color || typeof material.setAlphaMode !== "function" || typeof material.pbrMetallicRoughness?.setBaseColorFactor !== "function") {
          throw new Error(`Material "${material.name || "unnamed"}" does not support alpha editing.`);
        }
        color[3] = alpha;
        setMaterialAlphaMode(material, "BLEND");
        setMaterialColor(material, color);
      } else {
        if (typeof material.setAlphaMode === "function") setMaterialAlphaMode(material, baseline.alphaMode);
        if (baseline.baseColorFactor) setMaterialColor(material, baseline.baseColorFactor);
      }
    } catch (error) {
      console.error("Could not update an anatomy material.", error);
      byId("anatomy-layer-status").textContent = `Material update failed: ${error.message}`;
    }
  }
  updateLayerActions();
}

async function saveSnapshot() {
  if (!currentViewer || !currentPart || typeof currentViewer.toDataURL !== "function") {
    showProgress("Snapshot export is not available until a model has loaded.", 0);
    return;
  }
  try {
    const dataUrl = await currentViewer.toDataURL("image/png");
    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
      throw new Error("The viewer did not return a valid image.");
    }
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${currentPart.id}-snapshot.png`;
    link.click();
    showProgress("Snapshot saved as a PNG image.", 1);
  } catch (error) {
    console.error("Could not export an anatomy snapshot.", error);
    showProgress(`Snapshot failed: ${error.message}`, 0);
  }
}

function handleAnatomyShortcut(event) {
  if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName))) return;
  const key = event.key.toLowerCase();
  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveTour(1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveTour(-1);
  } else if (key === "r") {
    resetView();
  } else if (key === "l") {
    labelsVisible = !labelsVisible;
    updateLabelToggle();
    renderHotspots();
    if (quizMode) renderQuizHighlight();
  } else if (key === "x") {
    setXray(!xrayEnabled);
  }
}

function resolveConfiguredMaterial(name) {
  if (!name) return null;
  const normalized = name.toLowerCase();
  return getModelMaterials().find(material => material.name?.toLowerCase() === normalized) || null;
}

function resolveHitMaterial(hit) {
  const queue = [{value: hit, depth: 0}];
  const visited = new Set();
  const materials = getModelMaterials();
  while (queue.length) {
    const {value, depth} = queue.shift();
    if (!value || typeof value !== "object" || visited.has(value) || depth > 4) continue;
    visited.add(value);
    if (materialBaselines.has(value)) return value;
    if (typeof value.materialIndex === "number" && materials[value.materialIndex]) return materials[value.materialIndex];
    for (const key of ["material", "surface", "primitive", "mesh", "node", "object"]) {
      if (value[key] && typeof value[key] === "object") queue.push({value: value[key], depth: depth + 1});
    }
  }
  return null;
}

function updateLayerActions() {
  const panel = byId("anatomy-layer-actions");
  if (!panel) return;
  panel.hidden = !currentViewer;
  byId("anatomy-hide-layer").disabled = !selectedMaterial;
  byId("anatomy-isolate-layer").disabled = !selectedMaterial;
  byId("anatomy-restore-layers").disabled = hiddenMaterials.size === 0 && !isolatedMaterial && !xrayEnabled;
  const status = byId("anatomy-layer-status");
  if (!selectedMaterial) {
    status.textContent = currentViewer ? "Select a named mesh to hide or isolate it. Add materialName to a hotspot for a direct mapping." : "";
  } else {
    status.textContent = `Selected mesh material: ${selectedMaterialName || selectedMaterial.name || "unnamed material"}.`;
  }
}

function hideSelectedLayer() {
  if (!selectedMaterial) return;
  hiddenMaterials.add(selectedMaterial);
  applyMaterialState();
}

function isolateSelectedLayer() {
  if (!selectedMaterial) return;
  isolatedMaterial = selectedMaterial;
  applyMaterialState();
}

function restoreAllLayers() {
  hiddenMaterials.clear();
  isolatedMaterial = null;
  xrayEnabled = false;
  byId("anatomy-xray").setAttribute("aria-pressed", "false");
  byId("anatomy-xray").dataset.enabled = "false";
  byId("anatomy-opacity").disabled = true;
  applyMaterialState();
}

function setXray(enabled) {
  xrayEnabled = enabled;
  byId("anatomy-xray").setAttribute("aria-pressed", String(enabled));
  byId("anatomy-xray").dataset.enabled = String(enabled);
  byId("anatomy-opacity").disabled = !enabled;
  applyMaterialState();
}

function setLightingPreset(preset) {
  if (!currentViewer) return;
  const settings = {
    clinical: {exposure: "1.2", environment: "neutral", shadow: "0.3"},
    studio: {exposure: "0.85", environment: "legacy", shadow: "0.75"},
    contrast: {exposure: "1.1", environment: "neutral", shadow: "0.45"}
  }[preset];
  if (!settings) return;
  currentViewer.setAttribute("exposure", settings.exposure);
  currentViewer.setAttribute("environment-image", settings.environment);
  currentViewer.setAttribute("shadow-intensity", settings.shadow);
  byId("anatomy-stage").dataset.lighting = preset;
}

function updateDeepLink(structureId = "") {
  if (!currentPart) return;
  const url = new URL(window.location.href);
  url.searchParams.set("part", currentPart.id);
  if (structureId) url.searchParams.set("structure", structureId);
  else url.searchParams.delete("structure");
  window.history.replaceState(window.history.state, "", url);
}

function getStudyStructures() {
  const unique = new Map();
  [...(currentPart?.quizStructures || []), ...(currentPart?.hotspots || [])].forEach(structure => {
    if (!structure.id || !structure.label) return;
    const existing = unique.get(structure.id);
    if (!existing || (hasPlacedCoordinates(structure) && !hasPlacedCoordinates(existing))) {
      unique.set(structure.id, structure);
    }
  });
  return [...unique.values()];
}

function getQuizStructures() {
  return getStudyStructures().filter(hasPlacedCoordinates);
}

function renderQuizScore() {
  byId("anatomy-quiz-score").textContent = `Score ${quizScore} · Streak ${quizStreak}`;
}

function renderQuizHighlight() {
  if (!currentViewer) return;
  currentViewer.querySelectorAll(".anatomy-quiz-highlight").forEach(pin => pin.remove());
  if (!quizMode || !quizTarget?.position) return;
  const pin = document.createElement("span");
  pin.className = "anatomy-hotspot anatomy-quiz-highlight";
  pin.slot = `hotspot-${quizTarget.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  pin.dataset.position = quizTarget.position;
  pin.dataset.normal = quizTarget.normal || "0m 0m 1m";
  pin.setAttribute("aria-label", "Quiz target");
  pin.textContent = "?";
  currentViewer.append(pin);
}

function nextQuizQuestion() {
  const structures = getQuizStructures();
  if (structures.length < 4) {
    quizTarget = null;
    quizOptions = [];
    quizAnswered = false;
    byId("anatomy-quiz-question").textContent = "This part needs four structures with verified pin positions before Quiz Me can start. A content editor can add positions in Admin Studio.";
    byId("anatomy-quiz-options").replaceChildren();
    byId("anatomy-quiz-feedback").textContent = "";
    byId("anatomy-quiz-next").hidden = true;
    renderQuizHighlight();
    return;
  }
  quizTarget = structures[Math.floor(Math.random() * structures.length)];
  const alternatives = structures.filter(structure => structure.id !== quizTarget.id);
  quizOptions = [quizTarget, ...alternatives.sort(() => Math.random() - 0.5).slice(0, 3)]
    .sort(() => Math.random() - 0.5);
  quizAnswered = false;
  byId("anatomy-quiz-question").textContent = "Which structure is highlighted?";
  byId("anatomy-quiz-feedback").textContent = "";
  byId("anatomy-quiz-next").hidden = true;
  const options = byId("anatomy-quiz-options");
  options.replaceChildren();
  quizOptions.forEach(option => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-outline";
    button.textContent = option.label;
    button.addEventListener("click", () => answerQuiz(option));
    options.append(button);
  });
  focusStructure(quizTarget);
  renderQuizHighlight();
}

function answerQuiz(answer) {
  if (quizAnswered || !quizTarget) return;
  quizAnswered = true;
  const correct = answer.id === quizTarget.id;
  if (correct) {
    quizScore += 1;
    quizStreak += 1;
  } else {
    quizStreak = 0;
  }
  renderQuizScore();
  [...byId("anatomy-quiz-options").children].forEach((button, index) => {
    button.disabled = true;
    if (quizOptions[index].id === quizTarget.id) button.classList.add("is-correct");
    else if (quizOptions[index].id === answer.id && !correct) button.classList.add("is-incorrect");
  });
  byId("anatomy-quiz-feedback").textContent = `${correct ? "Correct!" : `Not quite — the answer is ${quizTarget.label}.`} ${quizTarget.detail || ""}`;
  byId("anatomy-quiz-next").hidden = false;
  showInspection(quizTarget.label, quizTarget.detail, quizTarget.id, resolveConfiguredMaterial(quizTarget.materialName), quizTarget.pronunciation);
}

function toggleQuiz(enabled) {
  const panel = byId("anatomy-quiz-panel");
  if (enabled && getQuizStructures().length < 4) {
    quizMode = false;
    quizTarget = null;
    quizOptions = [];
    quizAnswered = false;
    byId("anatomy-quiz-toggle").setAttribute("aria-pressed", "false");
    byId("anatomy-quiz-toggle").setAttribute("aria-label", "Start quiz mode");
    byId("anatomy-quiz-toggle").title = "Quiz me";
    panel.hidden = false;
    byId("anatomy-quiz-question").textContent = "This part needs four structures with verified pin positions before Quiz Me can start. A content editor can add positions in Admin Studio.";
    byId("anatomy-quiz-options").replaceChildren();
    byId("anatomy-quiz-feedback").textContent = "";
    byId("anatomy-quiz-next").hidden = true;
    renderQuizHighlight();
    return;
  }
  quizMode = enabled;
  byId("anatomy-quiz-toggle").setAttribute("aria-pressed", String(enabled));
  byId("anatomy-quiz-toggle").setAttribute("aria-label", enabled ? "Exit quiz mode" : "Start quiz mode");
  byId("anatomy-quiz-toggle").title = enabled ? "Exit quiz mode" : "Quiz me";
  panel.hidden = !enabled;
  if (enabled) {
    labelsVisibleBeforeQuiz = labelsVisible;
    labelsVisible = false;
    updateLabelToggle();
    renderHotspots();
    quizScore = 0;
    quizStreak = 0;
    renderQuizScore();
    nextQuizQuestion();
  } else {
    labelsVisible = labelsVisibleBeforeQuiz;
    quizTarget = null;
    quizOptions = [];
    quizAnswered = false;
    updateLabelToggle();
    renderHotspots();
    renderQuizHighlight();
    byId("anatomy-quiz-options").replaceChildren();
    byId("anatomy-quiz-feedback").textContent = "";
    byId("anatomy-quiz-next").hidden = true;
  }
}

function tourStructures() {
  return currentPart?.hotspots || [];
}

function renderTour() {
  const structures = tourStructures();
  const bar = byId("anatomy-tour-bar");
  bar.hidden = structures.length === 0;
  byId("anatomy-stage").classList.toggle("has-tour", structures.length > 0);
  const position = byId("anatomy-tour-position");
  if (tourIndex < 0) {
    position.textContent = `${structures.length} structures`;
    byId("anatomy-tour-title").textContent = "Guided tour";
    byId("anatomy-tour-detail").textContent = "Choose Next to begin.";
  } else {
    const structure = structures[tourIndex];
    position.textContent = `${tourIndex + 1} / ${structures.length}`;
    byId("anatomy-tour-title").textContent = structure.label;
    byId("anatomy-tour-detail").textContent = structure.detail || "";
  }
  byId("anatomy-tour-previous").disabled = tourIndex <= 0;
}

function moveTour(direction) {
  const structures = tourStructures();
  if (!structures.length) return;
  if (tourIndex < 0 && direction < 0) return;
  const next = tourIndex < 0 ? 0 : (tourIndex + direction + structures.length) % structures.length;
  tourIndex = next;
  const structure = structures[tourIndex];
  focusStructure(structure);
  showInspection(structure.label, structure.detail, structure.id, resolveConfiguredMaterial(structure.materialName), structure.pronunciation);
  renderTour();
}

function syncTourToStructure(id) {
  tourIndex = tourStructures().findIndex(structure => structure.id === id);
  renderTour();
}

function makePronounceButton(label, pronunciation = "", ariaLabel = `Pronounce ${label}`) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "button button-outline anatomy-icon-button anatomy-pronounce-button";
  button.setAttribute("aria-label", ariaLabel);
  button.title = ariaLabel;
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4z"/><path d="M17 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12"/></svg>';
  button.addEventListener("click", () => pronounceStructure(pronunciation || label));
  return button;
}

function pronounceStructure(text) {
  const audioStatus = byId("anatomy-audio-status");
  if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") {
    audioStatus.textContent = "Speech pronunciation is not supported in this browser.";
    return;
  }
  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new window.SpeechSynthesisUtterance(text));
    audioStatus.textContent = `Pronouncing ${text}.`;
  } catch (error) {
    console.error("Could not pronounce the selected anatomy term.", error);
    audioStatus.textContent = `Pronunciation failed: ${error.message}`;
  }
}

function loadStudyNotes() {
  if (studyNotesLoaded) return;
  try {
    const saved = localStorage.getItem(STUDY_NOTES_KEY);
    studyNotes = saved ? JSON.parse(saved) : {};
    if (!studyNotes || Array.isArray(studyNotes) || typeof studyNotes !== "object") {
      throw new Error("Saved anatomy notes have an invalid format.");
    }
    studyNotesLoaded = true;
  } catch (error) {
    console.error("Could not load personal anatomy notes.", error);
    byId("anatomy-study-note-status").textContent = `Could not load local notes: ${error.message}`;
    byId("anatomy-study-note-status").classList.add("error");
    studyNotes = {};
    studyNotesLoaded = true;
  }
}

function activeStudyRecord() {
  if (!currentStudyTarget) return null;
  return studyNotes[`${currentPart.id}:${currentStudyTarget.id}`] || {bookmarked: false, note: ""};
}

function renderStudyTarget() {
  const bookmark = byId("anatomy-bookmark");
  const note = byId("anatomy-study-note");
  if (!currentStudyTarget || !currentPart) {
    bookmark.disabled = true;
    note.disabled = true;
    return;
  }
  loadStudyNotes();
  const record = activeStudyRecord();
  bookmark.disabled = false;
  bookmark.setAttribute("aria-pressed", String(record.bookmarked));
  bookmark.setAttribute("aria-label", record.bookmarked ? "Remove bookmark" : "Bookmark structure");
  bookmark.title = record.bookmarked ? "Remove bookmark" : "Bookmark structure";
  note.disabled = false;
  if (note.value !== record.note) note.value = record.note;
  byId("anatomy-study-note-status").textContent = record.bookmarked
    ? "Bookmarked · notes save in this browser."
    : "Notes and bookmarks save in this browser.";
  byId("anatomy-study-note-status").classList.remove("error");
}

function saveStudyRecord(update) {
  if (!currentStudyTarget || !currentPart) return;
  const key = `${currentPart.id}:${currentStudyTarget.id}`;
  const record = {...activeStudyRecord(), ...update};
  studyNotes[key] = record;
  try {
    localStorage.setItem(STUDY_NOTES_KEY, JSON.stringify(studyNotes));
    byId("anatomy-study-note-status").textContent = record.bookmarked
      ? "Bookmarked · note saved in this browser."
      : "Note saved in this browser.";
    byId("anatomy-study-note-status").classList.remove("error");
  } catch (error) {
    console.error("Could not save personal anatomy notes.", error);
    byId("anatomy-study-note-status").textContent = `Could not save local note: ${error.message}`;
    byId("anatomy-study-note-status").classList.add("error");
  }
}

function showInspection(title, detail, id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), material = null, pronunciation = "") {
  const panel = byId("anatomy-inspection");
  panel.replaceChildren();
  const heading = document.createElement("div");
  heading.className = "anatomy-inspection-heading";
  const name = document.createElement("strong");
  name.textContent = title;
  heading.append(name, makePronounceButton(title, pronunciation));
  const description = document.createElement("p");
  description.textContent = detail || "";
  panel.append(heading, description);
  panel.hidden = false;
  currentStudyTarget = {id, label: title, pronunciation, materialName: material?.name || ""};
  selectedMaterial = material;
  selectedMaterialName = material?.name || "";
  updateLayerActions();
  renderStudyTarget();
  updateDeepLink(id);
}

function updateLabelToggle() {
  const button = byId("anatomy-label-toggle");
  button.dataset.labelsVisible = String(labelsVisible);
  button.setAttribute("aria-pressed", String(labelsVisible));
  button.setAttribute("aria-label", labelsVisible ? "Hide labels" : "Show labels");
  button.title = labelsVisible ? "Hide labels" : "Show labels";
}

function showProgress(status, progress = 0, visible = true) {
  byId("anatomy-load-status").textContent = status;
  byId("anatomy-progress").value = progress;
  byId("anatomy-loader").hidden = !visible;
}

function formatNodeName(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, character => character.toUpperCase());
}

function findSurfaceName(hit) {
  const queue = [{value: hit, depth: 0}];
  const visited = new Set();
  while (queue.length) {
    const {value, depth} = queue.shift();
    if (!value || typeof value !== "object" || visited.has(value) || depth > 4) continue;
    visited.add(value);
    if (typeof value.name === "string" && value.name.trim()) return value.name;
    for (const key of ["surface", "node", "mesh", "primitive", "object"]) {
      if (value[key] && typeof value[key] === "object") queue.push({value: value[key], depth: depth + 1});
    }
  }
  return "";
}

function clickModel(event) {
  if (!currentViewer || event.target.closest?.(".anatomy-hotspot")) return;
  if (adminHotspotCaptureMode) {
    captureAdminHotspot(event);
    return;
  }
  if (addLabelMode) {
    createLabel(event);
    return;
  }
  const hit = currentViewer.surfaceFromPoint?.(event.clientX, event.clientY);
  const material = resolveHitMaterial(hit);
  const meshName = findSurfaceName(hit);
  if (meshName) {
    const title = formatNodeName(meshName);
    showInspection(title, "Mesh selected from the model.", meshName.toLowerCase().replace(/[^a-z0-9]+/g, "-"), material, "");
  } else if (material?.name) {
    showInspection(formatNodeName(material.name), "Material selected from the model.", material.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), material);
  } else {
    showInspection("Surface selected", "This model does not expose a mesh or material name for the selected surface. Name its glTF node or mesh to show a descriptive label here.");
  }
}

function createLabel(event) {
  const coordinates = currentViewer.positionAndNormalFromPoint?.(event.clientX, event.clientY);
  if (!coordinates?.position || !coordinates?.normal) {
    setLabelStatus("No model surface was hit. Click directly on the model, not its background.", true);
    return;
  }
  const label = window.prompt("Label title:");
  if (label === null || !label.trim()) return;
  const detail = window.prompt("Short description:");
  if (detail === null) return;
  const id = label.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `label-${Date.now()}`;
  const hotspot = {
    id: `${id}-${currentPart.hotspots.length + 1}`,
    label: label.trim(),
    detail: detail.trim(),
    position: `${coordinates.position.x}m ${coordinates.position.y}m ${coordinates.position.z}m`,
    normal: `${coordinates.normal.x} ${coordinates.normal.y} ${coordinates.normal.z}`
  };
  currentPart.hotspots.push(hotspot);
  labelsVisible = true;
  updateLabelToggle();
  renderHotspots();
  showInspection(hotspot.label, hotspot.detail, hotspot.id, resolveConfiguredMaterial(hotspot.materialName), hotspot.pronunciation);
  renderTour();
  byId("anatomy-copy-labels").disabled = false;
  setLabelStatus(`“${hotspot.label}” is previewed on the model. Copy the updated part JSON to save it.`);
}

function makeViewer(part, requestId) {
  if (currentViewer) {
    currentViewer.src = "";
    currentViewer.remove();
  }
  const viewer = document.createElement("model-viewer");
  viewer.setAttribute("camera-controls", "");
  viewer.style.touchAction = "pan-y";
  viewer.setAttribute("interaction-prompt", "none");
  viewer.setAttribute("ar", "");
  viewer.setAttribute("ar-modes", "webxr scene-viewer quick-look");
  if (part.iosSrc) viewer.setAttribute("ios-src", part.iosSrc);
  viewer.setAttribute("alt", `${part.name} 3D model`);
  viewer.setAttribute("exposure", "1");
  viewer.classList.add("anatomy-model-loading");
  if (part.cameraOrbit) viewer.setAttribute("camera-orbit", part.cameraOrbit);
  const arButton = document.createElement("button");
  arButton.type = "button";
  arButton.className = "anatomy-ar-button";
  arButton.slot = "ar-button";
  arButton.textContent = "View in AR";
  arButton.setAttribute("aria-label", `View ${part.name} in augmented reality`);
  viewer.append(arButton);
  viewer.addEventListener("progress", event => {
    if (viewer !== currentViewer || requestId !== selectionRequestId) return;
    const progress = event.detail.totalProgress || 0;
    showProgress(`Loading ${part.name}… ${Math.round(progress * 100)}%`, progress);
  });
  viewer.addEventListener("load", () => {
    if (viewer !== currentViewer || requestId !== selectionRequestId) return;
    if (adminOpen && viewer.dataset.usingFallback !== "true" && previewState?.partId !== part.id) {
      modelAvailability.set(part.id, {status: isRemoteModelUrl(part.modelUrl) ? "linked" : "ready"});
      renderAdminParts();
    }
    snapshotMaterials();
    setLightingPreset(byId("anatomy-lighting").value);
    renderHotspots();
    renderTour();
    renderQuizHighlight();
    const modelSource = viewer.dataset.usingFallback === "true"
      ? "Demo sample loaded (not an anatomy model)."
      : `${part.name} model loaded.`;
    showProgress(`${modelSource} Drag to orbit; scroll or pinch to zoom.`, 1, false);
    byId("anatomy-load-demo").hidden = true;
    if (adminOpen && previewState?.partId !== part.id && isRemoteModelUrl(part.modelUrl)) {
      setAdminMessage(`The remote model loaded successfully for ${part.name}.`);
    }
    requestAnimationFrame(() => viewer.classList.remove("anatomy-model-loading"));
  });
  viewer.addEventListener("error", () => {
    if (viewer !== currentViewer || requestId !== selectionRequestId) return;
    const demoButton = byId("anatomy-load-demo");
    demoButton.hidden = !part.fallbackModelUrl || viewer.dataset.usingFallback === "true";
    const usingFallback = viewer.dataset.usingFallback === "true";
    const previewingFile = previewState?.partId === part.id;
    const remoteUrl = !previewingFile && isRemoteModelUrl(part.modelUrl);
    showProgress(usingFallback
      ? "The optional demo model could not load. Check your connection."
      : remoteUrl
        ? `Could not load model URL ${part.modelUrl}. Check the GLB and the host's CORS settings.`
        : `No local model found at ${partModelUrl(part)}. Add the anatomy GLB there, or load the optional non-anatomical demo.`, 0);
    if (adminOpen && !usingFallback) {
      modelAvailability.set(part.id, {status: "error", error: "Model Viewer could not load this GLB; verify the file and CORS access."});
      renderAdminParts();
      setAdminMessage(remoteUrl
        ? "The URL responded, but the viewer could not load it. Verify it's a valid .glb and that the host allows CORS."
        : "The preview or local GLB could not be loaded. Verify that the file is a valid .glb.", true);
    }
  });
  viewer.addEventListener("click", clickModel);
  byId("anatomy-model-slot").replaceChildren(viewer);
  currentViewer = viewer;
  viewer.src = partModelUrl(part);
  renderHotspots();
}

let selectionRequestId = 0;
async function selectPart(part, {updateUrl = true} = {}) {
  if (currentPart?.id !== part.id) {
    modelUrlRequestId += 1;
    modelUrlController?.abort();
    modelUrlController = null;
    window.speechSynthesis?.cancel();
  }
  if (quizMode) toggleQuiz(false);
  currentPart = part;
  selectedAdminHotspotId = "";
  adminHotspotDraft = null;
  if (adminOpen) {
    renderAdminParts();
    renderAdminEditor();
  }
  currentStudyTarget = {id: part.id, label: part.name, pronunciation: part.pronunciation || ""};
  selectedMaterial = null;
  selectedMaterialName = "";
  materialBaselines = new Map();
  hiddenMaterials.clear();
  isolatedMaterial = null;
  tourIndex = -1;
  byId("anatomy-view-select").value = "default";
  const requestId = ++selectionRequestId;
  byId("anatomy-part-name").textContent = part.name;
  byId("anatomy-part-category").textContent = `${regionOf(part)}${formatSystems(part) ? ` · ${formatSystems(part)}` : ""}`;
  byId("anatomy-part-overview").textContent = part.overview;
  byId("anatomy-inspection").hidden = true;
  byId("anatomy-copy-labels").disabled = !part.hotspots?.length;
  byId("anatomy-load-demo").hidden = true;
  byId("anatomy-add-label").setAttribute("aria-pressed", String(addLabelMode));
  byId("anatomy-quiz-panel").hidden = true;
  byId("anatomy-quiz-toggle").setAttribute("aria-pressed", "false");
  renderStudyTarget();
  renderTour();
  updateLayerActions();
  if (updateUrl) updateDeepLink();
  renderPartList();
  showProgress(`Preparing ${part.name}…`, 0);
  try {
    await loadModelViewer();
    if (!active || requestId !== selectionRequestId) return;
    makeViewer(part, requestId);
  } catch (error) {
    if (requestId !== selectionRequestId) return;
    console.error("Could not prepare the 3D model viewer.", error);
    showProgress(error.message, 0);
  }
}

function resetView() {
  if (!currentViewer || !currentPart) return;
  currentViewer.setAttribute("camera-target", "auto");
  if (currentPart.cameraOrbit) currentViewer.setAttribute("camera-orbit", currentPart.cameraOrbit);
  else currentViewer.removeAttribute("camera-orbit");
  byId("anatomy-view-select").value = "default";
  tourIndex = -1;
  renderTour();
  updateDeepLink();
}

function setAnatomicalView(view) {
  if (!currentViewer || !currentPart) return;
  const angles = {
    anterior: [0, 90],
    posterior: [180, 90],
    leftLateral: [90, 90],
    rightLateral: [270, 90],
    superior: [0, 0],
    inferior: [0, 180]
  };
  if (view === "default") {
    if (currentPart.cameraOrbit) currentViewer.setAttribute("camera-orbit", currentPart.cameraOrbit);
    else currentViewer.removeAttribute("camera-orbit");
    return;
  }
  const angle = angles[view];
  if (!angle) return;
  const radius = currentPart.cameraOrbit?.trim().split(/\s+/)[2] || "auto";
  currentViewer.setAttribute("camera-orbit", `${angle[0]}deg ${angle[1]}deg ${radius}`);
}

function stageIsFullscreen() {
  const stage = byId("anatomy-stage");
  return document.fullscreenElement === stage || document.webkitFullscreenElement === stage;
}

function updateFullscreenControls() {
  const fullscreen = stageIsFullscreen();
  const button = byId("anatomy-fullscreen");
  button.setAttribute("aria-label", fullscreen ? "Exit fullscreen" : "View model fullscreen");
  button.title = fullscreen ? "Exit fullscreen" : "View model fullscreen";
  button.dataset.fullscreen = String(fullscreen);
}

async function toggleFullscreen() {
  const stage = byId("anatomy-stage");
  try {
    if (stageIsFullscreen()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (!exit) throw new Error("Fullscreen controls are not supported in this browser.");
      await exit.call(document);
      return;
    }
    const request = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (!request) throw new Error("Fullscreen viewing is not supported in this browser.");
    await request.call(stage);
  } catch (error) {
    console.error("Could not change anatomy viewer fullscreen mode.", error);
    showProgress(`Fullscreen unavailable: ${error.message}`, 1);
  }
}

function copyCurrentPart() {
  if (!currentPart) return;
  const part = currentPart;
  const snippet = JSON.stringify(part, null, 2);
  copyJsonSnippet(snippet, `${part.id}.json`).then(result => {
    setLabelStatus(result.copied
      ? "Updated part JSON copied. Paste it back into anatomyParts.json to save these labels."
      : `Clipboard unavailable (${result.error.message}); downloaded ${part.id}.json instead.`);
  }).catch(error => setLabelStatus(`Could not copy or download the part JSON: ${error.message}`, true));
}

function ensureStyles() {
  if (document.querySelector('link[data-anatomy-styles]')) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "./anatomy-explorer.css";
  link.dataset.anatomyStyles = "true";
  document.head.append(link);
}

function moveStageToAdmin() {
  const stage = byId("anatomy-stage");
  const host = byId("anatomy-admin-preview");
  if (stage && host && stage.parentElement !== host) host.append(stage);
}

function restoreStageToExplorer() {
  const stage = byId("anatomy-stage");
  const placeholder = byId("anatomy-stage-placeholder");
  if (stage && placeholder?.parentElement && stage.parentElement !== placeholder.parentElement) {
    placeholder.parentElement.insertBefore(stage, placeholder.nextSibling);
  }
}

async function activateWithMode(adminMode) {
  if (active && adminOpen === adminMode) return;
  if (active) deactivate();
  const validPage = adminMode
    ? !byId("page-admin").classList.contains("hidden") && Boolean(document.querySelector('[data-admin-tab="anatomy-admin-studio"][aria-selected="true"]'))
    : !byId("planner-anatomy").classList.contains("hidden");
  if (!validPage) return;
  const activationId = ++activationRequestId;
  active = true;
  adminOpen = adminMode;
  byId("anatomy-toolbar").classList.add("is-collapsed");
  byId("anatomy-toolbar-toggle").setAttribute("aria-expanded", "false");
  byId("anatomy-toolbar-toggle").setAttribute("aria-label", "Expand viewer tools");
  byId("anatomy-toolbar-toggle").title = "Expand viewer tools";
  if (adminMode) moveStageToAdmin();
  else restoreStageToExplorer();
  ensureStyles();
  const menu = byId("anatomy-menu");
  menuLayoutQuery = window.matchMedia("(max-width: 850px)");
  menuLayoutListener = event => {
    menu.open = !event.matches;
  };
  if (menuLayoutQuery.addEventListener) menuLayoutQuery.addEventListener("change", menuLayoutListener);
  else menuLayoutQuery.addListener(menuLayoutListener);
  menu.open = !menuLayoutQuery.matches;
  if (!controlsInitialized) {
    byId("anatomy-mobile-menu").addEventListener("click", async () => {
      if (stageIsFullscreen()) {
        await toggleFullscreen();
        menu.open = true;
        return;
      }
      menu.open = !menu.open;
    });
    byId("anatomy-toolbar-toggle").addEventListener("click", event => {
      const expanded = event.currentTarget.getAttribute("aria-expanded") !== "true";
      byId("anatomy-toolbar").classList.toggle("is-collapsed", !expanded);
      event.currentTarget.setAttribute("aria-expanded", String(expanded));
      event.currentTarget.setAttribute("aria-label", expanded ? "Collapse viewer tools" : "Expand viewer tools");
      event.currentTarget.title = expanded ? "Collapse viewer tools" : "Expand viewer tools";
    });
    byId("anatomy-search").addEventListener("input", renderPartList);
    byId("anatomy-category").addEventListener("change", renderPartList);
    byId("anatomy-system").addEventListener("change", renderPartList);
    byId("anatomy-view-select").addEventListener("change", event => setAnatomicalView(event.currentTarget.value));
    byId("anatomy-reset").addEventListener("click", resetView);
    byId("anatomy-fullscreen").addEventListener("click", toggleFullscreen);
    byId("anatomy-label-toggle").addEventListener("click", event => {
      labelsVisible = !labelsVisible;
      updateLabelToggle();
      renderHotspots();
      if (quizMode) renderQuizHighlight();
    });
    byId("anatomy-add-label").addEventListener("click", event => {
      addLabelMode = !addLabelMode;
      event.currentTarget.setAttribute("aria-pressed", String(addLabelMode));
      event.currentTarget.setAttribute("aria-label", addLabelMode ? "Exit add label mode" : "Add label mode");
      event.currentTarget.title = addLabelMode ? "Exit add label mode" : "Add label mode";
      byId("planner-anatomy").classList.toggle("anatomy-add-mode", addLabelMode);
      setLabelStatus(addLabelMode ? "Click directly on a model surface to place a new hotspot." : "Add Label Mode is off.");
    });
    byId("anatomy-copy-labels").addEventListener("click", copyCurrentPart);
    byId("anatomy-load-demo").addEventListener("click", () => {
      if (!currentViewer || !currentPart?.fallbackModelUrl) return;
      currentViewer.dataset.usingFallback = "true";
      activeDemoIds.add(currentPart.id);
      renderAdminParts();
      currentViewer.src = currentPart.fallbackModelUrl;
      byId("anatomy-load-demo").hidden = true;
      showProgress("Loading optional demo sample (not an anatomy model)…", 0);
    });
    byId("anatomy-xray").addEventListener("click", () => setXray(!xrayEnabled));
    byId("anatomy-opacity").addEventListener("input", event => {
      xrayOpacity = Number(event.currentTarget.value) / 100;
      applyMaterialState();
    });
    byId("anatomy-lighting").addEventListener("change", event => setLightingPreset(event.currentTarget.value));
    byId("anatomy-hide-layer").addEventListener("click", hideSelectedLayer);
    byId("anatomy-isolate-layer").addEventListener("click", isolateSelectedLayer);
    byId("anatomy-restore-layers").addEventListener("click", restoreAllLayers);
    byId("anatomy-snapshot").addEventListener("click", saveSnapshot);
    byId("anatomy-admin-region").addEventListener("change", renderAdminParts);
    byId("anatomy-admin-status-filter").addEventListener("change", renderAdminParts);
    byId("anatomy-admin-refresh").addEventListener("click", checkModelFiles);
    byId("anatomy-admin-file").addEventListener("change", event => {
      const file = event.currentTarget.files?.[0];
      const part = currentPart && atlasParts().find(item => item.id === currentPart.id);
      if (file && part) setPreviewFile(part, file);
      event.currentTarget.value = "";
    });
    byId("anatomy-admin-model-url-check").addEventListener("click", applyAdminModelUrl);
    byId("anatomy-admin-choose-folder").addEventListener("click", chooseModelsFolder);
    byId("anatomy-admin-save-model").addEventListener("click", savePreviewModel);
    byId("anatomy-admin-download-model").addEventListener("click", downloadPreviewModel);
    byId("anatomy-admin-fields").querySelectorAll("[data-anatomy-admin-field]").forEach(input => {
      input.addEventListener("input", updateAdminPartField);
    });
    byId("anatomy-admin-hotspot-select").addEventListener("change", event => {
      chooseAdminHotspot(event.currentTarget.value);
    });
    byId("anatomy-admin-hotspot-label").addEventListener("input", event => {
      if (!adminHotspotDraft) return;
      adminHotspotDraft.label = event.currentTarget.value;
      renderAdminHotspotPreview();
    });
    byId("anatomy-admin-hotspot-detail").addEventListener("input", event => {
      if (adminHotspotDraft) adminHotspotDraft.detail = event.currentTarget.value;
    });
    byId("anatomy-admin-new-hotspot").addEventListener("click", () => {
      chooseAdminHotspot("");
      setAdminMessage("Enter a label and detail, then set its position on the model.");
      byId("anatomy-admin-hotspot-label").focus();
    });
    byId("anatomy-admin-place-hotspot").addEventListener("click", () => {
      if (!currentViewer) {
        setAdminMessage("Wait for a model to load before placing a hotspot.", true);
        return;
      }
      adminHotspotDraft = adminHotspotDraft || {id: "", label: "", detail: "", position: null, normal: null};
      adminHotspotCaptureMode = "place";
      setAdminMessage("Click directly on the model surface to capture the hotspot position and normal.");
    });
    byId("anatomy-admin-save-hotspot").addEventListener("click", saveAdminHotspot);
    byId("anatomy-admin-remove-hotspot").addEventListener("click", removeAdminHotspot);
    byId("anatomy-admin-export-json").addEventListener("click", exportAdminCatalog);
    byId("anatomy-admin-copy-part").addEventListener("click", copyAdminPart);
    byId("anatomy-pronounce").addEventListener("click", () => {
      const target = currentStudyTarget || currentPart;
      if (target) pronounceStructure(target.pronunciation || target.label || target.name);
    });
    byId("anatomy-bookmark").addEventListener("click", () => {
      const record = activeStudyRecord();
      if (record) saveStudyRecord({bookmarked: !record.bookmarked});
      renderStudyTarget();
    });
    byId("anatomy-study-note").addEventListener("input", event => saveStudyRecord({note: event.currentTarget.value}));
    byId("anatomy-tour-previous").addEventListener("click", () => moveTour(-1));
    byId("anatomy-tour-next").addEventListener("click", () => moveTour(1));
    byId("anatomy-tour-speak").addEventListener("click", () => {
      const target = tourStructures()[tourIndex];
      if (target) pronounceStructure(target.pronunciation || target.label);
    });
    byId("anatomy-quiz-toggle").addEventListener("click", () => toggleQuiz(!quizMode));
    byId("anatomy-quiz-next").addEventListener("click", nextQuizQuestion);
    controlsInitialized = true;
  }
  document.addEventListener("fullscreenchange", updateFullscreenControls);
  document.addEventListener("webkitfullscreenchange", updateFullscreenControls);
  document.addEventListener("keydown", handleAnatomyShortcut);
  window.anatomyExplorerDeactivate = deactivate;
  try {
    await loadParts();
    if (activationId !== activationRequestId || !active || adminOpen !== adminMode) return;
    if (!categoriesInitialized) {
      const categories = [...new Set(parts.map(regionOf))].sort();
      categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        byId("anatomy-category").append(option);
      });
      categoriesInitialized = true;
    }
    if (!systemsInitialized) {
      const systems = [...new Set(parts.flatMap(systemsOf))].sort();
      systems.forEach(system => {
        const option = document.createElement("option");
        option.value = system;
        option.textContent = system;
        byId("anatomy-system").append(option);
      });
      systemsInitialized = true;
    }
    initAdminFilters();
    renderAdminParts();
    renderAdminEditor();
    renderPartList();
    if (active && parts.length) {
      if (adminMode) {
        const part = atlasParts().find(item => item.id === currentPart?.id) || atlasParts()[0];
        if (part) await selectPart(part, {updateUrl: false});
        if (activationId === activationRequestId && active && adminOpen) checkModelFiles();
      } else {
        const url = new URL(window.location.href);
        const linkedPart = parts.find(part => part.id === url.searchParams.get("part"));
        const part = linkedPart || parts.find(item => item.id === currentPart?.id) || parts[0];
        await selectPart(part, {updateUrl: !linkedPart});
        if (activationId !== activationRequestId || !active || adminOpen !== adminMode) return;
        const structureId = linkedPart && url.searchParams.get("structure");
        const structure = structureId && getStudyStructures().find(item => item.id === structureId);
        if (structure) {
          focusStructure(structure);
          showInspection(structure.label, structure.detail, structure.id, resolveConfiguredMaterial(structure.materialName), structure.pronunciation);
          syncTourToStructure(structure.id);
        }
      }
    }
  } catch (error) {
    if (activationId !== activationRequestId) return;
    console.error("Could not initialize the anatomy explorer.", error);
    showProgress(error.message, 0);
  }
}

export async function activate() {
  await activateWithMode(false);
}

export async function activateAdminStudio() {
  await activateWithMode(true);
}

export function deactivate() {
  active = false;
  adminOpen = false;
  activationRequestId += 1;
  document.removeEventListener("fullscreenchange", updateFullscreenControls);
  document.removeEventListener("webkitfullscreenchange", updateFullscreenControls);
  document.removeEventListener("keydown", handleAnatomyShortcut);
  if (menuLayoutQuery && menuLayoutListener) {
    if (menuLayoutQuery.removeEventListener) menuLayoutQuery.removeEventListener("change", menuLayoutListener);
    else menuLayoutQuery.removeListener(menuLayoutListener);
  }
  menuLayoutQuery = null;
  menuLayoutListener = null;
  adminHotspotCaptureMode = "";
  selectionRequestId += 1;
  modelUrlRequestId += 1;
  modelUrlController?.abort();
  modelUrlController = null;
  modelScanRequest += 1;
  modelScanController?.abort();
  modelScanController = null;
  addLabelMode = false;
  byId("anatomy-add-label")?.setAttribute("aria-pressed", "false");
  byId("anatomy-add-label")?.setAttribute("aria-label", "Add label mode");
  byId("anatomy-add-label")?.setAttribute("title", "Add label mode");
  byId("planner-anatomy")?.classList.remove("anatomy-add-mode");
  if (stageIsFullscreen()) {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) {
      const result = exit.call(document);
      result?.catch(error => console.error("Could not exit fullscreen while closing the anatomy viewer.", error));
    }
  }
  if (currentViewer) {
    currentViewer.src = "";
    currentViewer.remove();
    currentViewer = null;
  }
  if (previewState) {
    URL.revokeObjectURL(previewState.url);
    modelAvailability.delete(previewState.partId);
    previewState = null;
  }
  window.speechSynthesis?.cancel();
  materialBaselines.clear();
  hiddenMaterials.clear();
  isolatedMaterial = null;
  selectedMaterial = null;
  restoreStageToExplorer();
  byId("anatomy-model-slot")?.replaceChildren();
}

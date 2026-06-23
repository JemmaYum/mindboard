import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import logoIconUrl from "../mindboard-logo-icon.svg";
import "./styles.css";

const OLD_STORAGE_KEY = "idea-sticky-wall:v1";
const CANVAS_INDEX_KEY = "idea-sticky-wall:canvases:v1";
const ACTIVE_CANVAS_KEY = "idea-sticky-wall:active-canvas:v1";
const CANVAS_KEY_PREFIX = "idea-sticky-wall:canvas:v1:";
const NOTE_W = 240;
const NOTE_H = 144;
const SPARK_W = 216;
const SPARK_H = 120;

const COLORS = [
  { name: "柠檬", bg: "#fff3a6", chip: "#f5c842", text: "#3f3520" },
  { name: "薄荷", bg: "#cdf7dc", chip: "#6bcf91", text: "#20392d" },
  { name: "桃粉", bg: "#ffd5df", chip: "#f28aa4", text: "#432731" },
  { name: "天蓝", bg: "#cfe8ff", chip: "#6ba8de", text: "#20364a" },
  { name: "薰衣草", bg: "#ded7ff", chip: "#9b8df0", text: "#302a4c" },
  { name: "奶油", bg: "#ffe3b5", chip: "#e4a84e", text: "#463723" },
  { name: "鼠尾草", bg: "#d9ead3", chip: "#86aa7a", text: "#2b3b29" },
  { name: "珊瑚", bg: "#ffc9b8", chip: "#ed8064", text: "#4a2d25" }
];

const CARD_TYPES = {
  project: {
    label: "项目卡",
    icon: "🔧",
    bar: "#f97316",
    description: "工具、产品、服务和正在推进的项目"
  },
  concept: {
    label: "知识概念卡",
    icon: "🧠",
    bar: "#8b5cf6",
    description: "概念、定义、领域和知识关系"
  },
  content: {
    label: "内容选题卡",
    icon: "📢",
    bar: "#14b8a6",
    description: "平台选题、素材、制作和发布状态"
  },
  spark: {
    label: "灵感火花卡",
    icon: "⚡",
    bar: "#eab308",
    description: "一句轻盈但值得留下的话"
  },
  character: {
    label: "人物卡",
    icon: "👤",
    bar: "#e11d48",
    description: "人物、关系、优势和注意点"
  }
};

const TYPE_ORDER = ["project", "concept", "content", "spark", "character"];
const SHAPES = ["工具", "内容", "产品", "服务", "库", "其他"];
const PROJECT_STATUSES = ["💡念头", "🔬研究中", "🔨动过手", "⏸搁置", "🔥在做", "✅完成", "🗑放弃"];
const CONCEPT_KINDS = [
  { value: "机制原理", color: "#60a5fa" },
  { value: "实体事物", color: "#4ade80" },
  { value: "方法流程", color: "#fb923c" },
  { value: "自我认知", color: "#f9a8d4" },
  { value: "人造构念", color: "#a78bfa" }
];
const MATURITIES = ["🌱萌芽", "🌿生长", "🌳常青"];
const PLATFORMS = ["小红书", "B站", "公众号", "YouTube", "其他"];
const CONTENT_STATUSES = ["💡选题", "✍️写作中", "📷制作中", "✅已发布"];
const CHARACTER_TYPES = ["虚构角色", "现实人物", "自己"];

function defaultFieldsFor(type) {
  if (type === "concept") {
    return {
      conceptName: "新概念",
      definition: "",
      domain: "",
      nature: "机制原理",
      maturity: "🌱萌芽",
      relatedConcepts: "",
      notes: "",
      color: COLORS[4].bg
    };
  }
  if (type === "content") {
    return {
      topicTitle: "新选题",
      contentSummary: "",
      platforms: ["小红书"],
      source: "",
      status: "💡选题",
      notes: "",
      color: COLORS[1].bg
    };
  }
  if (type === "spark") {
    return {
      spark: "新的灵感火花",
      notes: "",
      color: COLORS[5].bg
    };
  }
  if (type === "character") {
    return {
      personName: "新人物",
      identity: "",
      characterType: "虚构角色",
      traits: "",
      workStyle: "",
      relationship: "",
      strengths: "",
      cautions: "",
      color: COLORS[2].bg
    };
  }
  return {
    title: "新项目",
    summary: "",
    description: "",
    core: "",
    shape: "其他",
    status: "💡念头",
    excitement: 3,
    color: COLORS[0].bg
  };
}

function normalizeNote(note) {
  const type = note.type || "project";
  return {
    ...defaultFieldsFor(type),
    ...note,
    type,
    groupId: note.groupId || null
  };
}

const demoCanvasState = {
  notes: [
    normalizeNote({
      id: crypto.randomUUID(),
      type: "project",
      title: "双击空白处新建想法",
      summary: "拖拽、缩放、连线，把脑内碎片贴到白板上。",
      description: "",
      core: "",
      shape: "工具",
      status: "💡念头",
      excitement: 4,
      color: COLORS[0].bg,
      x: -120,
      y: -80,
      groupId: null
    })
  ],
  links: [],
  groups: [],
  viewport: { x: 0, y: 0, scale: 1 }
};

const emptyCanvasState = {
  notes: [],
  links: [],
  groups: [],
  viewport: { x: 0, y: 0, scale: 1 }
};

function normalizeCanvasData(data) {
  return {
    ...emptyCanvasState,
    ...data,
    notes: (data?.notes || []).map(normalizeNote),
    links: data?.links || [],
    groups: data?.groups || [],
    viewport: data?.viewport || emptyCanvasState.viewport
  };
}

function canvasStorageKey(id) {
  return `${CANVAS_KEY_PREFIX}${id}`;
}

function formatCanvasNameDate(date = new Date()) {
  return date.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
}

function defaultCanvasName(date = new Date()) {
  return `未命名画布 ${formatCanvasNameDate(date)}`;
}

function saveCanvasData(id, data) {
  localStorage.setItem(canvasStorageKey(id), JSON.stringify(normalizeCanvasData(data)));
}

function loadCanvasData(id) {
  try {
    const raw = localStorage.getItem(canvasStorageKey(id));
    return raw ? normalizeCanvasData(JSON.parse(raw)) : emptyCanvasState;
  } catch {
    return emptyCanvasState;
  }
}

function readIndex() {
  try {
    const raw = localStorage.getItem(CANVAS_INDEX_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeIndex(canvases) {
  localStorage.setItem(CANVAS_INDEX_KEY, JSON.stringify(canvases));
}

function createCanvasRecord(date = new Date()) {
  return {
    id: crypto.randomUUID(),
    name: defaultCanvasName(date),
    createdAt: date.toISOString(),
    updatedAt: date.toISOString()
  };
}

function migrateOldCanvasIfNeeded() {
  const existing = readIndex();
  if (existing?.length) return existing;

  const now = new Date();
  const first = createCanvasRecord(now);
  let firstData = emptyCanvasState;

  try {
    const oldRaw = localStorage.getItem(OLD_STORAGE_KEY);
    if (oldRaw) {
      firstData = normalizeCanvasData(JSON.parse(oldRaw));
    }
  } catch {
    firstData = demoCanvasState;
  }

  saveCanvasData(first.id, firstData);
  writeIndex([first]);
  localStorage.setItem(ACTIVE_CANVAS_KEY, first.id);
  return [first];
}

function loadWorkspace() {
  const canvases = migrateOldCanvasIfNeeded();
  const activeFromStorage = localStorage.getItem(ACTIVE_CANVAS_KEY);
  const activeCanvasId = canvases.some((canvas) => canvas.id === activeFromStorage)
    ? activeFromStorage
    : canvases[0].id;
  localStorage.setItem(ACTIVE_CANVAS_KEY, activeCanvasId);
  return {
    canvases,
    activeCanvasId,
    state: loadCanvasData(activeCanvasId)
  };
}

function buildExportData(data) {
  const canvasData = normalizeCanvasData(data);
  const groupCardIds = Object.fromEntries(canvasData.groups.map((group) => [group.id, []]));
  canvasData.notes.forEach((note) => {
    if (note.groupId && groupCardIds[note.groupId]) groupCardIds[note.groupId].push(note.id);
  });
  return {
    cards: canvasData.notes.map((note) => ({
      ...normalizeNote(note),
      position: { x: note.x, y: note.y }
    })),
    links: canvasData.links.map((link) => ({
      id: link.id,
      fromCardId: link.from,
      toCardId: link.to
    })),
    groups: canvasData.groups.map((group) => ({
      ...group,
      cardIds: groupCardIds[group.id] || []
    }))
  };
}

function canvasDataFromExport(data) {
  if (!data || typeof data !== "object") throw new Error("JSON 不是有效的对象。");

  const cards = Array.isArray(data.cards) ? data.cards : Array.isArray(data.notes) ? data.notes : null;
  if (!cards) throw new Error("没有找到卡片数据。");

  const notes = cards.map((card) =>
    normalizeNote({
      ...card,
      id: card.id || crypto.randomUUID(),
      x: Number.isFinite(card.x) ? card.x : card.position?.x || 0,
      y: Number.isFinite(card.y) ? card.y : card.position?.y || 0,
      groupId: card.groupId || null
    })
  );

  return normalizeCanvasData({
    notes,
    links: (data.links || []).map((link) => ({
      id: link.id || crypto.randomUUID(),
      from: link.from || link.fromCardId,
      to: link.to || link.toCardId
    })).filter((link) => link.from && link.to),
    groups: (data.groups || []).map((group) => {
      const { cardIds, ...rest } = group;
      return { ...rest, id: group.id || crypto.randomUUID(), title: group.title || "导入分组" };
    }),
    viewport: data.viewport || emptyCanvasState.viewport
  });
}

function canvasesFromImportJson(json) {
  if (Array.isArray(json?.canvases)) {
    return json.canvases.map((canvas, index) => ({
      name: canvas.name || canvas.canvas?.name || `导入画布 ${index + 1}`,
      data: canvasDataFromExport(canvas.data || canvas)
    }));
  }
  return [
    {
      name: json?.canvas?.name || json?.name || defaultCanvasName(),
      data: canvasDataFromExport(json)
    }
  ];
}

function searchableText(note) {
  return Object.entries(note)
    .filter(([, value]) => typeof value === "string" || Array.isArray(value))
    .map(([, value]) => (Array.isArray(value) ? value.join(" ") : value))
    .join(" ")
    .toLowerCase();
}

function noteDisplayTitle(note) {
  return (
    note.title ||
    note.conceptName ||
    note.topicTitle ||
    note.spark ||
    note.personName ||
    "未命名卡片"
  );
}

function App() {
  const initial = useMemo(loadWorkspace, []);
  const [canvases, setCanvases] = useState(initial.canvases);
  const [activeCanvasId, setActiveCanvasId] = useState(initial.activeCanvasId);
  const [notes, setNotes] = useState(initial.state.notes);
  const [links, setLinks] = useState(initial.state.links);
  const [groups, setGroups] = useState(initial.state.groups);
  const [viewport, setViewport] = useState(initial.state.viewport);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [typePicker, setTypePicker] = useState(null);
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [selectedLinkId, setSelectedLinkId] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [canvasPanelOpen, setCanvasPanelOpen] = useState(false);
  const [editingCanvasId, setEditingCanvasId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [importMenuOpen, setImportMenuOpen] = useState(false);
  const [importMode, setImportMode] = useState(null);
  const searchInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const now = new Date().toISOString();
    saveCanvasData(activeCanvasId, { notes, links, groups, viewport });
    setCanvases((current) => {
      const next = current.map((canvas) =>
        canvas.id === activeCanvasId ? { ...canvas, updatedAt: now } : canvas
      );
      writeIndex(next);
      return next;
    });
    localStorage.setItem(ACTIVE_CANVAS_KEY, activeCanvasId);
  }, [activeCanvasId, notes, links, groups, viewport]);

  const noteById = useMemo(
    () => Object.fromEntries(notes.map((note) => [note.id, note])),
    [notes]
  );
  const editingNote = notes.find((note) => note.id === editingNoteId);
  const activeCanvas = canvases.find((canvas) => canvas.id === activeCanvasId) || canvases[0];
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const matchingNotes = useMemo(
    () =>
      normalizedSearch
        ? notes.filter((note) => searchableText(note).includes(normalizedSearch))
        : [],
    [notes, normalizedSearch]
  );
  const matchingNoteIds = useMemo(
    () => new Set(matchingNotes.map((note) => note.id)),
    [matchingNotes]
  );

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (normalizedSearch && matchingNotes.length === 1) {
      centerNote(matchingNotes[0]);
    }
  }, [normalizedSearch, matchingNotes]);

  function noteSize(note) {
    return note.type === "spark"
      ? { width: SPARK_W, height: SPARK_H }
      : { width: NOTE_W, height: NOTE_H };
  }

  function centerNote(note) {
    const size = noteSize(note);
    setViewport((current) => ({
      ...current,
      x: window.innerWidth / 2 - (note.x + size.width / 2) * current.scale,
      y: window.innerHeight / 2 - (note.y + size.height / 2) * current.scale
    }));
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - viewport.x) / viewport.scale,
      y: (clientY - rect.top - viewport.y) / viewport.scale
    };
  }

  function colorFor(note) {
    return COLORS.find((color) => color.bg === note.color) || COLORS[0];
  }

  function currentCanvasData() {
    return { notes, links, groups, viewport };
  }

  function persistCurrentCanvas() {
    saveCanvasData(activeCanvasId, currentCanvasData());
  }

  function switchCanvas(id) {
    if (id === activeCanvasId) return;
    persistCurrentCanvas();
    const nextState = loadCanvasData(id);
    setEditingNoteId(null);
    setTypePicker(null);
    setConnectingFrom(null);
    setSelectedLinkId(null);
    setContextMenu(null);
    setEditingGroupId(null);
    setSearchQuery("");
    setActiveCanvasId(id);
    setNotes(nextState.notes);
    setLinks(nextState.links);
    setGroups(nextState.groups);
    setViewport(nextState.viewport);
    localStorage.setItem(ACTIVE_CANVAS_KEY, id);
  }

  function createCanvas() {
    persistCurrentCanvas();
    const nextCanvas = createCanvasRecord();
    saveCanvasData(nextCanvas.id, emptyCanvasState);
    const nextCanvases = [...canvases, nextCanvas];
    setCanvases(nextCanvases);
    writeIndex(nextCanvases);
    setEditingNoteId(null);
    setTypePicker(null);
    setConnectingFrom(null);
    setSelectedLinkId(null);
    setContextMenu(null);
    setEditingGroupId(null);
    setSearchQuery("");
    setActiveCanvasId(nextCanvas.id);
    setNotes([]);
    setLinks([]);
    setGroups([]);
    setViewport(emptyCanvasState.viewport);
    localStorage.setItem(ACTIVE_CANVAS_KEY, nextCanvas.id);
  }

  function renameCanvas(id, name) {
    const nextCanvases = canvases.map((canvas) =>
      canvas.id === id ? { ...canvas, name, updatedAt: new Date().toISOString() } : canvas
    );
    setCanvases(nextCanvases);
    writeIndex(nextCanvases);
  }

  function deleteCanvas(id) {
    if (canvases.length <= 1) return;
    const canvas = canvases.find((item) => item.id === id);
    const ok = window.confirm(`确定删除「${canvas?.name || "这张画布"}」吗？卡片、连线和分组都会从本机删除。`);
    if (!ok) return;

    const nextCanvases = canvases.filter((item) => item.id !== id);
    localStorage.removeItem(canvasStorageKey(id));
    setCanvases(nextCanvases);
    writeIndex(nextCanvases);

    if (id === activeCanvasId) {
      const nextActive = nextCanvases[0];
      const nextState = loadCanvasData(nextActive.id);
      setActiveCanvasId(nextActive.id);
      setNotes(nextState.notes);
      setLinks(nextState.links);
      setGroups(nextState.groups);
      setViewport(nextState.viewport);
      localStorage.setItem(ACTIVE_CANVAS_KEY, nextActive.id);
    }
  }

  function importAsNewCanvases(importedCanvases) {
    persistCurrentCanvas();
    const now = new Date().toISOString();
    const records = importedCanvases.map((item) => ({
      id: crypto.randomUUID(),
      name: item.name || defaultCanvasName(),
      createdAt: now,
      updatedAt: now
    }));
    records.forEach((record, index) => saveCanvasData(record.id, importedCanvases[index].data));
    const nextCanvases = [...canvases, ...records];
    setCanvases(nextCanvases);
    writeIndex(nextCanvases);
    const first = records[0];
    const firstData = loadCanvasData(first.id);
    setActiveCanvasId(first.id);
    setSearchQuery("");
    setNotes(firstData.notes);
    setLinks(firstData.links);
    setGroups(firstData.groups);
    setViewport(firstData.viewport);
    localStorage.setItem(ACTIVE_CANVAS_KEY, first.id);
    setCanvasPanelOpen(false);
  }

  function offsetPointIfNeeded(x, y, occupied) {
    let nextX = x;
    let nextY = y;
    let guard = 0;
    while (
      occupied.some((point) => Math.abs(point.x - nextX) < 42 && Math.abs(point.y - nextY) < 42) &&
      guard < 80
    ) {
      nextX += 34;
      nextY += 34;
      guard += 1;
    }
    occupied.push({ x: nextX, y: nextY });
    return { x: nextX, y: nextY };
  }

  function mergeIntoCurrentCanvas(importedCanvases) {
    const occupied = notes.map((note) => ({ x: note.x, y: note.y }));
    const importedNotes = [];
    const importedLinks = [];
    const importedGroups = [];

    importedCanvases.forEach((item, canvasIndex) => {
      const idMap = new Map();
      const groupMap = new Map();
      const baseOffset = canvasIndex * 72;

      item.data.groups.forEach((group) => {
        const nextId = crypto.randomUUID();
        groupMap.set(group.id, nextId);
        importedGroups.push({
          ...group,
          id: nextId,
          x: (group.x || 0) + baseOffset,
          y: (group.y || 0) + baseOffset
        });
      });

      item.data.notes.forEach((note) => {
        const nextId = crypto.randomUUID();
        idMap.set(note.id, nextId);
        const point = offsetPointIfNeeded((note.x || 0) + baseOffset, (note.y || 0) + baseOffset, occupied);
        importedNotes.push(
          normalizeNote({
            ...note,
            id: nextId,
            x: point.x,
            y: point.y,
            groupId: note.groupId ? groupMap.get(note.groupId) || null : null
          })
        );
      });

      item.data.links.forEach((link) => {
        const from = idMap.get(link.from);
        const to = idMap.get(link.to);
        if (from && to) importedLinks.push({ id: crypto.randomUUID(), from, to });
      });
    });

    setNotes((current) => [...current, ...importedNotes]);
    setLinks((current) => [...current, ...importedLinks]);
    setGroups((current) => [...current, ...importedGroups]);
  }

  function chooseImportMode(mode) {
    setImportMode(mode);
    setImportMenuOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  function handleImportFile(event) {
    const file = event.target.files?.[0];
    if (!file || !importMode) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(String(reader.result || ""));
        const importedCanvases = canvasesFromImportJson(json);
        if (!importedCanvases.length) throw new Error("没有找到可导入的画布。");
        if (importMode === "new") importAsNewCanvases(importedCanvases);
        if (importMode === "merge") mergeIntoCurrentCanvas(importedCanvases);
      } catch (error) {
        window.alert(`导入失败：${error.message || "JSON 格式不正确。"}`);
      } finally {
        setImportMode(null);
      }
    };
    reader.onerror = () => {
      window.alert("导入失败：无法读取这个文件。");
      setImportMode(null);
    };
    reader.readAsText(file);
  }

  function openTypePicker(point) {
    setTypePicker({ point });
  }

  function createNote(type) {
    const size = type === "spark" ? { width: SPARK_W, height: SPARK_H } : { width: NOTE_W, height: NOTE_H };
    const point = typePicker?.point || screenToWorld(window.innerWidth / 2, window.innerHeight / 2);
    const next = normalizeNote({
      id: crypto.randomUUID(),
      type,
      ...defaultFieldsFor(type),
      x: point.x - size.width / 2,
      y: point.y - size.height / 2,
      groupId: groupAt(point.x, point.y)?.id || null
    });
    setNotes((current) => [...current, next]);
    setTypePicker(null);
    setEditingNoteId(next.id);
  }

  function addGroup() {
    const center = screenToWorld(window.innerWidth / 2, window.innerHeight / 2);
    const group = {
      id: crypto.randomUUID(),
      title: "新分组",
      x: center.x - 220,
      y: center.y - 150,
      width: 440,
      height: 300
    };
    setGroups((current) => [...current, group]);
  }

  function groupAt(x, y) {
    return groups
      .slice()
      .reverse()
      .find(
        (group) =>
          x >= group.x &&
          x <= group.x + group.width &&
          y >= group.y &&
          y <= group.y + group.height
      );
  }

  function updateNote(id, patch) {
    setNotes((current) =>
      current.map((note) => (note.id === id ? normalizeNote({ ...note, ...patch }) : note))
    );
  }

  function deleteNote(id) {
    setNotes((current) => current.filter((note) => note.id !== id));
    setLinks((current) => current.filter((link) => link.from !== id && link.to !== id));
    setEditingNoteId(null);
    setContextMenu(null);
    if (connectingFrom === id) setConnectingFrom(null);
  }

  function updateGroupMembership(noteId, x, y) {
    const note = notes.find((item) => item.id === noteId);
    const size = note ? noteSize(note) : { width: NOTE_W, height: NOTE_H };
    const centerX = x + size.width / 2;
    const centerY = y + size.height / 2;
    updateNote(noteId, { groupId: groupAt(centerX, centerY)?.id || null });
  }

  function startNoteDrag(event, note) {
    if (event.button !== 0) return;
    event.stopPropagation();
    dragRef.current = {
      type: "note",
      id: note.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: note.x,
      originY: note.y,
      latestX: note.x,
      latestY: note.y,
      moved: false
    };
  }

  function startGroupDrag(event, group) {
    if (event.button !== 0) return;
    event.stopPropagation();
    const groupedNoteOrigins = notes
      .filter((note) => note.groupId === group.id)
      .map((note) => ({ id: note.id, x: note.x, y: note.y }));
    dragRef.current = {
      type: "group",
      id: group.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: group.x,
      originY: group.y,
      groupedNoteOrigins
    };
  }

  function startResize(event, group) {
    event.stopPropagation();
    dragRef.current = {
      type: "resize",
      id: group.id,
      startX: event.clientX,
      startY: event.clientY,
      originW: group.width,
      originH: group.height
    };
  }

  function startPan(event) {
    if (event.button !== 0) return;
    setSelectedLinkId(null);
    setContextMenu(null);
    dragRef.current = {
      type: "pan",
      startX: event.clientX,
      startY: event.clientY,
      originX: viewport.x,
      originY: viewport.y
    };
  }

  function onPointerMove(event) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;

    if (drag.type === "pan") {
      setViewport((current) => ({
        ...current,
        x: drag.originX + dx,
        y: drag.originY + dy
      }));
    }
    if (drag.type === "note") {
      const x = drag.originX + dx / viewport.scale;
      const y = drag.originY + dy / viewport.scale;
      drag.latestX = x;
      drag.latestY = y;
      updateNote(drag.id, { x, y });
    }
    if (drag.type === "group") {
      const worldDx = dx / viewport.scale;
      const worldDy = dy / viewport.scale;
      setGroups((current) =>
        current.map((group) =>
          group.id === drag.id
            ? { ...group, x: drag.originX + worldDx, y: drag.originY + worldDy }
            : group
        )
      );
      setNotes((current) =>
        current.map((note) => {
          const origin = drag.groupedNoteOrigins.find((item) => item.id === note.id);
          return origin ? { ...note, x: origin.x + worldDx, y: origin.y + worldDy } : note;
        })
      );
    }
    if (drag.type === "resize") {
      setGroups((current) =>
        current.map((group) =>
          group.id === drag.id
            ? {
                ...group,
                width: Math.max(220, drag.originW + dx / viewport.scale),
                height: Math.max(160, drag.originH + dy / viewport.scale)
              }
            : group
        )
      );
    }
  }

  function onPointerUp() {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.type === "note") {
      if (drag.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
      updateGroupMembership(drag.id, drag.latestX, drag.latestY);
    }
  }

  function onWheel(event) {
    event.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    const cursorX = event.clientX - rect.left;
    const cursorY = event.clientY - rect.top;
    setViewport((current) => {
      const nextScale = Math.min(
        2.2,
        Math.max(0.35, current.scale * (event.deltaY > 0 ? 0.92 : 1.08))
      );
      const worldX = (cursorX - current.x) / current.scale;
      const worldY = (cursorY - current.y) / current.scale;
      return {
        scale: nextScale,
        x: cursorX - worldX * nextScale,
        y: cursorY - worldY * nextScale
      };
    });
  }

  function onCanvasDoubleClick(event) {
    if (event.target !== canvasRef.current && event.target.dataset.canvasLayer !== "true") return;
    openTypePicker(screenToWorld(event.clientX, event.clientY));
  }

  function handleNoteClick(event, note) {
    event.stopPropagation();
    if (dragRef.current || suppressClickRef.current) return;
    if (connectingFrom) {
      if (connectingFrom !== note.id) {
        const exists = links.some(
          (link) =>
            (link.from === connectingFrom && link.to === note.id) ||
            (link.from === note.id && link.to === connectingFrom)
        );
        if (!exists) {
          setLinks((current) => [
            ...current,
            { id: crypto.randomUUID(), from: connectingFrom, to: note.id }
          ]);
        }
      }
      setConnectingFrom(null);
      return;
    }
    setEditingNoteId(note.id);
  }

  function exportJson() {
    const data = {
      exportedAt: new Date().toISOString(),
      canvas: activeCanvas,
      ...buildExportData(currentCanvasData())
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `idea-sticky-wall-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportAllCanvases() {
    persistCurrentCanvas();
    const data = {
      exportedAt: new Date().toISOString(),
      activeCanvasId,
      canvases: canvases.map((canvas) => ({
        ...canvas,
        data: buildExportData(loadCanvasData(canvas.id))
      }))
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `idea-sticky-wall-all-canvases-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function deleteGroup(id) {
    setGroups((current) => current.filter((group) => group.id !== id));
    setNotes((current) =>
      current.map((note) => (note.groupId === id ? { ...note, groupId: null } : note))
    );
  }

  return (
    <div
      ref={canvasRef}
      className="fixed inset-0 overflow-hidden bg-[#f5f4ef] text-stone-800"
      style={{
        backgroundImage: "radial-gradient(circle, #d7d2c8 1px, transparent 1px)",
        backgroundSize: `${22 * viewport.scale}px ${22 * viewport.scale}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`
      }}
      onPointerDown={startPan}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onWheel={onWheel}
      onDoubleClick={onCanvasDoubleClick}
      onClick={() => {
        setSelectedLinkId(null);
        setContextMenu(null);
      }}
    >
      <div
        className="absolute left-4 top-4 z-50 flex items-center gap-2 rounded-md border border-stone-200 bg-white/90 p-2 shadow-sm backdrop-blur"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-r border-stone-200 pr-3">
          <img className="h-7 w-7" src={logoIconUrl} alt="MindBoard" />
          <span className="text-sm font-bold text-stone-900">MindBoard</span>
        </div>
        <button
          className="max-w-48 truncate rounded-md border border-stone-200 bg-white px-3 py-2 text-sm font-medium hover:bg-stone-50"
          title={activeCanvas?.name}
          onClick={(event) => {
            event.stopPropagation();
            setCanvasPanelOpen((open) => !open);
          }}
        >
          画布：{activeCanvas?.name || "未命名画布"}
        </button>
        <button
          className="rounded-md bg-stone-800 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-stone-700"
          onClick={(event) => {
            event.stopPropagation();
            openTypePicker(screenToWorld(window.innerWidth / 2, window.innerHeight / 2));
          }}
        >
          新建
        </button>
        <button
          className="rounded-md border border-stone-200 bg-white px-3 py-2 text-sm font-medium hover:bg-stone-50"
          onClick={(event) => {
            event.stopPropagation();
            addGroup();
          }}
        >
          新建分组
        </button>
        <button
          className={`rounded-md border px-3 py-2 text-sm font-medium ${
            connectingFrom
              ? "border-amber-400 bg-amber-100 text-amber-900"
              : "border-stone-200 bg-white hover:bg-stone-50"
          }`}
          onClick={(event) => {
            event.stopPropagation();
            setConnectingFrom(connectingFrom ? null : "pick");
          }}
        >
          连线
        </button>
        <button
          className="rounded-md border border-stone-200 bg-white px-3 py-2 text-sm font-medium hover:bg-stone-50"
          onClick={(event) => {
            event.stopPropagation();
            exportJson();
          }}
        >
          导出
        </button>
        <div className="relative">
          <button
            className="rounded-md border border-stone-200 bg-white px-3 py-2 text-sm font-medium hover:bg-stone-50"
            onClick={(event) => {
              event.stopPropagation();
              setImportMenuOpen((open) => !open);
            }}
          >
            导入
          </button>
          {importMenuOpen && (
            <div
              className="absolute left-0 top-11 z-[90] w-36 rounded-md border border-stone-200 bg-white p-1 text-sm shadow-lg"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="block w-full rounded px-3 py-2 text-left hover:bg-stone-100"
                onClick={() => chooseImportMode("new")}
              >
                导入为新画布
              </button>
              <button
                className="block w-full rounded px-3 py-2 text-left hover:bg-stone-100"
                onClick={() => chooseImportMode("merge")}
              >
                合并到当前
              </button>
            </div>
          )}
        </div>
        <input
          ref={fileInputRef}
          className="hidden"
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
        />
        <div className="relative">
          <input
            ref={searchInputRef}
            className="w-56 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
            value={searchQuery}
            placeholder="搜索卡片 Ctrl+F"
            onChange={(event) => setSearchQuery(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          />
          {searchQuery && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              onClick={(event) => {
                event.stopPropagation();
                setSearchQuery("");
              }}
            >
              ×
            </button>
          )}
        </div>
        <span className="min-w-14 rounded-md bg-stone-100 px-2 py-2 text-center text-sm text-stone-600">
          {Math.round(viewport.scale * 100)}%
        </span>
      </div>

      {normalizedSearch && matchingNotes.length > 1 && (
        <div className="absolute left-4 top-20 z-[60] w-80 rounded-lg border border-stone-200 bg-white/95 p-2 shadow-xl backdrop-blur">
          <div className="px-2 pb-2 text-xs text-stone-500">找到 {matchingNotes.length} 张卡片</div>
          <div className="max-h-64 space-y-1 overflow-auto">
            {matchingNotes.map((note) => (
              <button
                key={note.id}
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-stone-100"
                onClick={(event) => {
                  event.stopPropagation();
                  centerNote(note);
                }}
              >
                <span>{CARD_TYPES[note.type]?.icon || "🔧"}</span>
                <span className="truncate">{noteDisplayTitle(note)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {canvasPanelOpen && (
        <CanvasManager
          canvases={canvases}
          activeCanvasId={activeCanvasId}
          editingCanvasId={editingCanvasId}
          onEditCanvas={setEditingCanvasId}
          onRenameCanvas={renameCanvas}
          onSwitchCanvas={switchCanvas}
          onCreateCanvas={createCanvas}
          onDeleteCanvas={deleteCanvas}
          onExportAll={exportAllCanvases}
          onClose={() => setCanvasPanelOpen(false)}
        />
      )}

      {connectingFrom && (
        <div className="absolute left-4 top-20 z-50 rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-900 shadow-sm">
          {connectingFrom === "pick" ? "选择第一张卡片" : "再选择要连接的卡片"}
        </div>
      )}

      <div
        data-canvas-layer="true"
        className="absolute left-0 top-0 h-full w-full origin-top-left"
        style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})` }}
      >
        <svg className="absolute left-0 top-0 h-[8000px] w-[8000px] overflow-visible">
          {links.map((link) => {
            const from = noteById[link.from];
            const to = noteById[link.to];
            if (!from || !to) return null;
            const fromSize = noteSize(from);
            const toSize = noteSize(to);
            const x1 = from.x + fromSize.width / 2;
            const y1 = from.y + fromSize.height / 2;
            const x2 = to.x + toSize.width / 2;
            const y2 = to.y + toSize.height / 2;
            const selected = selectedLinkId === link.id;
            return (
              <g key={link.id}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={selected ? "#78716c" : "#aaa39a"}
                  strokeWidth={selected ? 3 : 1.5}
                  strokeLinecap="round"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedLinkId(link.id);
                  }}
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="transparent"
                  strokeWidth={14}
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedLinkId(link.id);
                  }}
                />
                {selected && (
                  <foreignObject x={(x1 + x2) / 2 - 16} y={(y1 + y2) / 2 - 16} width="32" height="32">
                    <button
                      className="h-8 w-8 rounded-full border border-stone-300 bg-white text-sm shadow hover:bg-red-50 hover:text-red-700"
                      onClick={(event) => {
                        event.stopPropagation();
                        setLinks((current) => current.filter((item) => item.id !== link.id));
                        setSelectedLinkId(null);
                      }}
                    >
                      ×
                    </button>
                  </foreignObject>
                )}
              </g>
            );
          })}
        </svg>

        {groups.map((group) => (
          <div
            key={group.id}
            className="absolute cursor-move rounded-md border-2 border-dashed border-stone-400/70 bg-white/20"
            style={{ left: group.x, top: group.y, width: group.width, height: group.height }}
            onPointerDown={(event) => startGroupDrag(event, group)}
          >
            <div
              className="absolute -top-9 left-3 flex items-center gap-2 rounded-md border border-stone-200 bg-white/90 px-2 py-1 text-sm font-semibold shadow-sm"
              onPointerDown={(event) => startGroupDrag(event, group)}
              onDoubleClick={(event) => {
                event.stopPropagation();
                setEditingGroupId(group.id);
              }}
            >
              {editingGroupId === group.id ? (
                <input
                  autoFocus
                  className="w-32 rounded border border-stone-300 px-2 py-1 outline-none focus:border-stone-500"
                  value={group.title}
                  onPointerDown={(event) => event.stopPropagation()}
                  onChange={(event) =>
                    setGroups((current) =>
                      current.map((item) =>
                        item.id === group.id ? { ...item, title: event.target.value } : item
                      )
                    )
                  }
                  onBlur={() => setEditingGroupId(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") setEditingGroupId(null);
                  }}
                />
              ) : (
                <span>{group.title}</span>
              )}
              <button
                className="rounded px-1 text-stone-400 hover:bg-red-50 hover:text-red-700"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  deleteGroup(group.id);
                }}
              >
                ×
              </button>
            </div>
            <div
              className="absolute bottom-0 right-0 h-5 w-5 cursor-se-resize rounded-tl-md bg-stone-300/80"
              onPointerDown={(event) => startResize(event, group)}
            />
          </div>
        ))}

        {notes.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            active={connectingFrom && connectingFrom !== "pick" && connectingFrom === note.id}
            searchActive={Boolean(normalizedSearch)}
            searchMatch={!normalizedSearch || matchingNoteIds.has(note.id)}
            color={colorFor(note)}
            size={noteSize(note)}
            onPointerDown={(event) => startNoteDrag(event, note)}
            onClick={(event) => {
              if (suppressClickRef.current) {
                event.stopPropagation();
                return;
              }
              if (connectingFrom === "pick") {
                event.stopPropagation();
                setConnectingFrom(note.id);
                return;
              }
              handleNoteClick(event, note);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setContextMenu({ x: event.clientX, y: event.clientY, noteId: note.id });
            }}
          />
        ))}
      </div>

      {contextMenu && (
        <div
          className="absolute z-[70] w-40 rounded-md border border-stone-200 bg-white p-1 text-sm shadow-lg"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            className="block w-full rounded px-3 py-2 text-left hover:bg-stone-100"
            onClick={() => {
              setConnectingFrom(contextMenu.noteId);
              setContextMenu(null);
            }}
          >
            从这里连线
          </button>
          <button
            className="block w-full rounded px-3 py-2 text-left text-red-700 hover:bg-red-50"
            onClick={() => deleteNote(contextMenu.noteId)}
          >
            删除卡片
          </button>
        </div>
      )}

      {typePicker && (
        <TypePicker
          onPick={createNote}
          onClose={() => setTypePicker(null)}
        />
      )}

      {editingNote && (
        <NoteModal
          note={editingNote}
          onClose={() => setEditingNoteId(null)}
          onChange={(patch) => updateNote(editingNote.id, patch)}
          onDelete={() => deleteNote(editingNote.id)}
        />
      )}
    </div>
  );
}

function NoteCard({
  note,
  active,
  searchActive,
  searchMatch,
  color,
  size,
  onPointerDown,
  onClick,
  onContextMenu
}) {
  const meta = CARD_TYPES[note.type] || CARD_TYPES.project;
  return (
    <div
      className={`absolute cursor-grab select-none overflow-hidden rounded-[7px] shadow-[0_10px_22px_rgba(70,55,35,0.16)] transition-transform hover:-translate-y-0.5 ${
        active ? "ring-4 ring-amber-400" : ""
      } ${searchActive && searchMatch ? "ring-4 ring-sky-300 shadow-[0_0_28px_rgba(56,189,248,0.45)]" : ""} ${
        searchActive && !searchMatch ? "grayscale opacity-30" : ""
      }`}
      style={{
        left: note.x,
        top: note.y,
        width: size.width,
        minHeight: size.height,
        backgroundColor: color.bg,
        color: color.text
      }}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onContextMenu={onContextMenu}
    >
      <div className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: meta.bar }} />
      <div className="absolute right-3 top-3 text-lg" title={meta.label}>
        {meta.icon}
      </div>
      <div className={note.type === "spark" ? "flex min-h-[120px] items-center p-5 pl-6 pr-10" : "p-4 pl-6 pr-10"}>
        <CardFace note={note} />
      </div>
    </div>
  );
}

function CardFace({ note }) {
  if (note.type === "concept") {
    const nature = CONCEPT_KINDS.find((item) => item.value === note.nature) || CONCEPT_KINDS[0];
    return (
      <div className="w-full">
        <div className="line-clamp-2 text-lg font-bold leading-tight">{note.conceptName || "未命名概念"}</div>
        <div className="mt-3 line-clamp-3 text-sm leading-relaxed text-stone-600">
          {note.definition || "一句话定义留空中"}
        </div>
        <div className="mt-4 inline-flex max-w-full items-center gap-1.5 rounded bg-white/55 px-2 py-1 text-xs text-stone-600">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: nature.color }} />
          <span className="truncate">{note.nature}</span>
        </div>
      </div>
    );
  }
  if (note.type === "content") {
    return (
      <div className="w-full">
        <div className="line-clamp-2 text-lg font-bold leading-tight">{note.topicTitle || "未命名选题"}</div>
        <div className="mt-4 text-sm text-stone-600">{platformEmoji(note.platforms?.[0])}</div>
        <div className="mt-5 text-xs text-stone-500">{note.status}</div>
      </div>
    );
  }
  if (note.type === "spark") {
    return (
      <div className="line-clamp-4 w-full text-center text-lg font-semibold leading-snug">
        {note.spark || "新的灵感火花"}
      </div>
    );
  }
  if (note.type === "character") {
    return (
      <div className="w-full">
        <div className="line-clamp-2 text-lg font-bold leading-tight">{note.personName || "未命名人物"}</div>
        <div className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600">
          {note.identity || "一句话身份留空中"}
        </div>
        <div className="mt-4 inline-flex rounded bg-white/55 px-2 py-1 text-xs text-stone-600">
          {characterTag(note.characterType)}
        </div>
      </div>
    );
  }
  return (
    <div className="w-full">
      <div className="line-clamp-2 text-lg font-bold leading-tight">{note.title || "未命名项目"}</div>
      <div className="mt-3 line-clamp-3 text-sm leading-relaxed text-stone-600">
        {note.summary || "一句话摘要留空中"}
      </div>
      <div className="mt-4 text-xs text-stone-500">{note.status}</div>
    </div>
  );
}

function TypePicker({ onPick, onClose }) {
  return (
    <div
      className="absolute inset-0 z-[75] flex items-center justify-center bg-stone-900/20 p-4 backdrop-blur-sm"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-lg border border-stone-200 bg-white p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900">选择卡片类型</h2>
          <button className="h-9 w-9 rounded-md border border-stone-200 text-xl text-stone-500 hover:bg-stone-50" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {TYPE_ORDER.map((type) => {
            const meta = CARD_TYPES[type];
            return (
              <button
                key={type}
                className="min-h-36 rounded-md border border-stone-200 bg-stone-50 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
                onClick={() => onPick(type)}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-2xl">{meta.icon}</span>
                  <span className="h-8 w-1 rounded-full" style={{ backgroundColor: meta.bar }} />
                </div>
                <div className="font-semibold text-stone-900">{meta.label}</div>
                <div className="mt-2 text-xs leading-relaxed text-stone-500">{meta.description}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CanvasManager({
  canvases,
  activeCanvasId,
  editingCanvasId,
  onEditCanvas,
  onRenameCanvas,
  onSwitchCanvas,
  onCreateCanvas,
  onDeleteCanvas,
  onExportAll,
  onClose
}) {
  const [draftName, setDraftName] = useState("");

  useEffect(() => {
    const editingCanvas = canvases.find((canvas) => canvas.id === editingCanvasId);
    if (editingCanvas) setDraftName(editingCanvas.name);
  }, [editingCanvasId, canvases]);

  function finishRename(canvas) {
    onRenameCanvas(canvas.id, draftName.trim() || canvas.name);
    onEditCanvas(null);
  }

  return (
    <div
      className="absolute left-4 top-20 z-[65] w-[360px] rounded-lg border border-stone-200 bg-white/95 p-3 shadow-xl backdrop-blur"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-bold text-stone-900">画布管理</div>
          <div className="mt-0.5 text-xs text-stone-500">每次操作后自动保存到本机</div>
        </div>
        <button
          className="h-8 w-8 rounded-md border border-stone-200 text-lg text-stone-500 hover:bg-stone-50"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="max-h-80 space-y-2 overflow-auto pr-1">
        {canvases.map((canvas) => {
          const active = canvas.id === activeCanvasId;
          return (
            <div
              key={canvas.id}
              className={`rounded-md border p-2 ${
                active ? "border-stone-800 bg-stone-50" : "border-stone-200 bg-white"
              }`}
            >
              <div className="flex items-start gap-2">
                <div
                  className="min-w-0 flex-1 text-left"
                  role="button"
                  tabIndex={0}
                  onClick={() => onSwitchCanvas(canvas.id)}
                  onDoubleClick={() => onEditCanvas(canvas.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") onSwitchCanvas(canvas.id);
                  }}
                >
                  {editingCanvasId === canvas.id ? (
                    <input
                      autoFocus
                      className="w-full rounded border border-stone-300 bg-white px-2 py-1 text-sm font-semibold outline-none focus:border-stone-600"
                      value={draftName}
                      onChange={(event) => setDraftName(event.target.value)}
                      onBlur={() => finishRename(canvas)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") finishRename(canvas);
                        if (event.key === "Escape") {
                          setDraftName(canvas.name);
                          onEditCanvas(null);
                        }
                      }}
                      onClick={(event) => event.stopPropagation()}
                    />
                  ) : (
                    <div className="truncate text-sm font-semibold text-stone-900">{canvas.name}</div>
                  )}
                  <div className="mt-1 text-xs text-stone-500">
                    最后修改：{formatDateTime(canvas.updatedAt)}
                  </div>
                </div>
                <button
                  className="rounded-md border border-stone-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-stone-300 disabled:hover:bg-white"
                  disabled={canvases.length <= 1}
                  title={canvases.length <= 1 ? "至少保留一张画布" : "删除画布"}
                  onClick={() => onDeleteCanvas(canvas.id)}
                >
                  删除
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-stone-100 pt-3">
        <button
          className="rounded-md bg-stone-800 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700"
          onClick={onCreateCanvas}
        >
          新建画布
        </button>
        <button
          className="rounded-md border border-stone-200 bg-white px-3 py-2 text-sm font-medium hover:bg-stone-50"
          onClick={onExportAll}
        >
          导出全部
        </button>
      </div>
    </div>
  );
}

function NoteModal({ note, onClose, onChange, onDelete }) {
  const meta = CARD_TYPES[note.type] || CARD_TYPES.project;
  const pointerStartedOutsideRef = useRef(false);

  return (
    <div
      className="absolute inset-0 z-[80] flex items-center justify-center bg-stone-900/25 p-4 backdrop-blur-sm"
      onPointerDown={(event) => {
        event.stopPropagation();
        pointerStartedOutsideRef.current = event.target === event.currentTarget;
      }}
      onPointerUp={(event) => {
        event.stopPropagation();
        const endedOutside = event.target === event.currentTarget;
        if (pointerStartedOutsideRef.current && endedOutside) onClose();
        pointerStartedOutsideRef.current = false;
      }}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-auto rounded-lg border border-stone-200 bg-white p-5 shadow-2xl"
        onPointerDown={(event) => {
          event.stopPropagation();
          pointerStartedOutsideRef.current = false;
        }}
        onPointerUp={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md text-xl text-white" style={{ backgroundColor: meta.bar }}>
              {meta.icon}
            </span>
            <h2 className="text-xl font-bold text-stone-900">编辑{meta.label}</h2>
          </div>
          <button
            className="h-9 w-9 rounded-md border border-stone-200 text-xl text-stone-500 hover:bg-stone-50"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {note.type === "concept" && <ConceptFields note={note} onChange={onChange} />}
          {note.type === "content" && <ContentFields note={note} onChange={onChange} />}
          {note.type === "spark" && <SparkFields note={note} onChange={onChange} />}
          {note.type === "character" && <CharacterFields note={note} onChange={onChange} />}
          {(!note.type || note.type === "project") && <ProjectFields note={note} onChange={onChange} />}
        </div>

        <div className="mt-6 flex justify-between border-t border-stone-100 pt-4">
          <button
            className="rounded-md border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            onClick={onDelete}
          >
            删除
          </button>
          <button
            className="rounded-md bg-stone-800 px-5 py-2 text-sm font-medium text-white hover:bg-stone-700"
            onClick={onClose}
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}

function ProjectFields({ note, onChange }) {
  return (
    <>
      <Field label="标题">
        <TextInput value={note.title} onChange={(title) => onChange({ title })} autoFocus />
      </Field>
      <Field label="摘要">
        <TextInput value={note.summary} onChange={(summary) => onChange({ summary })} placeholder="一句话就够" />
      </Field>
      <Field label="描述" wide>
        <TextArea value={note.description} onChange={(description) => onChange({ description })} />
      </Field>
      <Field label="内核" wide>
        <TextArea value={note.core} onChange={(core) => onChange({ core })} placeholder="这个项目到底解决什么问题？" />
      </Field>
      <Field label="形态">
        <Select value={note.shape} options={SHAPES} onChange={(shape) => onChange({ shape })} />
      </Field>
      <Field label="状态">
        <Select value={note.status} options={PROJECT_STATUSES} onChange={(status) => onChange({ status })} />
      </Field>
      <Field label="心动指数">
        <StarPicker value={note.excitement} onChange={(excitement) => onChange({ excitement })} />
      </Field>
      <Field label="颜色">
        <ColorPicker value={note.color} onChange={(color) => onChange({ color })} />
      </Field>
    </>
  );
}

function ConceptFields({ note, onChange }) {
  return (
    <>
      <Field label="概念名">
        <TextInput value={note.conceptName} onChange={(conceptName) => onChange({ conceptName })} autoFocus />
      </Field>
      <Field label="一句话定义">
        <TextInput
          value={note.definition}
          maxLength={60}
          onChange={(definition) => onChange({ definition })}
          placeholder="不超过60字"
        />
      </Field>
      <Field label="领域">
        <TextInput value={note.domain} onChange={(domain) => onChange({ domain })} placeholder="自由填写学科领域" />
      </Field>
      <Field label="性质">
        <select
          className="w-full rounded-md border border-stone-200 px-3 py-2 outline-none focus:border-stone-500"
          value={note.nature}
          onChange={(event) => onChange({ nature: event.target.value })}
        >
          {CONCEPT_KINDS.map((item) => (
            <option key={item.value}>{item.value}</option>
          ))}
        </select>
      </Field>
      <Field label="成熟度">
        <Select value={note.maturity} options={MATURITIES} onChange={(maturity) => onChange({ maturity })} />
      </Field>
      <Field label="关联概念">
        <TextInput value={note.relatedConcepts} onChange={(relatedConcepts) => onChange({ relatedConcepts })} placeholder="逗号分隔" />
      </Field>
      <Field label="备注" wide>
        <TextArea value={note.notes} onChange={(notes) => onChange({ notes })} />
      </Field>
    </>
  );
}

function ContentFields({ note, onChange }) {
  const platforms = Array.isArray(note.platforms) ? note.platforms : [];
  return (
    <>
      <Field label="选题标题">
        <TextInput value={note.topicTitle} onChange={(topicTitle) => onChange({ topicTitle })} autoFocus />
      </Field>
      <Field label="目标平台">
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((platform) => {
            const checked = platforms.includes(platform);
            return (
              <button
                key={platform}
                className={`rounded-md border px-3 py-2 text-sm ${
                  checked
                    ? "border-teal-400 bg-teal-50 text-teal-900"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
                onClick={() =>
                  onChange({
                    platforms: checked
                      ? platforms.filter((item) => item !== platform)
                      : [...platforms, platform]
                  })
                }
              >
                {platformEmoji(platform)} {platform}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="内容摘要" wide>
        <TextArea value={note.contentSummary} onChange={(contentSummary) => onChange({ contentSummary })} />
      </Field>
      <Field label="素材来源">
        <TextInput value={note.source} onChange={(source) => onChange({ source })} />
      </Field>
      <Field label="状态">
        <Select value={note.status} options={CONTENT_STATUSES} onChange={(status) => onChange({ status })} />
      </Field>
      <Field label="备注" wide>
        <TextArea value={note.notes} onChange={(notes) => onChange({ notes })} />
      </Field>
    </>
  );
}

function SparkFields({ note, onChange }) {
  return (
    <>
      <Field label="火花内容" wide>
        <TextArea value={note.spark} onChange={(spark) => onChange({ spark })} autoFocus placeholder="就一段话" />
      </Field>
      <Field label="备注" wide>
        <TextArea value={note.notes} onChange={(notes) => onChange({ notes })} placeholder="可选，想展开就写" />
      </Field>
    </>
  );
}

function CharacterFields({ note, onChange }) {
  return (
    <>
      <Field label="人物名">
        <TextInput value={note.personName} onChange={(personName) => onChange({ personName })} autoFocus />
      </Field>
      <Field label="一句话身份">
        <TextInput value={note.identity} onChange={(identity) => onChange({ identity })} />
      </Field>
      <Field label="类型">
        <Select value={note.characterType} options={CHARACTER_TYPES} onChange={(characterType) => onChange({ characterType })} />
      </Field>
      <Field label="与我的关系">
        <TextInput value={note.relationship} onChange={(relationship) => onChange({ relationship })} />
      </Field>
      <Field label="性格特征" wide>
        <TextArea value={note.traits} onChange={(traits) => onChange({ traits })} />
      </Field>
      <Field label="做事风格" wide>
        <TextArea value={note.workStyle} onChange={(workStyle) => onChange({ workStyle })} />
      </Field>
      <Field label="优势" wide>
        <TextArea value={note.strengths} onChange={(strengths) => onChange({ strengths })} />
      </Field>
      <Field label="雷区/注意点" wide>
        <TextArea value={note.cautions} onChange={(cautions) => onChange({ cautions })} />
      </Field>
      <Field label="颜色" wide>
        <ColorPicker value={note.color} onChange={(color) => onChange({ color })} />
      </Field>
    </>
  );
}

function Field({ label, children, wide }) {
  return (
    <label className={wide ? "sm:col-span-2" : ""}>
      <div className="mb-1 text-sm font-medium text-stone-600">{label}</div>
      {children}
    </label>
  );
}

function TextInput({ value, onChange, placeholder, autoFocus, maxLength }) {
  return (
    <input
      className="w-full rounded-md border border-stone-200 px-3 py-2 outline-none focus:border-stone-500"
      value={value || ""}
      maxLength={maxLength}
      autoFocus={autoFocus}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function TextArea({ value, onChange, placeholder, autoFocus }) {
  return (
    <textarea
      className="min-h-24 w-full resize-y rounded-md border border-stone-200 px-3 py-2 outline-none focus:border-stone-500"
      value={value || ""}
      autoFocus={autoFocus}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function Select({ value, options, onChange }) {
  return (
    <select
      className="w-full rounded-md border border-stone-200 px-3 py-2 outline-none focus:border-stone-500"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );
}

function StarPicker({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          className={`h-10 w-10 rounded-md text-xl ${
            star <= value ? "bg-amber-100 text-amber-600" : "bg-stone-100 text-stone-300"
          }`}
          onClick={() => onChange(star)}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function ColorPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLORS.map((color) => (
        <button
          key={color.bg}
          className={`h-9 w-9 rounded-md border-2 ${
            value === color.bg ? "border-stone-800" : "border-white"
          } shadow-sm`}
          style={{ backgroundColor: color.bg }}
          title={color.name}
          onClick={() => onChange(color.bg)}
        />
      ))}
    </div>
  );
}

function platformEmoji(platform) {
  const map = {
    小红书: "📕",
    B站: "📺",
    公众号: "📰",
    YouTube: "▶️",
    其他: "✨"
  };
  return map[platform] || "✨";
}

function characterTag(type) {
  if (type === "现实人物") return "现实";
  if (type === "自己") return "自己";
  return "虚构";
}

function formatDateTime(value) {
  if (!value) return "未知";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "未知";
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

createRoot(document.getElementById("root")).render(<App />);

// =========================
// ESTADO GLOBAL DO SISTEMA
// =========================

const state = {
  theme: "dark",

  // Controla qual janela fica na frente
  zIndex: 10,

  // Guarda janelas abertas
  openWindows: new Map(),

  // Janela atualmente ativa
  activeWindowId: null,
};

// =========================
// ELEMENTOS DO HTML
// =========================

const elements = {
  desktop: document.getElementById("desktop"),
  windowLayer: document.getElementById("window-layer"),
  taskbarApps: document.getElementById("taskbar-apps"),
  clock: document.getElementById("clock"),
  startButton: document.getElementById("start-button"),
  startMenu: document.getElementById("start-menu"),
  themeToggle: document.getElementById("theme-toggle"),
};

// =========================
// INICIALIZAÇÃO
// =========================

document.addEventListener("DOMContentLoaded", init);

function init() {
  setupIconEvents();
  setupStartMenu();
  setupThemeToggle();

  updateClock();
  setInterval(updateClock, 1000);

  loadTheme();
  loadWallpaper();
}

// =========================
// EVENTOS DOS ÍCONES
// =========================

function setupIconEvents() {
  const desktopIcons = document.querySelectorAll(".desktop-icon");
  const menuItems = document.querySelectorAll(".menu-item[data-app]");

  desktopIcons.forEach((icon) => {
    icon.addEventListener("click", () => {
      const appName = icon.dataset.app;
      openApp(appName);
    });
  });

  menuItems.forEach((item) => {
    item.addEventListener("click", () => {
      const appName = item.dataset.app;

      openApp(appName);

      elements.startMenu.classList.add("hidden");
    });
  });
}

// =========================
// ABRIR APLICATIVOS
// =========================

function openApp(appName) {
  // Verifica se já está aberto
  if (state.openWindows.has(appName)) {
    const existingWindow = state.openWindows.get(appName);

    existingWindow.classList.remove("hidden");

    focusWindow(appName);

    return;
  }

  createWindow(appName);
}

// =========================
// CRIAR JANELA
// =========================

function createWindow(appName) {
  // Cria a janela principal
  const windowElement = document.createElement("div");

  windowElement.classList.add("window");

  // Posição inicial
  windowElement.style.left = "200px";
  windowElement.style.top = "120px";

  // Tamanho inicial
  windowElement.style.width = "500px";
  windowElement.style.height = "465px";

  // Z-index
  state.zIndex++;
  windowElement.style.zIndex = state.zIndex;

  // =========================
  // HEADER
  // =========================

  const header = document.createElement("div");
  header.classList.add("window-header");

  const title = document.createElement("span");
  title.classList.add("window-title");
  title.textContent = getAppTitle(appName);

  const controls = document.createElement("div");
  controls.classList.add("window-controls");

  // Botão minimizar
  const minimizeBtn = document.createElement("button");
  minimizeBtn.textContent = "_";

  // Botão maximizar
  const maximizeBtn = document.createElement("button");
  maximizeBtn.textContent = "□";

  // Botão fechar
  const closeBtn = document.createElement("button");
  closeBtn.textContent = "X";
  closeBtn.classList.add("close");

  controls.appendChild(minimizeBtn);
  controls.appendChild(maximizeBtn);
  controls.appendChild(closeBtn);

  header.appendChild(title);
  header.appendChild(controls);

  // =========================
  // CONTEÚDO
  // =========================

  const content = document.createElement("div");
  content.classList.add("window-content");

  content.innerHTML = getAppMarkup(appName);

  // =========================
  // MONTAGEM FINAL
  // =========================

  windowElement.appendChild(header);
  windowElement.appendChild(content);

  elements.windowLayer.appendChild(windowElement);

  // Salva no estado
  state.openWindows.set(appName, windowElement);

  // Cria botão na barra
  renderTaskbarApp(appName);

  // Coloca em foco
  focusWindow(appName);

  // Ativa arrastar
  enableDragging(windowElement, header);

  // =========================
  // EVENTOS
  // =========================

  closeBtn.addEventListener("click", () => {
    closeWindow(appName);
  });

  minimizeBtn.addEventListener("click", () => {
    minimizeWindow(appName);
  });

  maximizeBtn.addEventListener("click", () => {
    maximizeWindow(appName);
  });

  windowElement.addEventListener("mousedown", () => {
    focusWindow(appName);
  });

  // Inicializa funcionalidades específicas
  initializeAppFeatures(appName, content);
}

// =========================
// FOCAR JANELA
// =========================

function focusWindow(windowId) {
  const windowElement = state.openWindows.get(windowId);

  if (!windowElement) return;

  state.zIndex++;

  windowElement.style.zIndex = state.zIndex;

  state.activeWindowId = windowId;

  updateTaskbarActive(windowId);
}

// =========================
// FECHAR JANELA
// =========================

function closeWindow(windowId) {
  const windowElement = state.openWindows.get(windowId);

  if (!windowElement) return;

  windowElement.remove();

  state.openWindows.delete(windowId);

  removeTaskbarApp(windowId);
}

// =========================
// MINIMIZAR
// =========================

function minimizeWindow(windowId) {
  const windowElement = state.openWindows.get(windowId);

  if (!windowElement) return;

  windowElement.classList.add("hidden");
}

// =========================
// MAXIMIZAR
// =========================

function maximizeWindow(windowId) {
  const windowElement = state.openWindows.get(windowId);

  if (!windowElement) return;

  // Se já estiver maximizada
  if (windowElement.classList.contains("maximized")) {
    windowElement.classList.remove("maximized");

    // Restaura tamanho
    windowElement.style.left = windowElement.dataset.prevLeft;
    windowElement.style.top = windowElement.dataset.prevTop;

    windowElement.style.width = windowElement.dataset.prevWidth;
    windowElement.style.height = windowElement.dataset.prevHeight;

    return;
  }

  // Salva posição anterior
  windowElement.dataset.prevLeft = windowElement.style.left;
  windowElement.dataset.prevTop = windowElement.style.top;

  windowElement.dataset.prevWidth = windowElement.style.width;
  windowElement.dataset.prevHeight = windowElement.style.height;

  windowElement.classList.add("maximized");

  // Maximiza
  windowElement.style.left = "0";
  windowElement.style.top = "0";

  windowElement.style.width = "100vw";
  windowElement.style.height = "calc(100vh - 56px)";
}

// =========================
// ARRASTAR JANELA
// =========================

function enableDragging(windowElement, headerElement) {
  let isDragging = false;

  let offsetX = 0;
  let offsetY = 0;

  headerElement.addEventListener("mousedown", (event) => {
    if (windowElement.classList.contains("maximized")) return;

    isDragging = true;

    offsetX = event.clientX - windowElement.offsetLeft;
    offsetY = event.clientY - windowElement.offsetTop;
  });

  document.addEventListener("mousemove", (event) => {
    if (!isDragging) return;

    let x = event.clientX - offsetX;
    let y = event.clientY - offsetY;

    // Limites da tela
    const maxX = window.innerWidth - 100;
    const maxY = window.innerHeight - 100;

    x = Math.max(-400, Math.min(x, maxX));
    y = Math.max(0, Math.min(y, maxY));

    windowElement.style.left = `${x}px`;
    windowElement.style.top = `${y}px`;
  });

  document.addEventListener("mouseup", () => {
    isDragging = false;
  });
}

// =========================
// BARRA DE TAREFAS
// =========================

function renderTaskbarApp(windowId, title = getAppTitle(windowId)) {
  const button = document.createElement("button");

  button.classList.add("taskbar-app");
  button.textContent = title;
  button.dataset.window = windowId;

  button.addEventListener("click", () => {
    const windowElement = state.openWindows.get(windowId);
    if (!windowElement) return;

    windowElement.classList.remove("hidden");
    focusWindow(windowId);
  });

  elements.taskbarApps.appendChild(button);
}

// =========================
// REMOVER BOTÃO
// =========================

function removeTaskbarApp(windowId) {
  const button = document.querySelector(
    `[data-window="${windowId}"]`
  );

  if (button) {
    button.remove();
  }
}

// =========================
// BOTÃO ATIVO
// =========================

function updateTaskbarActive(activeId) {
  const buttons = document.querySelectorAll(".taskbar-app");

  buttons.forEach((button) => {
    if (button.dataset.window === activeId) {
      button.classList.add("active");
    } else {
      button.classList.remove("active");
    }
  });
}

// =========================
// MENU INICIAR
// =========================

function setupStartMenu() {
  elements.startButton.addEventListener("click", () => {
    elements.startMenu.classList.toggle("hidden");
  });

  document.addEventListener("click", (event) => {
    const clickedMenu =
      elements.startMenu.contains(event.target);

    const clickedButton =
      elements.startButton.contains(event.target);

    if (!clickedMenu && !clickedButton) {
      elements.startMenu.classList.add("hidden");
    }
  });
}

// =========================
// RELÓGIO
// =========================

function updateClock() {
  const now = new Date();

  const time = now.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  elements.clock.textContent = time;
}

// =========================
// TEMAS
// =========================

function setupThemeToggle() {
  elements.themeToggle.addEventListener("click", toggleTheme);
}

function toggleTheme() {
  if (state.theme === "dark") {
    state.theme = "light";

    elements.desktop.classList.remove("theme-dark");
    elements.desktop.classList.add("theme-light");
  } else {
    state.theme = "dark";

    elements.desktop.classList.remove("theme-light");
    elements.desktop.classList.add("theme-dark");
  }

  localStorage.setItem("theme", state.theme);
}

function loadTheme() {
  const savedTheme = localStorage.getItem("theme");

  if (!savedTheme) return;

  state.theme = savedTheme;

  elements.desktop.classList.remove(
    "theme-dark",
    "theme-light"
  );

  elements.desktop.classList.add(`theme-${savedTheme}`);
}

// =========================
// TÍTULOS DOS APPS
// =========================

function getAppTitle(appName) {
  const titles = {
    notepad: "Bloco de Notas",
    terminal: "Terminal",
    files: "Arquivos",
    calculator: "Calculadora",
  };

  return titles[appName] || "Aplicativo";
}

// =========================
// HTML DOS APPS
// =========================

function getAppMarkup(appName) {
  switch (appName) {
    case "notepad":
      return `
        <textarea 
          class="notepad-area"
          placeholder="Digite suas anotações..."
        ></textarea>
      `;

    case "terminal":
      return `
        <div class="terminal-output" id="terminal-output">
          Bem-vindo ao terminal.
          Digite "help".
        </div>

        <input
          id="terminal-input"
          type="text"
          placeholder="Digite um comando..."
          style="
            width:100%;
            margin-top:10px;
            padding:10px;
          "
        >
      `;

    case "files":
      return `
    <div class="files-app">
      <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:15px;">
        <button class="file-action-btn" data-file-action="open-note">
          Abrir Notas.txt
        </button>

        <button class="file-action-btn" data-file-action="open-wallpaper">
          Abrir wallpaper.png
        </button>

        <button class="file-action-btn" data-file-action="reset-wallpaper">
          Restaurar wallpaper padrão
        </button>

        <label class="file-upload-label" style="display:flex; flex-direction:column; gap:8px;">
          Escolher imagem para wallpaper
          <input type="file" id="wallpaper-input" accept="image/*">
        </label>
      </div>

      <div class="file-list">
        <div class="file-item" data-file="note">📄 Notas.txt</div>
        <div class="file-item" data-file="wallpaper">🖼 wallpaper.png</div>
      </div>
    </div>
  `;

    case "calculator":
      return `
    <div class="calculator">
      <input
        class="calc-key-catcher"
        type="text"
        tabindex="0"
        autocomplete="off"
        aria-hidden="true"
      >

      <div class="calc-display" id="calc-display">0</div>

      <div class="calc-buttons">
        <button class="calc-btn">C</button>
        <button class="calc-btn">(</button>
        <button class="calc-btn">)</button>
        <button class="calc-btn">/</button>

        <button class="calc-btn">7</button>
        <button class="calc-btn">8</button>
        <button class="calc-btn">9</button>
        <button class="calc-btn">*</button>

        <button class="calc-btn">4</button>
        <button class="calc-btn">5</button>
        <button class="calc-btn">6</button>
        <button class="calc-btn">-</button>

        <button class="calc-btn">1</button>
        <button class="calc-btn">2</button>
        <button class="calc-btn">3</button>
        <button class="calc-btn">+</button>

        <button class="calc-btn">0</button>
        <button class="calc-btn">.</button>
        <button class="calc-btn">⌫</button>
        <button class="calc-btn">=</button>
      </div>
    </div>
  `;

    default:
      return `
        <p>Aplicativo não encontrado.</p>
      `;
  }
}

// =========================
// FUNCIONALIDADES DOS APPS
// =========================

function initializeAppFeatures(appName, contentElement) {
  switch (appName) {
    case "notepad":
      initializeNotepad(contentElement);
      break;

    case "terminal":
      initializeTerminal(contentElement);
      break;

    case "calculator":
      initializeCalculator(contentElement);
      break;

    case "files":
      initializeFiles(contentElement);
      break;
  }
}

// =========================
// BLOCO DE NOTAS
// =========================

function initializeNotepad(contentElement) {
  const textarea = contentElement.querySelector(".notepad-area");

  const savedText = localStorage.getItem("notepad-content") || "";
  textarea.value = savedText;

  textarea.addEventListener("input", () => {
    localStorage.setItem("notepad-content", textarea.value);
  });

  textarea.focus();
}

// =========================
// TERMINAL
// =========================

function initializeTerminal(contentElement) {
  const output =
    contentElement.querySelector("#terminal-output");

  const input =
    contentElement.querySelector("#terminal-input");

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;

    const command = input.value.trim().toLowerCase();

    let response = "";

    switch (command) {
      case "help":
        response =
          "Comandos: help, about, date, clear";
        break;

      case "about":
        response =
          "Mini sistema operacional em JavaScript.";
        break;

      case "date":
        response = new Date().toString();
        break;

      case "clear":
        output.textContent = "";
        input.value = "";
        return;

      default:
        response = "Comando não encontrado.";
    }

    output.textContent += `\n\n> ${command}\n${response}`;

    input.value = "";
  });
}

// =========================
// CALCULADORA
// =========================

function initializeCalculator(contentElement) {
  const root = contentElement.querySelector(".calculator");
  const keyboardCatcher = contentElement.querySelector(".calc-key-catcher");
  const display = contentElement.querySelector("#calc-display");
  const buttons = contentElement.querySelectorAll(".calc-btn");

  let expression = "";
  let justCalculated = false;

  function updateDisplay() {
    display.textContent = expression || "0";
  }

  function isDigitOrDot(value) {
    return "0123456789.".includes(value);
  }

  function isOperator(value) {
    return "+-*/".includes(value);
  }

  function clearAll() {
    expression = "";
    justCalculated = false;
    updateDisplay();
  }

  function deleteLast() {
    if (justCalculated) {
      expression = "";
      justCalculated = false;
      updateDisplay();
      return;
    }

    expression = expression.slice(0, -1);
    updateDisplay();
  }

  function calculate() {
    const trimmed = expression.trim();

    if (!trimmed) {
      updateDisplay();
      return;
    }

    let safeExpression = trimmed;

    while (safeExpression.length > 0 && isOperator(safeExpression.at(-1))) {
      safeExpression = safeExpression.slice(0, -1);
    }

    if (!safeExpression) {
      expression = "";
      justCalculated = false;
      updateDisplay();
      return;
    }

    try {
      if (!/^[0-9+\-*/().\s]+$/.test(safeExpression)) {
        throw new Error("Expressão inválida");
      }

      const result = eval(safeExpression);

      if (typeof result !== "number" || !isFinite(result)) {
        throw new Error("Resultado inválido");
      }

      expression = String(result);
      justCalculated = true;
      updateDisplay();
    } catch {
      expression = "Erro";
      justCalculated = true;
      updateDisplay();
    }
  }

  function handleValue(value) {
    if (value === "C") {
      clearAll();
      return;
    }

    if (value === "⌫") {
      deleteLast();
      return;
    }

    if (value === "=") {
      calculate();
      return;
    }

    if (expression === "Erro") {
      expression = "";
      justCalculated = false;
    }

    if (justCalculated) {
      if (isDigitOrDot(value)) {
        expression = value;
        justCalculated = false;
        updateDisplay();
        return;
      }

      if (isOperator(value)) {
        justCalculated = false;
      }
    }

    if (expression === "0" && isDigitOrDot(value) && value !== ".") {
      expression = value;
      updateDisplay();
      return;
    }

    expression += value;
    updateDisplay();
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      handleValue(button.textContent);
      keyboardCatcher.focus();
    });
  });

  root.addEventListener("pointerdown", () => {
    keyboardCatcher.focus();
  });

  keyboardCatcher.addEventListener("keydown", (event) => {
    const key = event.key;

    if (/^[0-9]$/.test(key) || "+-*/().".includes(key)) {
      event.preventDefault();
      handleValue(key);
      return;
    }

    if (key === "Enter") {
      event.preventDefault();
      calculate();
      return;
    }

    if (key === "Backspace") {
      event.preventDefault();
      deleteLast();
      return;
    }

    if (key === "Escape") {
      event.preventDefault();
      clearAll();
    }
  });

  keyboardCatcher.focus();
  updateDisplay();
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function openViewerWindow(title, htmlContent) {
  const windowId = `viewer-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const windowElement = document.createElement("div");
  windowElement.classList.add("window");
  windowElement.dataset.windowId = windowId;

  windowElement.style.left = "220px";
  windowElement.style.top = "140px";
  windowElement.style.width = "540px";
  windowElement.style.height = "420px";

  state.zIndex++;
  windowElement.style.zIndex = state.zIndex;

  const header = document.createElement("div");
  header.classList.add("window-header");

  const titleEl = document.createElement("span");
  titleEl.classList.add("window-title");
  titleEl.textContent = title;

  const controls = document.createElement("div");
  controls.classList.add("window-controls");

  const minimizeBtn = document.createElement("button");
  minimizeBtn.textContent = "_";

  const maximizeBtn = document.createElement("button");
  maximizeBtn.textContent = "□";

  const closeBtn = document.createElement("button");
  closeBtn.textContent = "X";
  closeBtn.classList.add("close");

  controls.appendChild(minimizeBtn);
  controls.appendChild(maximizeBtn);
  controls.appendChild(closeBtn);

  header.appendChild(titleEl);
  header.appendChild(controls);

  const content = document.createElement("div");
  content.classList.add("window-content");
  content.innerHTML = htmlContent;

  windowElement.appendChild(header);
  windowElement.appendChild(content);

  elements.windowLayer.appendChild(windowElement);

  state.openWindows.set(windowId, windowElement);

  renderTaskbarApp(windowId, title);
  focusWindow(windowId);
  enableDragging(windowElement, header);

  closeBtn.addEventListener("click", () => closeWindow(windowId));
  minimizeBtn.addEventListener("click", () => minimizeWindow(windowId));
  maximizeBtn.addEventListener("click", () => maximizeWindow(windowId));

  windowElement.addEventListener("mousedown", () => {
    focusWindow(windowId);
  });

  return windowElement;
}

const WALLPAPER_KEY = "wallpaper-image";

function setWallpaper(imageDataUrl) {
  elements.desktop.style.backgroundImage = `url("${imageDataUrl}")`;
  elements.desktop.style.backgroundSize = "cover";
  elements.desktop.style.backgroundPosition = "center";
  elements.desktop.style.backgroundRepeat = "no-repeat";

  localStorage.setItem(WALLPAPER_KEY, imageDataUrl);
}

function loadWallpaper() {
  const savedWallpaper = localStorage.getItem(WALLPAPER_KEY);

  if (savedWallpaper) {
    setWallpaper(savedWallpaper);
    return;
  }

  elements.desktop.style.backgroundImage = "";
  elements.desktop.style.backgroundSize = "";
  elements.desktop.style.backgroundPosition = "";
  elements.desktop.style.backgroundRepeat = "";
}

function resetWallpaper() {
  localStorage.removeItem(WALLPAPER_KEY);

  elements.desktop.style.backgroundImage = "";
  elements.desktop.style.backgroundSize = "";
  elements.desktop.style.backgroundPosition = "";
  elements.desktop.style.backgroundRepeat = "";
}

function handleWallpaperUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Escolha um arquivo de imagem.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const imageDataUrl = reader.result;

    localStorage.setItem(WALLPAPER_KEY, imageDataUrl);

    const viewer = openViewerWindow(
      "wallpaper.png",
      `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <img
            src="${imageDataUrl}"
            alt="Wallpaper"
            style="width:100%; border-radius:12px; object-fit:cover;"
          >

          <button class="file-action-btn set-wallpaper-btn" type="button">
            Definir como plano de fundo
          </button>
        </div>
      `
    );

    const btn = viewer.querySelector(".set-wallpaper-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        setWallpaper(imageDataUrl);
      });
    }
  };

  reader.readAsDataURL(file);
}

function initializeFiles(contentElement) {
  const openNoteBtn = contentElement.querySelector('[data-file-action="open-note"]');
  const openWallpaperBtn = contentElement.querySelector('[data-file-action="open-wallpaper"]');
  const resetWallpaperBtn = contentElement.querySelector('[data-file-action="reset-wallpaper"]');

  const noteItem = contentElement.querySelector('[data-file="note"]');
  const wallpaperItem = contentElement.querySelector('[data-file="wallpaper"]');
  const wallpaperInput = contentElement.querySelector("#wallpaper-input");

  function openNotepadFile() {
    createWindow("notepad");

    setTimeout(() => {
      const textareas = document.querySelectorAll(".notepad-area");
      const textarea = textareas[textareas.length - 1];
      if (!textarea) return;

      textarea.value = localStorage.getItem("notepad-content") || "";
      textarea.focus();
    }, 0);
  }

  function openWallpaperFile() {
    const image = localStorage.getItem(WALLPAPER_KEY);

    if (!image) {
      openViewerWindow(
        "wallpaper.png",
        `<div style="padding:12px;">Nenhuma imagem foi definida ainda.</div>`
      );
      return;
    }

    const viewer = openViewerWindow(
      "wallpaper.png",
      `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <img
            src="${image}"
            alt="Wallpaper"
            style="width:100%; border-radius:12px; object-fit:cover;"
          >

          <button class="file-action-btn set-wallpaper-btn" type="button">
            Definir como plano de fundo
          </button>
        </div>
      `
    );

    const btn = viewer.querySelector(".set-wallpaper-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        setWallpaper(image);
      });
    }
  }

  if (openNoteBtn) openNoteBtn.addEventListener("click", openNotepadFile);
  if (openWallpaperBtn) openWallpaperBtn.addEventListener("click", openWallpaperFile);
  if (noteItem) noteItem.addEventListener("click", openNotepadFile);
  if (wallpaperItem) wallpaperItem.addEventListener("click", openWallpaperFile);

  if (resetWallpaperBtn) {
    resetWallpaperBtn.addEventListener("click", resetWallpaper);
  }

  if (wallpaperInput) {
    wallpaperInput.addEventListener("change", handleWallpaperUpload);
  }
}
// =============================================
//  CALCULATOR STATE
// =============================================
const state = {
  currentValue: '0',   // what's shown on screen right now
  prevValue: '',        // stored operand before operator press
  operator: null,       // active operator (+, -, *, /)
  shouldReset: false,   // flag: next digit press resets display
  expression: '',       // top-line expression string
};

// =============================================
//  DOM REFERENCES
// =============================================
const displayCurrent    = document.getElementById('currentValue');
const displayExpression = document.getElementById('expression');
const historyPanel      = document.getElementById('historyPanel');
const historyList       = document.getElementById('historyList');
const historyEmpty      = document.getElementById('historyEmpty');
const historyToggleBtn  = document.getElementById('btn-history-toggle');
const historyClearBtn   = document.getElementById('btn-clear-history');

// =============================================
//  DISPLAY HELPERS
// =============================================

/** Trigger an animation class, restarting it if already active */
function triggerAnim(cls) {
  displayCurrent.classList.remove(cls);
  void displayCurrent.offsetWidth; // force reflow
  displayCurrent.classList.add(cls);
}

/** Update the main display and auto-shrink font for long numbers */
function updateDisplay(value, animClass = 'flip') {
  displayCurrent.textContent = value;

  // Auto-shrink
  displayCurrent.classList.remove('medium', 'small');
  if (value.length > 12) {
    displayCurrent.classList.add('small');
  } else if (value.length > 8) {
    displayCurrent.classList.add('medium');
  }

  // Trigger chosen animation
  triggerAnim(animClass);
}

function updateExpression(expr) {
  displayExpression.textContent = expr;
}

// =============================================
//  CORE LOGIC
// =============================================

/** Format result: cap to 10 significant digits, convert to string */
function formatResult(num) {
  if (!isFinite(num)) return 'Error';
  // Avoid floating-point drift like 0.1+0.2=0.30000000000000004
  const result = parseFloat(num.toPrecision(10));
  return String(result);
}

/** Handle digit / decimal input */
function inputDigit(digit) {
  if (state.shouldReset) {
    state.currentValue = digit;
    state.shouldReset = false;
  } else {
    // Prevent multiple leading zeros or multiple decimals
    if (digit === '.' && state.currentValue.includes('.')) return;
    if (state.currentValue === '0' && digit !== '.') {
      state.currentValue = digit;
    } else {
      // Limit to 12 characters
      if (state.currentValue.length >= 12) return;
      state.currentValue += digit;
    }
  }
  updateDisplay(state.currentValue);
}

/** Handle operator press (+, -, *, /) */
function setOperator(op) {
  const current = parseFloat(state.currentValue);

  // If there's already a pending operation, compute it first (chaining)
  if (state.operator && !state.shouldReset) {
    const result = calculate(parseFloat(state.prevValue), current, state.operator);
    state.currentValue = formatResult(result);
    updateDisplay(state.currentValue);
  }

  state.prevValue = state.currentValue;
  state.operator = op;
  state.shouldReset = true;

  // Build display symbol
  const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
  updateExpression(`${state.prevValue} ${symbols[op]}`);

  // Highlight active operator button
  highlightOperator(op);
}

/** Perform the arithmetic */
function calculate(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? Infinity : a / b;
    default:  return b;
  }
}

/** Handle equals */
function handleEquals() {
  if (!state.operator) return;

  const a = parseFloat(state.prevValue);
  const b = parseFloat(state.currentValue);
  const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  const result = calculate(a, b, state.operator);
  const formatted = formatResult(result);
  const exprText = `${a} ${symbols[state.operator]} ${b} =`;

  updateExpression(exprText);

  if (!isFinite(result)) {
    // Division by zero — red shake
    state.currentValue = 'Error';
    displayCurrent.textContent = 'Error';
    triggerAnim('shake');
  } else {
    updateDisplay(formatted, 'result-pop');
    state.currentValue = formatted;
    // Save to history
    addToHistory(exprText, formatted);
  }

  state.operator = null;
  state.prevValue = '';
  state.shouldReset = true;

  clearOperatorHighlights();
}

/** All clear */
function allClear() {
  state.currentValue = '0';
  state.prevValue = '';
  state.operator = null;
  state.shouldReset = false;
  state.expression = '';

  updateDisplay('0');
  updateExpression('');
  clearOperatorHighlights();
}

/** Toggle positive / negative */
function toggleSign() {
  if (state.currentValue === '0' || state.currentValue === 'Error') return;
  state.currentValue = state.currentValue.startsWith('-')
    ? state.currentValue.slice(1)
    : '-' + state.currentValue;
  updateDisplay(state.currentValue);
}

/** Convert to percentage */
function handlePercent() {
  const num = parseFloat(state.currentValue) / 100;
  state.currentValue = formatResult(num);
  updateDisplay(state.currentValue);
}

// =============================================
//  OPERATOR HIGHLIGHT
// =============================================
const operatorButtons = {
  '+': document.getElementById('btn-add'),
  '-': document.getElementById('btn-subtract'),
  '*': document.getElementById('btn-multiply'),
  '/': document.getElementById('btn-divide'),
};

function highlightOperator(op) {
  clearOperatorHighlights();
  if (operatorButtons[op]) {
    operatorButtons[op].classList.add('active');
  }
}

function clearOperatorHighlights() {
  for (const key in operatorButtons) {
    operatorButtons[key].classList.remove('active');
  }
}

// =============================================
//  EVENT LISTENERS — BUTTONS
// =============================================

// Map button ids to their actions
const buttonMap = [
  // Utility
  { id: 'btn-clear',    action: allClear },
  { id: 'btn-sign',     action: toggleSign },
  { id: 'btn-percent',  action: handlePercent },
  // Operators
  { id: 'btn-divide',   action: () => setOperator('/') },
  { id: 'btn-multiply', action: () => setOperator('*') },
  { id: 'btn-subtract', action: () => setOperator('-') },
  { id: 'btn-add',      action: () => setOperator('+') },
  // Equals
  { id: 'btn-equals',   action: handleEquals },
  // Digits
  { id: 'btn-0',        action: () => inputDigit('0') },
  { id: 'btn-1',        action: () => inputDigit('1') },
  { id: 'btn-2',        action: () => inputDigit('2') },
  { id: 'btn-3',        action: () => inputDigit('3') },
  { id: 'btn-4',        action: () => inputDigit('4') },
  { id: 'btn-5',        action: () => inputDigit('5') },
  { id: 'btn-6',        action: () => inputDigit('6') },
  { id: 'btn-7',        action: () => inputDigit('7') },
  { id: 'btn-8',        action: () => inputDigit('8') },
  { id: 'btn-9',        action: () => inputDigit('9') },
  { id: 'btn-decimal',  action: () => inputDigit('.') },
];

// Attach event listeners using a loop
for (const { id, action } of buttonMap) {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('click', action);
  }
}

// =============================================
//  KEYBOARD SUPPORT
// =============================================
document.addEventListener('keydown', (e) => {
  const key = e.key;

  if (key >= '0' && key <= '9') return inputDigit(key);
  if (key === '.')              return inputDigit('.');
  if (key === '+')             return setOperator('+');
  if (key === '-')             return setOperator('-');
  if (key === '*')             return setOperator('*');
  if (key === '/')             { e.preventDefault(); return setOperator('/'); }
  if (key === 'Enter' || key === '=') return handleEquals();
  if (key === 'Escape')        return allClear();
  if (key === 'Backspace') {
    // Delete last character
    if (state.currentValue.length > 1) {
      state.currentValue = state.currentValue.slice(0, -1);
    } else {
      state.currentValue = '0';
    }
    updateDisplay(state.currentValue);
  }
  if (key === '%') return handlePercent();
  if (key === 'h' || key === 'H') toggleHistory();
});

// =============================================
//  HISTORY
// =============================================
const historyData = []; // { expr, result }[]

function addToHistory(expr, result) {
  historyData.push({ expr, result });
  renderHistory();
}

function renderHistory() {
  // Remove existing items (keep the empty placeholder)
  const items = historyList.querySelectorAll('.history-item');
  items.forEach(el => el.remove());

  if (historyData.length === 0) {
    historyEmpty.style.display = '';
    return;
  }

  historyEmpty.style.display = 'none';

  // Build item elements via loop; newest appended last (flex-direction: column-reverse shows newest on top)
  for (let i = 0; i < historyData.length; i++) {
    const { expr, result } = historyData[i];

    const li = document.createElement('li');
    li.className = 'history-item';
    li.setAttribute('title', 'Click to reuse this result');
    li.setAttribute('role', 'button');
    li.setAttribute('tabindex', '0');

    const spanExpr   = document.createElement('span');
    spanExpr.className = 'history-expr';
    spanExpr.textContent = expr;

    const spanResult = document.createElement('span');
    spanResult.className = 'history-result';
    spanResult.textContent = result;

    li.appendChild(spanExpr);
    li.appendChild(spanResult);

    // Click to reuse — loads result back into display
    li.addEventListener('click', () => {
      state.currentValue = result;
      state.prevValue = '';
      state.operator = null;
      state.shouldReset = false;
      updateDisplay(result, 'result-pop');
      updateExpression(expr);
      clearOperatorHighlights();
    });

    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') li.click();
    });

    historyList.appendChild(li);
  }
}

function clearHistory() {
  historyData.length = 0;
  renderHistory();
}

function toggleHistory() {
  const isOpen = historyPanel.classList.toggle('open');
  historyToggleBtn.classList.toggle('active', isOpen);
}

// Wire up history controls
historyToggleBtn.addEventListener('click', toggleHistory);
historyClearBtn.addEventListener('click', clearHistory);

// =============================================
//  INITIAL RENDER
// =============================================
updateDisplay('0');

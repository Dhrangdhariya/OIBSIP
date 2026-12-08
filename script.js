const result = document.getElementById("result");
const expression = document.getElementById("expression");
const buttons = document.querySelectorAll(".buttons button");

let currentInput = "0";
let firstOperand = null;
let operator = null;
let waitingForOperand = false;
let expressionText = "";
let error = false;

function updateDisplay() {
  result.value = currentInput;
  expression.textContent = expressionText;
}

function clearCalculator() {
  currentInput = "0";
  firstOperand = null;
  operator = null;
  waitingForOperand = false;
  expressionText = "";
  error = false;
  updateDisplay();
}

function inputNumber(number) {
  if (error) clearCalculator();

  if (waitingForOperand) {
    currentInput = number;
    waitingForOperand = false;
  } else {
    if (currentInput.length >= 15) return;
    currentInput = currentInput === "0" ? number : currentInput + number;
  }

  updateDisplay();
}

function inputDecimal() {
  if (error) clearCalculator();

  if (waitingForOperand) {
    currentInput = "0.";
    waitingForOperand = false;
  } else if (!currentInput.includes(".")) {
    currentInput += ".";
  }

  updateDisplay();
}

function calculate(a, b, op) {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return b === 0 ? null : a / b;
    case "%":
      return a % b;
    default:
      return b;
  }
}

function formatNumber(number) {
  return String(Number(number.toPrecision(12)));
}

function inputOperator(nextOperator) {
  if (error) return;

  const inputValue = Number(currentInput);

  if (operator && !waitingForOperand) {
    const calculated = calculate(firstOperand, inputValue, operator);

    if (calculated === null || !Number.isFinite(calculated)) {
      showError();
      return;
    }

    currentInput = formatNumber(calculated);
    firstOperand = calculated;
  } else {
    firstOperand = inputValue;
  }

  operator = nextOperator;
  waitingForOperand = true;

  expressionText = currentInput + " " + getOperatorSymbol(nextOperator);

  updateDisplay();
}

function getOperatorSymbol(op) {
  const symbols = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷",
    "%": "%",
  };

  return symbols[op] || op;
}

function showError() {
  currentInput = "Error";
  expressionText = "Cannot divide by zero";
  error = true;
  operator = null;
  firstOperand = null;
  waitingForOperand = false;
  updateDisplay();
}

function performCalculation() {
  if (error || operator === null || waitingForOperand) return;

  const secondOperand = Number(currentInput);
  const originalExpression = expressionText + " " + currentInput;

  const calculated = calculate(firstOperand, secondOperand, operator);

  if (calculated === null || !Number.isFinite(calculated)) {
    showError();
    return;
  }

  expressionText = originalExpression + " =";
  currentInput = formatNumber(calculated);

  firstOperand = null;
  operator = null;
  waitingForOperand = true;

  updateDisplay();
}

function deleteLast() {
  if (error) {
    clearCalculator();
    return;
  }

  if (waitingForOperand) return;

  currentInput = currentInput.length > 1 ? currentInput.slice(0, -1) : "0";

  if (currentInput === "-") currentInput = "0";

  updateDisplay();
}

function changeSign() {
  if (error) return;

  if (currentInput !== "0") {
    currentInput = currentInput.startsWith("-")
      ? currentInput.slice(1)
      : "-" + currentInput;
  }

  updateDisplay();
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const value = button.dataset.value;
    const action = button.dataset.action;

    if (action === "clear") {
      clearCalculator();
    } else if (action === "delete") {
      deleteLast();
    } else if (action === "calculate") {
      performCalculation();
    } else if (action === "sign") {
      changeSign();
    } else if (value === ".") {
      inputDecimal();
    } else if (["+", "-", "*", "/", "%"].includes(value)) {
      inputOperator(value);
    } else if (value !== undefined) {
      inputNumber(value);
    }
  });
});

updateDisplay();

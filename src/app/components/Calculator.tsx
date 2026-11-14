import { useState } from "react";
import { Cancel01Icon } from "hugeicons-react";

interface CalculatorProps {
  onClose: () => void;
}

export function Calculator({ onClose }: CalculatorProps) {
  const [display, setDisplay] = useState("0");
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);

  const handleNumber = (num: string) => {
    if (waitingForOperand) {
      setDisplay(num);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === "0" ? num : display + num);
    }
  };

  const handleDecimal = () => {
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
    } else if (!display.includes(".")) {
      setDisplay(display + ".");
    }
  };

  const handleOperation = (nextOp: string) => {
    const currentValue = parseFloat(display);

    if (previousValue === null) {
      setPreviousValue(currentValue);
    } else if (operation) {
      const result = performCalculation(previousValue, currentValue, operation);
      setDisplay(String(result));
      setPreviousValue(result);
    }

    setWaitingForOperand(true);
    setOperation(nextOp);
  };

  const performCalculation = (prev: number, current: number, op: string): number => {
    switch (op) {
      case "+":
        return prev + current;
      case "-":
        return prev - current;
      case "×":
        return prev * current;
      case "÷":
        return prev / current;
      case "%":
        return prev % current;
      default:
        return current;
    }
  };

  const handleEquals = () => {
    const currentValue = parseFloat(display);

    if (operation && previousValue !== null) {
      const result = performCalculation(previousValue, currentValue, operation);
      setDisplay(String(result));
      setPreviousValue(null);
      setOperation(null);
      setWaitingForOperand(true);
    }
  };

  const handleClear = () => {
    setDisplay("0");
    setPreviousValue(null);
    setOperation(null);
    setWaitingForOperand(false);
  };

  const handleBackspace = () => {
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay("0");
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] max-w-[280px]">
      <div className="rounded-2xl bg-white shadow-2xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#2F4EA2" }} />
            <h3 className="text-xs sm:text-sm font-semibold tracking-tight" style={{ color: "#2F4EA2" }}>
              CBT Calculator
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Calculator"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <Cancel01Icon size={18} />
          </button>
        </div>

        <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-3 mb-3 text-right">
          <input
            type="text"
            value={display}
            readOnly
            className="w-full bg-transparent text-right text-2xl font-bold text-gray-900 outline-none tabular-nums"
            style={{
              fontVariantNumeric: "tabular-nums",
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
            }}
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {/* Row 1 */}
          <button
            onClick={handleClear}
            className="col-span-2 min-h-[44px] bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 active:scale-95 transition-all shadow-sm"
          >
            C
          </button>
          <button
            onClick={handleBackspace}
            aria-label="Backspace"
            className="min-h-[44px] bg-amber-500 text-white rounded-xl text-sm font-bold hover:bg-amber-600 active:scale-95 transition-all shadow-sm"
          >
            ←
          </button>
          <button
            onClick={() => handleOperation("÷")}
            className="min-h-[44px] text-white rounded-xl text-base font-bold active:scale-95 transition-all shadow-sm"
            style={{ backgroundColor: "#2F4EA2" }}
          >
            ÷
          </button>

          {/* Row 2 */}
          <button
            onClick={() => handleNumber("7")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            7
          </button>
          <button
            onClick={() => handleNumber("8")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            8
          </button>
          <button
            onClick={() => handleNumber("9")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            9
          </button>
          <button
            onClick={() => handleOperation("×")}
            className="min-h-[44px] text-white rounded-xl text-base font-bold active:scale-95 transition-all shadow-sm"
            style={{ backgroundColor: "#2F4EA2" }}
          >
            ×
          </button>

          {/* Row 3 */}
          <button
            onClick={() => handleNumber("4")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            4
          </button>
          <button
            onClick={() => handleNumber("5")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            5
          </button>
          <button
            onClick={() => handleNumber("6")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            6
          </button>
          <button
            onClick={() => handleOperation("-")}
            className="min-h-[44px] text-white rounded-xl text-base font-bold active:scale-95 transition-all shadow-sm"
            style={{ backgroundColor: "#2F4EA2" }}
          >
            −
          </button>

          {/* Row 4 */}
          <button
            onClick={() => handleNumber("1")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            1
          </button>
          <button
            onClick={() => handleNumber("2")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            2
          </button>
          <button
            onClick={() => handleNumber("3")}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            3
          </button>
          <button
            onClick={() => handleOperation("+")}
            className="min-h-[44px] text-white rounded-xl text-base font-bold active:scale-95 transition-all shadow-sm"
            style={{ backgroundColor: "#2F4EA2" }}
          >
            +
          </button>

          {/* Row 5 */}
          <button
            onClick={() => handleNumber("0")}
            className="col-span-2 min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-semibold hover:bg-gray-200 active:scale-95 transition-all tabular-nums"
          >
            0
          </button>
          <button
            onClick={handleDecimal}
            className="min-h-[44px] bg-gray-100 border border-gray-200 text-gray-900 rounded-xl text-base font-bold hover:bg-gray-200 active:scale-95 transition-all"
          >
            .
          </button>
          <button
            onClick={handleEquals}
            className="min-h-[44px] bg-green-600 text-white rounded-xl text-base font-bold hover:bg-green-700 active:scale-95 transition-all shadow-sm"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useId, useRef, type Dispatch, type PointerEvent, type SetStateAction } from "react";
import {
  maxSignaturePoints, maxSignatureStrokes, signatureHeight, signatureWidth,
  type SignatureDrawing, type SignaturePoint,
} from "../../lib/onboarding/signatureDrawing";
import { secondaryClass } from "./OnboardingGate";

export const signatureViewBox = `0 0 ${signatureWidth} ${signatureHeight}`;

export function SignatureStrokes({ drawing }: { drawing: SignatureDrawing }) {
  return drawing.map((stroke, index) => (
    <polyline key={index} points={stroke.map(([x, y]) => `${x},${y}`).join(" ")}
      fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  ));
}

function pointerPoint(event: PointerEvent<SVGSVGElement>): SignaturePoint {
  const bounds = event.currentTarget.getBoundingClientRect();
  const x = Math.round((event.clientX - bounds.left) * signatureWidth / bounds.width);
  const y = Math.round((event.clientY - bounds.top) * signatureHeight / bounds.height);
  return [Math.max(0, Math.min(x, signatureWidth)), Math.max(0, Math.min(y, signatureHeight))];
}

export default function SignaturePad({ drawing, setDrawing, disabled }: {
  drawing: SignatureDrawing;
  setDrawing: Dispatch<SetStateAction<SignatureDrawing>>;
  disabled: boolean;
}) {
  const labelId = useId();
  const hintId = useId();
  const activePointer = useRef<number | null>(null);
  const pointCount = drawing.reduce((total, stroke) => total + stroke.length, 0);

  function startStroke(event: PointerEvent<SVGSVGElement>) {
    if (disabled || event.button !== 0 || activePointer.current !== null ||
      drawing.length >= maxSignatureStrokes || pointCount > maxSignaturePoints - 2) return;
    activePointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointerPoint(event);
    setDrawing((previous) => [...previous, [point]]);
  }

  function appendPoint(event: PointerEvent<SVGSVGElement>) {
    if (disabled || activePointer.current !== event.pointerId) return;
    const point = pointerPoint(event);
    setDrawing((previous) => {
      const stroke = previous.at(-1);
      if (!stroke || previous.reduce((total, line) => total + line.length, 0) >= maxSignaturePoints) return previous;
      const [lastX, lastY] = stroke[stroke.length - 1];
      if (lastX === point[0] && lastY === point[1]) return previous;
      return [...previous.slice(0, -1), [...stroke, point]];
    });
  }

  function finishStroke(event: PointerEvent<SVGSVGElement>) {
    if (activePointer.current !== event.pointerId) return;
    if (event.type === "pointerup") appendPoint(event);
    activePointer.current = null;
    setDrawing((previous) => previous.at(-1)?.length === 1 ? previous.slice(0, -1) : previous);
  }

  function clearDrawing() {
    activePointer.current = null;
    setDrawing([]);
  }

  return (
    <div className="w-full max-w-md space-y-2">
      <p className="text-sm font-bold" id={labelId}>Rita din underskrift (valfritt)</p>
      <p className="text-sm text-ink/80" id={hintId}>Rita med fingret, musen eller en penna. Du kan också skriva under med ditt namn utan att rita.</p>
      <div className="overflow-hidden rounded-lg border border-burgundy/25 bg-white text-ink">
        <svg role="img" aria-labelledby={labelId} aria-describedby={hintId} viewBox={signatureViewBox}
          className="block w-full touch-none cursor-crosshair select-none"
          onPointerDown={startStroke} onPointerMove={appendPoint} onPointerUp={finishStroke}
          onPointerCancel={finishStroke} onLostPointerCapture={finishStroke}>
          <SignatureStrokes drawing={drawing} />
        </svg>
      </div>
      <button type="button" className={secondaryClass} onClick={clearDrawing} disabled={disabled || !drawing.length}>
        Rensa ritad underskrift
      </button>
    </div>
  );
}

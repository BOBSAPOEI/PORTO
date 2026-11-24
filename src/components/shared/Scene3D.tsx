"use client";

import { Canvas } from "@react-three/fiber";
import { Component, type ReactNode, Suspense } from "react";
import { type EmoteRequest, Mascot } from "@/components/shared/Mascot";
import { cn } from "@/lib/utils";

/** If anything in the 3D scene throws, drop the scene, never the page around it. */
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface Scene3DProps {
  className?: string;
  reducedMotion?: boolean;
  interactive?: boolean;
  emote?: EmoteRequest | null;
}

export function Scene3D({
  className,
  reducedMotion,
  interactive = true,
  emote = null,
}: Scene3DProps) {
  return (
    <div
      className={cn(
        interactive ? "pointer-events-auto" : "pointer-events-none",
        className,
      )}
    >
      <SceneBoundary>
        <Canvas
          camera={{ position: [0, 0, 3.6], fov: 45 }}
          // small canvas, so it can afford to render sharp: at least 1.5x (supersampled on 1x screens)
          // and up to 2.5x on retina. performance.min 1 stops drei from dropping the resolution while
          // the character is being dragged, which is what made it look soft.
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          }}
          dpr={[1.5, 2.5]}
          performance={{ min: 1 }}
          style={{
            background: "transparent",
            pointerEvents: interactive ? "auto" : "none",
          }}
        >
          <Suspense fallback={null}>
            <Mascot
              reducedMotion={reducedMotion}
              interactive={interactive}
              emote={emote}
            />
          </Suspense>
        </Canvas>
      </SceneBoundary>
    </div>
  );
}

import {useEffect, useRef, useState} from 'react';
import {GroundsWorld, type GroundsHudState, type GroundsReward} from '../grounds/GroundsWorld';
import type {PlayerAppearance} from '../grounds/models';

interface TheGroundsViewProps {
  appearance: PlayerAppearance;
  kitPool: {name: string; col: string; col2: string}[];
  onReward: (reward: GroundsReward) => void;
  onExit: () => void;
}

export function TheGroundsView({appearance, kitPool, onReward, onExit}: TheGroundsViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<GroundsWorld | null>(null);
  const onRewardRef = useRef(onReward);
  onRewardRef.current = onReward;

  const [hud, setHud] = useState<GroundsHudState>({
    zone: 'Praça Central · The Grounds',
    goals: 0,
    buxEarned: 0,
    shotPower: 0,
    charging: false,
    stamina: 1,
    banner: '',
    cameraMode: 'pro',
    nearKitZone: false,
  });
  const [showHelp, setShowHelp] = useState(true);

  // Virtual joystick state
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState({x: 0, y: 0});
  const sprintHeldRef = useRef(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const world = new GroundsWorld(
      el,
      appearance,
      kitPool,
      (nextHud) => setHud(nextHud),
      (reward) => onRewardRef.current(reward),
    );
    worldRef.current = world;

    return () => {
      world.dispose();
      worldRef.current = null;
    };
    // Intentionally initialize WebGL scene once per mount; appearance/kitPool are captured on entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const base = joyRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({x: dx, y: dy});
    worldRef.current?.setJoystick({
      moveX: dx / maxR,
      moveY: -dy / maxR, // Up on stick = forward (+1)
      sprint: sprintHeldRef.current,
    });
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    setJoyKnob({x: 0, y: 0});
    worldRef.current?.setJoystick({
      moveX: 0,
      moveY: 0,
      sprint: sprintHeldRef.current,
    });
  };

  return (
    <div className="fixed inset-0 z-20 overflow-hidden bg-[#0a1a33] select-none">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Top-Left Minimal Status Badge */}
      <div className="pointer-events-none fixed left-2.5 top-2.5 z-30 flex flex-col gap-1.5 sm:left-4 sm:top-3">
        <div className="rounded-[10px] border-2 border-[#f5f1e3]/80 bg-[#08142c]/90 px-3 py-1.5 text-left shadow-[3px_3px_0_#3b9cff]">
          <div className="flex items-center gap-2 text-[11px] font-black tracking-wider text-[#3b9cff] uppercase">
            <span>THE GROUNDS 3D</span>
            <span className="text-[#f5f1e3]/70">·</span>
            <span className="text-[#f5f1e3]">{hud.zone}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-3 text-xs font-bold text-[#f5f1e3]">
            <span>⚽ Gols: {hud.goals}</span>
            <span className="text-[#3ddc6b]">+{hud.buxEarned} bux</span>
          </div>
          <div className="mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-[#1a2c4e]">
            <div
              className="h-full bg-[#3b9cff] transition-[width] duration-75"
              style={{width: `${Math.round(hud.stamina * 100)}%`}}
            />
          </div>
        </div>
      </div>

      {/* Top-Right Compact Controls */}
      <div className="fixed right-2.5 top-2.5 z-30 flex flex-wrap justify-end gap-1.5 sm:right-4 sm:top-3">
        <button
          type="button"
          onClick={() => worldRef.current?.toggleCameraMode()}
          className="min-h-[38px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3]/85 bg-[#12294d] px-2.5 py-1 text-xs font-bold text-[#f5f1e3] active:scale-95"
        >
          🎥 {hud.cameraMode === 'pro' ? 'FIFA Pro' : 'Aberta'}
        </button>
        <button
          type="button"
          onClick={() => worldRef.current?.centerCameraBehind()}
          className="min-h-[38px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3]/85 bg-[#12294d] px-2.5 py-1 text-xs font-bold text-[#f5f1e3] active:scale-95"
        >
          ↻ Centralizar
        </button>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[38px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3] bg-[#8a1f2b] px-3 py-1 text-xs font-bold text-[#f5f1e3] active:scale-95"
        >
          ✕ Sair
        </button>
      </div>

      {/* Goal / Action Banner */}
      {hud.banner && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-30 -translate-x-1/2 whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#08142c]/95 px-4 py-1.5 text-center text-sm font-black tracking-wide text-[#3b9cff] shadow-[4px_4px_0_#111] sm:top-20 sm:text-lg">
          {hud.banner}
        </div>
      )}

      {/* Shot Power Meter */}
      {hud.charging && (
        <div className="pointer-events-none fixed bottom-36 left-1/2 z-30 w-44 -translate-x-1/2 rounded-lg border-2 border-[#f5f1e3] bg-[#08142c]/95 p-1.5 sm:bottom-24">
          <div className="mb-0.5 text-center text-[10px] font-black tracking-wider text-[#f5f1e3]">
            FORÇA DO CHUTE
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded bg-[#162747]">
            <div
              className="h-full"
              style={{
                width: `${Math.round(hud.shotPower * 100)}%`,
                background: hud.shotPower > 0.85 ? '#e5412d' : hud.shotPower > 0.55 ? '#f2b705' : '#3ddc6b',
              }}
            />
          </div>
        </div>
      )}

      {/* Kit Swap Prompt */}
      {hud.nearKitZone && (
        <div className="fixed bottom-44 left-1/2 z-30 -translate-x-1/2 sm:bottom-28">
          <button
            type="button"
            onClick={() => worldRef.current?.cycleKit()}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#111] bg-[#3ddc6b] px-4 py-2 text-sm font-black text-[#111] shadow-[4px_4px_0_#111] active:scale-95"
          >
            👕 Trocar Uniforme
          </button>
        </div>
      )}

      {/* Bottom-Left Virtual Analog Stick (works on touch + mouse) */}
      <div
        ref={joyRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          joyPointerId.current = e.pointerId;
          updateJoystickFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyPointerId.current !== e.pointerId) return;
          e.stopPropagation();
          updateJoystickFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (joyPointerId.current === e.pointerId) {
            e.stopPropagation();
            resetJoystick();
          }
        }}
        onPointerCancel={resetJoystick}
        className="fixed bottom-4 left-3 z-30 flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-[#f5f1e3]/55 bg-[#08142c]/70 sm:bottom-5 sm:left-5 sm:h-28 sm:w-28"
      >
        <div
          className="pointer-events-none h-10 w-10 rounded-full border-2 border-[#f5f1e3] bg-[#3b9cff] shadow-md sm:h-11 sm:w-11"
          style={{transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`}}
        />
      </div>

      {/* Bottom-Right FIFA Action Cluster */}
      <div className="fixed bottom-4 right-3 z-30 grid grid-cols-2 gap-2 sm:bottom-5 sm:right-5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            sprintHeldRef.current = true;
            worldRef.current?.setJoystick({
              moveX: joyKnob.x / 36,
              moveY: -joyKnob.y / 36,
              sprint: true,
            });
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            sprintHeldRef.current = false;
            worldRef.current?.setJoystick({
              moveX: joyKnob.x / 36,
              moveY: -joyKnob.y / 36,
              sprint: false,
            });
          }}
          onPointerCancel={() => {
            sprintHeldRef.current = false;
          }}
          className="min-h-[44px] min-w-[74px] cursor-pointer touch-none rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d4a8a]/95 px-2.5 py-2 text-xs font-black text-[#f5f1e3] active:scale-95"
        >
          ⚡ CORRER
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            worldRef.current?.triggerSkillMove();
          }}
          className="min-h-[44px] min-w-[74px] cursor-pointer touch-none rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d4a8a]/95 px-2.5 py-2 text-xs font-black text-[#f5f1e3] active:scale-95"
        >
          🌀 DRIBLE
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            worldRef.current?.passOrCallBall();
          }}
          className="min-h-[46px] min-w-[74px] cursor-pointer touch-none rounded-[10px] border-2 border-[#f5f1e3] bg-[#12294d]/95 px-2.5 py-2 text-xs font-black text-[#f5f1e3] active:scale-95"
        >
          ⚽ PASSE/BOLA
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            worldRef.current?.startCharge();
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            worldRef.current?.releaseShot();
          }}
          onPointerCancel={() => worldRef.current?.releaseShot()}
          className="min-h-[46px] min-w-[74px] cursor-pointer touch-none rounded-[10px] border-2 border-[#111] bg-[#3b9cff] px-2.5 py-2 text-xs font-black text-[#111] shadow-[2px_2px_0_#111] active:scale-95"
        >
          🔥 CHUTAR
        </button>
      </div>

      {/* Collapsible Bottom-Center Help Bar */}
      <div className="fixed bottom-2 left-1/2 z-30 hidden -translate-x-1/2 md:block">
        {showHelp ? (
          <div className="flex items-center gap-2 rounded-lg border border-[#f5f1e3]/40 bg-[#08142c]/90 px-3 py-1 text-[11px] font-semibold text-[#f5f1e3]/90">
            <span>WASD/Setas: Mover · Shift: Correr · Espaço: Chutar · E: Passe/Chamar bola · Q: Drible · Arraste: Girar câmera · C: Modo câmera</span>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="cursor-pointer rounded bg-[#1d4a8a] px-1.5 py-0.5 text-[10px] font-bold text-[#f5f1e3]"
            >
              ▾ Ocultar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            className="cursor-pointer rounded-lg border border-[#f5f1e3]/40 bg-[#08142c]/90 px-2.5 py-1 text-[10px] font-bold text-[#f5f1e3]"
          >
            ▴ Controles
          </button>
        )}
      </div>
    </div>
  );
}

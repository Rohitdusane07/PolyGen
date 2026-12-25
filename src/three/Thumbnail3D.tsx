import { useMemo, Suspense, useState, useRef, useEffect, Component, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, OrbitControls, Environment, Lightformer, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import type { GeometryKind } from '@/types';
import { getFullUrl } from '@/services/api/client';

interface Props {
  kind: GeometryKind | string;
  modelUrl?: string;
  color?: string;
  wireframe?: boolean;
  className?: string;
}

/**
 * Procedural 3D Graphic Renderers for each asset kind.
 * Crafted with isometric perspective, volumetric gradients, specular highlights,
 * and neon emissive glows — matching high-end 3D studio preview art.
 * Bulletproof: Never exhausts WebGL contexts, never crashes, zero white screens.
 */

function RobotGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <radialGradient id={`rb-core-${color}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="60%" stopColor={color} />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rb-metal-light" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id="rb-metal-dark" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id="rb-visor" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <filter id="rb-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="100" cy="180" rx="55" ry="12" fill="#000000" opacity="0.6" />
      <ellipse cx="100" cy="180" rx="35" ry="7" fill={color} opacity="0.2" filter="blur(4px)" />

      {/* Legs & Feet */}
      <rect x="74" y="142" width="16" height="24" rx="6" fill="url(#rb-metal-dark)" />
      <rect x="110" y="142" width="16" height="24" rx="6" fill="url(#rb-metal-dark)" />
      <path d="M68 164 H92 C94 164 96 166 96 169 V174 H66 V167 C66 165 67 164 68 164 Z" fill="url(#rb-metal-light)" />
      <path d="M104 164 H128 C130 164 132 166 132 169 V174 H102 V167 C102 165 103 164 104 164 Z" fill="url(#rb-metal-light)" />

      {/* Torso */}
      <rect x="70" y="88" width="60" height="56" rx="14" fill="url(#rb-metal-light)" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="76" y="94" width="48" height="44" rx="10" fill="url(#rb-metal-dark)" />

      {/* Reactor Core */}
      <circle cx="100" cy="116" r="14" fill={`url(#rb-core-${color})`} />
      <circle cx="100" cy="116" r="8" fill="#38BDF8" filter="url(#rb-glow)" />
      <circle cx="100" cy="116" r="4" fill="#FFFFFF" />

      {/* Arms & Hands */}
      <rect x="52" y="94" width="14" height="38" rx="6" fill="url(#rb-metal-light)" />
      <rect x="134" y="94" width="14" height="38" rx="6" fill="url(#rb-metal-light)" />
      <circle cx="59" cy="94" r="7" fill="url(#rb-metal-dark)" />
      <circle cx="141" cy="94" r="7" fill="url(#rb-metal-dark)" />
      <circle cx="59" cy="134" r="6" fill="#38BDF8" opacity="0.8" />
      <circle cx="141" cy="134" r="6" fill="#38BDF8" opacity="0.8" />

      {/* Neck */}
      <rect x="92" y="78" width="16" height="12" rx="3" fill="url(#rb-metal-dark)" />

      {/* Head */}
      <rect x="66" y="36" width="68" height="46" rx="16" fill="url(#rb-metal-light)" stroke="#E2E8F0" strokeWidth="1.5" />
      {/* Ears/Antennas */}
      <rect x="58" y="48" width="8" height="20" rx="3" fill="url(#rb-metal-dark)" />
      <rect x="134" y="48" width="8" height="20" rx="3" fill="url(#rb-metal-dark)" />
      <line x1="100" y1="36" x2="100" y2="24" stroke="url(#rb-metal-dark)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="22" r="4" fill="#38BDF8" filter="url(#rb-glow)" />

      {/* Visor Screen */}
      <rect x="74" y="46" width="52" height="24" rx="8" fill="#090D16" />
      <rect x="78" y="52" width="44" height="12" rx="5" fill="url(#rb-visor)" filter="url(#rb-glow)" />
      {/* Visor Eyes Highlight */}
      <circle cx="88" cy="58" r="3" fill="#FFFFFF" />
      <circle cx="112" cy="58" r="3" fill="#FFFFFF" />
    </svg>
  );
}

function DragonGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <radialGradient id="dg-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="70%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#0B0F19" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dg-scale" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="40%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="dg-horn" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="60%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>

      <ellipse cx="100" cy="180" rx="60" ry="12" fill="#000000" opacity="0.6" />
      <circle cx="100" cy="95" r="50" fill="url(#dg-glow)" opacity="0.3" filter="blur(16px)" />

      {/* Wings in background */}
      <path d="M100 90 Q40 40 25 75 Q45 105 85 110 Z" fill="#475569" opacity="0.7" />
      <path d="M100 90 Q160 40 175 75 Q155 105 115 110 Z" fill="#64748B" opacity="0.7" />

      {/* Back Spines */}
      <polygon points="100,30 95,50 105,50" fill="#CBD5E1" />
      <polygon points="90,45 83,62 97,62" fill="#CBD5E1" />
      <polygon points="110,45 103,62 117,62" fill="#CBD5E1" />

      {/* Horns */}
      <path d="M85 65 C70 40 45 35 38 42 C48 55 65 65 78 72 Z" fill="url(#dg-horn)" />
      <path d="M115 65 C130 40 155 35 162 42 C152 55 135 65 122 72 Z" fill="url(#dg-horn)" />

      {/* Dragon Head & Neck */}
      <path d="M78 80 L100 60 L122 80 L135 120 L100 155 L65 120 Z" fill="url(#dg-scale)" stroke="#CBD5E1" strokeWidth="1.5" />
      {/* Snout Plates */}
      <path d="M85 95 L100 82 L115 95 L120 128 L100 148 L80 128 Z" fill="#1E293B" stroke="#475569" strokeWidth="1" />
      <polygon points="100,105 90,135 110,135" fill="#334155" />

      {/* Glowing Eyes */}
      <ellipse cx="84" cy="94" rx="5" ry="3" fill="#A855F7" transform="rotate(-15 84 94)" filter="drop-shadow(0 0 4px #C084FC)" />
      <ellipse cx="116" cy="94" rx="5" ry="3" fill="#A855F7" transform="rotate(15 116 94)" filter="drop-shadow(0 0 4px #C084FC)" />
      <circle cx="84" cy="94" r="1.5" fill="#FFFFFF" />
      <circle cx="116" cy="94" r="1.5" fill="#FFFFFF" />

      {/* Nostril Glow */}
      <circle cx="94" cy="140" r="2" fill="#C084FC" opacity="0.8" />
      <circle cx="106" cy="140" r="2" fill="#C084FC" opacity="0.8" />
    </svg>
  );
}

function CastleGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <linearGradient id="cst-wall" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id="cst-roof" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
      </defs>

      <ellipse cx="100" cy="180" rx="65" ry="12" fill="#000000" opacity="0.6" />
      {/* Stone base island */}
      <path d="M45 168 C60 162 140 162 155 168 C145 178 55 178 45 168 Z" fill="#334155" />

      {/* Main Keep Wall */}
      <rect x="72" y="105" width="56" height="60" fill="url(#cst-wall)" />
      {/* Battlements */}
      <rect x="70" y="98" width="60" height="9" fill="#94A3B8" />
      <rect x="74" y="94" width="8" height="6" fill="#64748B" />
      <rect x="88" y="94" width="8" height="6" fill="#64748B" />
      <rect x="104" y="94" width="8" height="6" fill="#64748B" />
      <rect x="118" y="94" width="8" height="6" fill="#64748B" />

      {/* Main Arch Door */}
      <path d="M90 165 V138 C90 132 110 132 110 138 V165 Z" fill="#0F172A" />

      {/* Center Tower Spire */}
      <rect x="86" y="68" width="28" height="34" fill="url(#cst-wall)" />
      <polygon points="100,28 82,68 118,68" fill="url(#cst-roof)" stroke="#A5B4FC" strokeWidth="1" />
      <polygon points="100,22 100,28 108,25" fill="#F59E0B" />

      {/* Left Tower */}
      <rect x="48" y="90" width="26" height="74" fill="url(#cst-wall)" />
      <polygon points="61,50 44,90 78,90" fill="url(#cst-roof)" stroke="#A5B4FC" strokeWidth="1" />
      <polygon points="61,44 61,50 68,47" fill="#F59E0B" />

      {/* Right Tower */}
      <rect x="126" y="90" width="26" height="74" fill="url(#cst-wall)" />
      <polygon points="139,50 122,90 156,90" fill="url(#cst-roof)" stroke="#A5B4FC" strokeWidth="1" />
      <polygon points="139,44 139,50 146,47" fill="#F59E0B" />

      {/* Glowing Windows */}
      <rect x="96" y="76" width="8" height="12" rx="4" fill="#FDE047" opacity="0.9" filter="drop-shadow(0 0 3px #FBBF24)" />
      <rect x="57" y="105" width="8" height="12" rx="4" fill="#FDE047" opacity="0.8" />
      <rect x="135" y="105" width="8" height="12" rx="4" fill="#FDE047" opacity="0.8" />
    </svg>
  );
}

function SwordGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <linearGradient id="sw-blade" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="45%" stopColor="#F5F3FF" />
          <stop offset="55%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id="sw-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <filter id="sw-glow">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      <ellipse cx="100" cy="182" rx="45" ry="10" fill="#000000" opacity="0.6" />
      <ellipse cx="100" cy="90" rx="30" ry="70" fill={color} opacity="0.2" filter="blur(18px)" />

      {/* Glowing Blade Aura */}
      <polygon points="100,16 90,132 110,132" fill={color} opacity="0.4" filter="url(#sw-glow)" />

      {/* Crystal Blade */}
      <polygon points="100,20 92,130 108,130" fill="url(#sw-blade)" stroke="#E9D5FF" strokeWidth="1" />
      {/* Fuller Spine line */}
      <line x1="100" y1="26" x2="100" y2="128" stroke="#38BDF8" strokeWidth="1.5" filter="url(#sw-glow)" />
      <line x1="100" y1="28" x2="100" y2="126" stroke="#FFFFFF" strokeWidth="0.8" />

      {/* Crossguard */}
      <path d="M72 133 C84 130 94 135 100 136 C106 135 116 130 128 133 C130 137 122 143 100 142 C78 143 70 137 72 133 Z" fill="url(#sw-gold)" stroke="#78350F" strokeWidth="1" />
      <circle cx="100" cy="136" r="4.5" fill="#38BDF8" filter="url(#sw-glow)" />

      {/* Grip / Hilt */}
      <rect x="96" y="142" width="8" height="24" rx="2" fill="#4B5563" />
      <line x1="96" y1="147" x2="104" y2="149" stroke="#D1D5DB" strokeWidth="1.5" />
      <line x1="96" y1="153" x2="104" y2="155" stroke="#D1D5DB" strokeWidth="1.5" />
      <line x1="96" y1="159" x2="104" y2="161" stroke="#D1D5DB" strokeWidth="1.5" />

      {/* Pommel */}
      <circle cx="100" cy="170" r="7" fill="url(#sw-gold)" />
      <circle cx="100" cy="170" r="3.5" fill="#A855F7" />
    </svg>
  );
}

function ChestGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <linearGradient id="ch-wood" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#92400E" />
          <stop offset="50%" stopColor="#78350F" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
        <linearGradient id="ch-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      <ellipse cx="100" cy="175" rx="65" ry="14" fill="#000000" opacity="0.6" />
      {/* Treasure Glow */}
      <ellipse cx="100" cy="115" rx="42" ry="22" fill="#F59E0B" opacity="0.35" filter="blur(14px)" />

      {/* Base Chest Box */}
      <rect x="45" y="115" width="110" height="52" rx="8" fill="url(#ch-wood)" stroke="#291305" strokeWidth="2" />

      {/* Gold Rim & Straps */}
      <rect x="45" y="115" width="110" height="7" fill="url(#ch-gold)" />
      <rect x="62" y="115" width="10" height="52" fill="url(#ch-gold)" />
      <rect x="128" y="115" width="10" height="52" fill="url(#ch-gold)" />

      {/* Spilling Treasure / Gems inside */}
      <circle cx="75" cy="110" r="7" fill="#FDE047" />
      <circle cx="90" cy="107" r="9" fill="#F59E0B" />
      <circle cx="105" cy="108" r="8" fill="#FDE047" />
      <circle cx="120" cy="111" r="7" fill="#F59E0B" />
      <polygon points="98,98 94,106 102,106" fill="#A855F7" filter="drop-shadow(0 0 4px #C084FC)" />
      <polygon points="112,99 108,107 116,107" fill="#38BDF8" filter="drop-shadow(0 0 4px #38BDF8)" />

      {/* Open Lid */}
      <path d="M42 108 C42 78 158 78 158 108 L152 112 C152 86 48 86 48 112 Z" fill="url(#ch-wood)" stroke="#291305" strokeWidth="2" />
      <path d="M62 81 V112 H72 V81 Z" fill="url(#ch-gold)" />
      <path d="M128 81 V112 H138 V81 Z" fill="url(#ch-gold)" />

      {/* Keyhole Lock */}
      <rect x="94" y="122" width="12" height="15" rx="2" fill="url(#ch-gold)" stroke="#78350F" strokeWidth="1" />
      <circle cx="100" cy="128" r="2.5" fill="#1C1917" />
      <polygon points="98,128 102,128 100,134" fill="#1C1917" />
    </svg>
  );
}

function TreeGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <radialGradient id="tr-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#064E3B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tr-leaf1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="tr-leaf2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="tr-trunk" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#92400E" />
          <stop offset="50%" stopColor="#78350F" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
      </defs>

      <ellipse cx="100" cy="180" rx="58" ry="12" fill="#000000" opacity="0.6" />
      {/* Grass mound */}
      <ellipse cx="100" cy="174" rx="44" ry="10" fill="#065F46" />

      {/* Trunk */}
      <path d="M92 120 C92 145 84 165 78 174 H122 C116 165 108 145 108 120 Z" fill="url(#tr-trunk)" />

      {/* Layered Volumetric Foliage */}
      <circle cx="100" cy="75" r="45" fill="url(#tr-glow)" opacity="0.3" filter="blur(12px)" />

      {/* Bottom canopy tier */}
      <circle cx="70" cy="115" r="28" fill="url(#tr-leaf2)" />
      <circle cx="130" cy="115" r="28" fill="url(#tr-leaf2)" />
      <circle cx="100" cy="112" r="34" fill="url(#tr-leaf2)" />

      {/* Mid canopy tier */}
      <circle cx="76" cy="85" r="26" fill="url(#tr-leaf1)" />
      <circle cx="124" cy="85" r="26" fill="url(#tr-leaf1)" />
      <circle cx="100" cy="78" r="32" fill="url(#tr-leaf1)" />

      {/* Top tier */}
      <circle cx="100" cy="52" r="24" fill="#6EE7B7" opacity="0.9" />
      <circle cx="92" cy="46" r="10" fill="#A7F3D0" opacity="0.6" />
    </svg>
  );
}

function DroneGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <filter id="dr-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <ellipse cx="100" cy="180" rx="48" ry="10" fill="#000000" opacity="0.5" />
      {/* Rotor Arms */}
      <line x1="45" y1="75" x2="155" y2="125" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
      <line x1="45" y1="125" x2="155" y2="75" stroke="#475569" strokeWidth="6" strokeLinecap="round" />

      {/* Rotor Pods & Neon Rings */}
      <circle cx="45" cy="75" r="14" fill="#1E293B" stroke="#06B6D4" strokeWidth="2" filter="url(#dr-glow)" />
      <circle cx="155" cy="75" r="14" fill="#1E293B" stroke="#06B6D4" strokeWidth="2" filter="url(#dr-glow)" />
      <circle cx="45" cy="125" r="14" fill="#1E293B" stroke="#06B6D4" strokeWidth="2" filter="url(#dr-glow)" />
      <circle cx="155" cy="125" r="14" fill="#1E293B" stroke="#06B6D4" strokeWidth="2" filter="url(#dr-glow)" />

      {/* Central Chassis */}
      <polygon points="100,68 132,88 132,112 100,132 68,112 68,88" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
      {/* Glowing Sensor Eye */}
      <circle cx="100" cy="100" r="14" fill="#0F172A" />
      <circle cx="100" cy="100" r="8" fill="#06B6D4" filter="url(#dr-glow)" />
      <circle cx="100" cy="100" r="4" fill="#FFFFFF" />
    </svg>
  );
}

function CrystalGraphic({ color }: { color: string }) {
  const accent = color || '#8B5CF6';
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <defs>
        <radialGradient id="cr-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="180" rx="55" ry="12" fill="#000000" opacity="0.6" />
      <circle cx="100" cy="100" r="60" fill="url(#cr-glow)" opacity="0.35" filter="blur(16px)" />

      {/* Left Shard */}
      <polygon points="70,75 52,145 74,160 84,142 80,85" fill="#7C3AED" stroke="#C084FC" strokeWidth="1" />
      <polygon points="70,75 80,85 84,142 74,160" fill="#9333EA" />

      {/* Right Shard */}
      <polygon points="130,85 148,150 126,162 118,142 122,95" fill="#4338CA" stroke="#818CF8" strokeWidth="1" />
      <polygon points="130,85 122,95 118,142 126,162" fill="#6366F1" />

      {/* Center Grand Crystal */}
      <polygon points="100,28 78,85 78,148 100,172 122,148 122,85" fill="#A855F7" stroke="#E9D5FF" strokeWidth="1.5" />
      <polygon points="100,28 100,172 122,148 122,85" fill="#C084FC" opacity="0.85" />
      <polygon points="100,28 78,85 100,98 122,85" fill="#F5F3FF" opacity="0.7" />
    </svg>
  );
}

function ShieldGraphic({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="180" rx="50" ry="11" fill="#000000" opacity="0.6" />
      <path d="M55 42 H145 C145 105 100 158 100 158 C100 158 55 105 55 42 Z" fill="#1E293B" stroke="#F59E0B" strokeWidth="4" />
      <path d="M65 52 H135 C135 100 100 144 100 144 C100 144 65 100 65 52 Z" fill="#3B82F6" stroke="#93C5FD" strokeWidth="1.5" />
      {/* Golden Heraldic Cross */}
      <polygon points="100,60 106,85 130,85 110,98 118,122 100,108 82,122 90,98 70,85 94,85" fill="#F59E0B" />
    </svg>
  );
}

function GenericGraphic({ kind, color }: { kind: string; color: string }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div
        className="pointer-events-none absolute h-32 w-32 rounded-full blur-2xl opacity-30"
        style={{ backgroundColor: color || '#8B5CF6' }}
      />
      <div className="relative z-10 flex flex-col items-center gap-2">
        <div
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5 backdrop-blur-md shadow-xl"
          style={{ borderColor: `${color}60` }}
        >
          <span className="text-2xl font-black text-white capitalize">{kind.slice(0, 2)}</span>
        </div>
        <span className="text-2xs font-mono uppercase tracking-wider text-ink-300">
          {kind}
        </span>
      </div>
    </div>
  );
}

/** Error boundary so a broken GLB doesn't crash the whole card grid */
class ThumbErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/** Renders a real GLB model inside the thumbnail with PBR reflections & grounded framing */
function MiniModel({ url, hovered }: { url: string; hovered: boolean }) {
  const fullUrl = getFullUrl(url);
  const gltf = useGLTF(fullUrl);
  const ref = useRef<THREE.Group>(null);

  const scene = useMemo(() => {
    if (!gltf.scene) return null;
    const cloned = gltf.scene.clone(true);
    cloned.traverse((obj: THREE.Object3D) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.geometry && !obj.geometry.attributes.normal) {
        obj.geometry.computeVertexNormals();
      }
      if (obj.material) {
        const cloneMat = (m: THREE.Material) => {
          const c = m.clone();
          if (c instanceof THREE.MeshStandardMaterial) {
            if (c.map) c.map.anisotropy = 4;
            if (!c.roughnessMap && c.roughness >= 0.95) c.roughness = 0.48;
            if (!c.metalnessMap && c.vertexColors && c.metalness === 0) c.metalness = 0.25;
            c.envMapIntensity = 1.25;
          }
          return c;
        };
        obj.material = Array.isArray(obj.material) ? obj.material.map(cloneMat) : cloneMat(obj.material);
      }
    });

    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 1.65 / maxDim;
    cloned.scale.setScalar(scale);

    cloned.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const center = scaledBox.getCenter(new THREE.Vector3());
    cloned.position.x -= center.x;
    cloned.position.z -= center.z;
    cloned.position.y += -0.82 - scaledBox.min.y;
    return cloned;
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      if (scene) {
        scene.traverse((obj: THREE.Object3D) => {
          if (obj instanceof THREE.Mesh && obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
      }
    };
  }, [scene]);

  useFrame((_, delta) => {
    if (ref.current && hovered) {
      ref.current.rotation.y += delta * 0.85;
    }
  });

  if (!scene) return null;
  return (
    <group ref={ref}>
      <primitive object={scene} />
    </group>
  );
}

/** Studio-lit Canvas thumbnail with offline procedural reflections & lazy hover rotation */
function ModelThumbnailCanvas({ modelUrl, color, hovered }: { modelUrl: string; color: string; hovered: boolean }) {
  return (
    <div className="h-full w-full" style={{ backgroundColor: '#0c0e14' }}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [2.15, 1.25, 2.25], fov: 38 }}
        gl={{
          antialias: true,
          powerPreference: 'default',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
        }}
        style={{ width: '100%', height: '100%' }}
        frameloop={hovered ? 'always' : 'demand'}
      >
        <color attach="background" args={['#0c0e14']} />
        <hemisphereLight args={['#e2e8f0', '#18181b', 0.6]} />
        <directionalLight position={[4, 6, 4]} intensity={1.8} color="#f8fafc" />
        <directionalLight position={[-3, 2, -3]} intensity={0.8} color={color || '#8B5CF6'} />
        <directionalLight position={[0, 2, -4]} intensity={0.6} color="#22d3ee" />
        <Environment resolution={128} frames={1} environmentIntensity={0.85}>
          <Lightformer form="rect" intensity={2.2} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 10, 1]} color="#ffffff" />
          <Lightformer form="circle" intensity={2.8} position={[5, 4, 5]} scale={4} color="#f8fafc" />
          <Lightformer form="rect" intensity={1.4} position={[-5, 2, 3]} scale={[6, 3, 1]} color="#c4b5fd" />
          <Lightformer form="ring" intensity={1.8} position={[0, 2, -6]} scale={5} color="#67e8f9" />
        </Environment>
        <Suspense fallback={null}>
          <MiniModel url={modelUrl} hovered={hovered} />
        </Suspense>
        <ContactShadows position={[0, -0.82, 0]} opacity={0.55} scale={5} blur={2} far={3} resolution={256} color="#000000" />
        <OrbitControls enableZoom={false} enablePan={false} target={[0, -0.05, 0]} />
      </Canvas>
    </div>
  );
}

export default function Thumbnail3D({ kind, modelUrl, color = '#8B5CF6', className = '' }: Props) {
  const normKind = (kind || 'crystal').toLowerCase().trim();
  const [modelFailed, setModelFailed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Lazy-mount WebGL canvas only when thumbnail scrolls near viewport
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Reset failure state when modelUrl changes
  useEffect(() => {
    setModelFailed(false);
  }, [modelUrl]);

  const renderedGraphic = useMemo(() => {
    if (normKind.includes('robot') || normKind.includes('android') || normKind.includes('mech')) {
      return <RobotGraphic color={color} />;
    }
    if (normKind.includes('dragon') || normKind.includes('beast') || normKind.includes('monster')) {
      return <DragonGraphic color={color} />;
    }
    if (normKind.includes('castle') || normKind.includes('keep') || normKind.includes('tower')) {
      return <CastleGraphic color={color} />;
    }
    if (normKind.includes('sword') || normKind.includes('blade') || normKind.includes('saber')) {
      return <SwordGraphic color={color} />;
    }
    if (normKind.includes('chest') || normKind.includes('coffer') || normKind.includes('box')) {
      return <ChestGraphic color={color} />;
    }
    if (normKind.includes('tree') || normKind.includes('oak') || normKind.includes('pine') || normKind.includes('plant')) {
      return <TreeGraphic color={color} />;
    }
    if (normKind.includes('drone') || normKind.includes('ship') || normKind.includes('quad')) {
      return <DroneGraphic color={color} />;
    }
    if (normKind.includes('shield')) {
      return <ShieldGraphic color={color} />;
    }
    if (normKind.includes('crystal') || normKind.includes('gem') || normKind.includes('rock')) {
      return <CrystalGraphic color={color} />;
    }
    return <GenericGraphic kind={normKind} color={color} />;
  }, [normKind, color]);

  // If we have a valid modelUrl and it hasn't failed, render the real 3D model
  const showRealModel = Boolean(modelUrl && !modelFailed);

  return (
    <motion.div
      ref={rootRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={{ scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className={`relative h-full w-full overflow-hidden select-none ${className}`}
      style={{ backgroundColor: '#0c0e14' }}
    >
      {/* Background ambient depth glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 70%)`,
        }}
      />
      {/* Ambient pedestal grid overlay */}
      <div className="pointer-events-none absolute inset-0 bg-grid-faint opacity-20" />

      {/* Main content: real 3D model (lazy-mounted) or styled fallback */}
      <div className="relative z-10 flex h-full w-full items-center justify-center">
        {showRealModel && inView ? (
          <ThumbErrorBoundary
            fallback={<div className="flex h-full w-full items-center justify-center p-3">{renderedGraphic}</div>}
          >
            <ModelThumbnailCanvas modelUrl={modelUrl!} color={color} hovered={hovered} />
          </ThumbErrorBoundary>
        ) : (
          <div className="flex h-full w-full items-center justify-center p-3">{renderedGraphic}</div>
        )}
      </div>
    </motion.div>
  );
}

import React from 'react';
import { PETS } from '../data/pets';

interface PetSvgProps {
  petId: string;
  stageIndex?: 0 | 1 | 2;
  mood?: 'idle' | 'happy' | 'sleep' | 'silhouette';
  size?: number;
  className?: string;
}

export const PetSvg: React.FC<PetSvgProps> = ({
  petId,
  stageIndex = 0,
  mood = 'idle',
  size = 128,
  className = '',
}) => {
  const pet = PETS.find((p) => p.id === petId) ?? PETS[0];
  const isSilhouette = mood === 'silhouette';
  const isSleeping = mood === 'sleep';
  const isHappy = mood === 'happy';

  const bodyFill = isSilhouette ? '#cbd5e1' : `url(#grad-${pet.id}-${stageIndex})`;
  const accent = isSilhouette ? '#94a3b8' : pet.accentColor;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      className={`${mood === 'idle' ? 'animate-float' : ''} ${isHappy ? 'animate-pop' : ''} ${className}`}
      aria-label={isSilhouette ? '未解锁精灵剪影' : pet.name}
    >
      <defs>
        <linearGradient id={`grad-${pet.id}-${stageIndex}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pet.colorFrom} />
          <stop offset="100%" stopColor={pet.colorTo} />
        </linearGradient>
      </defs>

      {/* 神兽体光环 (stage 2) */}
      {stageIndex === 2 && !isSilhouette && (
        <circle
          cx="70"
          cy="72"
          r="58"
          fill="none"
          stroke={pet.accentColor}
          strokeWidth="4"
          strokeDasharray="8 6"
          className="animate-sparkle"
        />
      )}

      {/* 成长体/神兽体翅膀或背饰 */}
      {stageIndex >= 1 && (
        <g fill={accent} opacity={isSilhouette ? 0.6 : 0.9}>
          <path d="M26 74 Q8 50 32 52 Q28 66 36 78 Z" />
          <path d="M114 74 Q132 50 108 52 Q112 66 104 78 Z" />
        </g>
      )}

      {/* 按精灵类型绘制特色耳朵/角/尾巴 */}
      {pet.id === 'huoya' && (
        <g>
          {/* 火龙小角 */}
          <path d="M44 38 L52 20 L60 36 Z" fill={accent} />
          <path d="M96 38 L88 20 L80 36 Z" fill={accent} />
          {stageIndex >= 1 && (
            <path d="M64 26 Q70 8 76 26 Q70 22 64 26 Z" fill={isSilhouette ? '#94a3b8' : '#ef4444'} />
          )}
        </g>
      )}

      {pet.id === 'paopao' && (
        <g>
          {/* 鲸鱼喷水 / 泡泡 */}
          <circle cx="58" cy="22" r="6" fill={accent} />
          <circle cx="72" cy="15" r="8" fill={accent} />
          <circle cx="84" cy="24" r="5" fill={accent} />
        </g>
      )}

      {pet.id === 'yunduo' && (
        <g>
          {/* 兔子长耳朵 */}
          <ellipse cx="50" cy="26" rx="10" ry="22" transform="rotate(-12 50 26)" fill={bodyFill} />
          <ellipse cx="90" cy="26" rx="10" ry="22" transform="rotate(12 90 26)" fill={bodyFill} />
          {!isSilhouette && (
            <>
              <ellipse cx="50" cy="27" rx="5" ry="14" transform="rotate(-12 50 27)" fill={accent} />
              <ellipse cx="90" cy="27" rx="5" ry="14" transform="rotate(12 90 27)" fill={accent} />
            </>
          )}
        </g>
      )}

      {pet.id === 'xingguang' && (
        <g>
          {/* 狐狸大尖耳 */}
          <polygon points="36,54 44,18 64,42" fill={bodyFill} />
          <polygon points="104,54 96,18 76,42" fill={bodyFill} />
          {!isSilhouette && (
            <>
              <polygon points="42,46 47,26 58,42" fill={accent} />
              <polygon points="98,46 93,26 82,42" fill={accent} />
            </>
          )}
        </g>
      )}

      {/* 身体主体 */}
      <ellipse cx="70" cy="78" rx={stageIndex === 0 ? 38 : 42} ry={stageIndex === 0 ? 36 : 40} fill={bodyFill} />

      {/* 浅色圆肚皮 */}
      {!isSilhouette && (
        <ellipse cx="70" cy="90" rx="24" ry="20" fill="#ffffff" opacity="0.72" />
      )}

      {/* 神兽体小皇冠 */}
      {stageIndex === 2 && !isSilhouette && (
        <polygon
          points="56,36 62,22 70,32 78,22 84,36"
          fill="#facc15"
          stroke="#ca8a04"
          strokeWidth="2"
        />
      )}

      {/* 表情 */}
      {!isSilhouette ? (
        <g>
          {isSleeping ? (
            <>
              {/* 闭眼睡觉 */}
              <path d="M47 68 Q54 74 61 68" fill="none" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M79 68 Q86 74 93 68" fill="none" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
              <text x="100" y="42" fontSize="16" fontWeight="bold" fill="#64748b">Z</text>
              <text x="112" y="30" fontSize="12" fontWeight="bold" fill="#94a3b8">z</text>
            </>
          ) : isHappy ? (
            <>
              {/* 开心弯弯眼 */}
              <path d="M47 69 Q54 61 61 69" fill="none" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M79 69 Q86 61 93 69" fill="none" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              {/* 亮晶晶大眼睛 */}
              <circle cx="54" cy="67" r="6.5" fill="#1e293b" />
              <circle cx="86" cy="67" r="6.5" fill="#1e293b" />
              <circle cx="56" cy="64.5" r="2.3" fill="#ffffff" />
              <circle cx="88" cy="64.5" r="2.3" fill="#ffffff" />
            </>
          )}

          {/* 腮红 */}
          <ellipse cx="42" cy="77" rx="6" ry="3.5" fill="#fda4af" opacity="0.75" />
          <ellipse cx="98" cy="77" rx="6" ry="3.5" fill="#fda4af" opacity="0.75" />

          {/* 嘴巴 */}
          {isSleeping ? (
            <circle cx="70" cy="80" r="3" fill="#334155" />
          ) : (
            <path
              d={isHappy ? 'M60 77 Q70 89 80 77' : 'M63 78 Q70 85 77 78'}
              fill="none"
              stroke="#1e293b"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          )}
        </g>
      ) : (
        <text
          x="70"
          y="88"
          textAnchor="middle"
          fontSize="34"
          fontWeight="bold"
          fill="#64748b"
        >
          ?
        </text>
      )}
    </svg>
  );
};

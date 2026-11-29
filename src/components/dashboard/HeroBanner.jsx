import React from 'react';
import { UploadCloud, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function HeroBanner() {
  const navigate = useNavigate();

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#141C34] to-[#0D152A] border border-border-subtle p-7 shadow-card">
      {/* Background Decorative Mesh Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-10 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left Content */}
        <div className="space-y-3 max-w-xl">
          <h2 className="text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-indigo-200 tracking-tight">
            Welcome to Word Count Analytics
          </h2>
          <p className="text-sm text-text-secondary leading-relaxed">
            Monitor your distributed data processing workloads and explore word-frequency insights.
          </p>

          <div className="flex items-center space-x-3 pt-2">
            <button
              onClick={() => navigate('/processing')}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs shadow-glow-purple transition-all duration-200"
            >
              <UploadCloud size={16} />
              <span>Upload New Dataset</span>
            </button>
            <button
              onClick={() => navigate('/history')}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-card border border-border-subtle hover:bg-card-hover hover:border-white/20 text-text-secondary hover:text-white font-medium text-xs transition-colors"
            >
              <Clock size={16} />
              <span>View Processing History</span>
            </button>
          </div>
        </div>

        {/* Right Graphic: Exact Cyber Neon Mascot & Server Racks Illustration */}
        <div className="shrink-0 flex items-center justify-center pr-2">
          <svg width="240" height="110" viewBox="0 0 240 110" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="neonCyanElephant" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#C084FC" />
              </linearGradient>
              <filter id="glowFilter" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Glowing Neon Outline of Hadoop Elephant Mascot */}
            <g filter="url(#glowFilter)">
              {/* Elephant Body & Head */}
              <path
                d="M 32,58 C 26,38 42,22 62,22 C 82,22 88,32 94,48 C 98,38 108,40 112,50 C 115,58 112,74 102,84 C 88,94 48,94 35,74 Z"
                stroke="url(#neonCyanElephant)"
                strokeWidth="2.5"
                fill="none"
              />
              {/* Trunk */}
              <path
                d="M 42,52 C 34,60 30,70 31,80 C 33,86 38,84 39,76"
                stroke="url(#neonCyanElephant)"
                strokeWidth="2.2"
                fill="none"
              />
              {/* Eye */}
              <circle cx="58" cy="38" r="3" fill="#38BDF8" />
              {/* Ear */}
              <path
                d="M 75,30 C 88,30 92,54 78,60"
                stroke="url(#neonCyanElephant)"
                strokeWidth="2"
                fill="none"
              />
              {/* Legs */}
              <path d="M 52,86 L 50,96" stroke="url(#neonCyanElephant)" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 66,88 L 65,97" stroke="url(#neonCyanElephant)" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 88,86 L 89,96" stroke="url(#neonCyanElephant)" strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* Glowing Server Racks Unit */}
            <g transform="translate(150, 14)">
              <rect x="0" y="0" width="75" height="85" rx="7" fill="#0D1527" stroke="#6366F1" strokeWidth="1.8" />

              {/* Shelf 1 */}
              <rect x="6" y="8" width="63" height="19" rx="3.5" fill="#131F38" stroke="#334155" strokeWidth="1" />
              <circle cx="15" cy="17.5" r="2.5" fill="#22C55E" />
              <line x1="24" y1="17.5" x2="60" y2="17.5" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="4 2" />

              {/* Shelf 2 */}
              <rect x="6" y="33" width="63" height="19" rx="3.5" fill="#131F38" stroke="#334155" strokeWidth="1" />
              <circle cx="15" cy="42.5" r="2.5" fill="#818CF8" />
              <line x1="24" y1="42.5" x2="60" y2="42.5" stroke="#818CF8" strokeWidth="2.5" strokeDasharray="4 2" />

              {/* Shelf 3 */}
              <rect x="6" y="58" width="63" height="19" rx="3.5" fill="#131F38" stroke="#334155" strokeWidth="1" />
              <circle cx="15" cy="67.5" r="2.5" fill="#22D3EE" />
              <line x1="24" y1="67.5" x2="60" y2="67.5" stroke="#22D3EE" strokeWidth="2.5" strokeDasharray="4 2" />
            </g>

            {/* Connecting Neon Data Packets */}
            <path
              d="M 112,58 C 124,63 134,54 148,48"
              stroke="#818CF8"
              strokeWidth="2"
              strokeDasharray="4 3"
              opacity="0.9"
            />
            <circle cx="130" cy="56" r="2" fill="#22D3EE" />
          </svg>
        </div>
      </div>
    </div>
  );
}

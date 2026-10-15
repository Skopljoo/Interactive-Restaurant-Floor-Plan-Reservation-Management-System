import React, { useState, useRef, useEffect } from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import { Terminal, CornerDownLeft } from 'lucide-react';

export const StudioCommandLine: React.FC = () => {
  const { commandHistory, executeCadCommand, abortActiveTool } = useFloorPlanStore();
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [commandHistory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    executeCadCommand(inputValue);
    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      abortActiveTool();
      setInputValue('');
      inputRef.current?.blur();
    }
  };

  const recentLogs = commandHistory.slice(-3);

  return (
    <div className="absolute bottom-2 left-6 right-6 max-w-4xl mx-auto z-30 pointer-events-auto shadow-2xl">
      <div className="bg-[#18181bcc] backdrop-blur-md border border-[#27272a] rounded-xl overflow-hidden font-mono text-xs text-[#cccccc]">
        {/* Command Log Stream */}
        <div
          ref={logContainerRef}
          className="max-h-16 overflow-y-auto px-3 py-1.5 space-y-0.5 border-b border-[#27272a]/70 text-[11px]"
        >
          {recentLogs.map((log) => (
            <div
              key={log.id}
              className={`leading-tight flex items-baseline gap-2 ${
                log.type === 'error'
                  ? 'text-red-400 font-bold'
                  : log.type === 'prompt'
                  ? 'text-amber-300 font-bold'
                  : log.type === 'command'
                  ? 'text-sky-300'
                  : 'text-slate-300'
              }`}
            >
              <span className="text-[9px] text-[#71717a] select-none">
                {log.timestamp || 'STUDIO'}
              </span>
              <span>{log.text}</span>
            </div>
          ))}
        </div>

        {/* Console Input Prompt */}
        <form onSubmit={handleSubmit} className="flex items-center px-3 py-1.5 gap-2 bg-[#202024]/90">
          <Terminal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="text-slate-400 font-bold select-none text-[11px]">Studio Komanda:</span>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Prečica (W: zid, T: stol, LIVE: live mod, EDIT: editor, ESC: prekid)..."
            className="flex-1 bg-transparent text-white font-mono text-xs outline-none placeholder:text-slate-500"
          />
          {inputValue && (
            <button
              type="submit"
              className="px-2 py-0.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-[10px] font-bold flex items-center gap-1"
            >
              <CornerDownLeft className="w-3 h-3" />
              <span>Enter</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';

export default function SelectDropdown({ value, options, onChange, className = '', buttonClassName = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const current = options.find(o => o.value === value);

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-sm ${buttonClassName}`}
      >
        <span className="min-w-0 truncate">
          {current?.badgeClass
            ? <span className={`inline-block px-2 py-0.5 rounded-lg text-xs font-bold ${current.badgeClass}`}>{current.label}</span>
            : (current?.label ?? value)}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute z-40 mt-1 left-0 w-full min-w-[200px] bg-white border border-slate-200 rounded-xl shadow-lg py-1 overflow-hidden"
          >
            {options.map(o => (
              <li key={o.value}>
                <button
                  type="button"
                  onClick={() => { onChange(o.value); setOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between gap-2 transition-colors ${
                    o.value === value
                      ? 'bg-tusur-lightBlue/10 text-tusur-blue font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="min-w-0 truncate">
                    {o.badgeClass
                      ? <span className={`inline-block px-2 py-0.5 rounded-lg text-xs font-bold ${o.badgeClass}`}>{o.label}</span>
                      : o.label}
                  </span>
                  {o.value === value && <Check className="w-4 h-4 flex-shrink-0" />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
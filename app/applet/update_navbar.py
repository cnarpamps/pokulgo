with open('src/components/Navbar.tsx', 'r', encoding='utf-8') as f:
    nb = f.read()

# Make sure Palette is imported
if 'Palette' not in nb:
    nb = nb.replace('import {\n  LogOut,', 'import {\n  LogOut,\n  Palette,')

# Add themeMenuOpen state & ref if not present
if 'themeMenuOpen' not in nb:
    nb = nb.replace(
        '  const [searchFocused, setSearchFocused] = useState(false);',
        '  const [searchFocused, setSearchFocused] = useState(false);\n  const [themeMenuOpen, setThemeMenuOpen] = useState(false);'
    )
    nb = nb.replace(
        '  const searchRef = useRef<HTMLDivElement>(null);',
        '  const searchRef = useRef<HTMLDivElement>(null);\n  const themeMenuRef = useRef<HTMLDivElement>(null);'
    )
    nb = nb.replace(
        '      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {\n        setSearchFocused(false);\n      }',
        '      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {\n        setSearchFocused(false);\n      }\n      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {\n        setThemeMenuOpen(false);\n      }'
    )
    nb = nb.replace(
        '        setSearchFocused(false);',
        '        setSearchFocused(false);\n        setThemeMenuOpen(false);'
    )

palette_dropdown_block = '''            {/* Theme Palette Dropdown Button & Menu */}
            <div className="relative" ref={themeMenuRef}>
              <button
                type="button"
                onClick={() => setThemeMenuOpen((prev) => !prev)}
                aria-label="Tema ve Mod Paleti"
                aria-expanded={themeMenuOpen}
                title="Tema & Mod Paleti (Açık/Koyu, Kış, Yılbaşı, Yarış)"
                className="inline-flex w-8 h-8 sm:w-9 sm:h-9 rounded-full items-center justify-center cursor-pointer transition-colors shrink-0 bg-[#0D84FF] text-white hover:bg-[#006EE6] shadow-md"
              >
                <Palette className="w-4 h-4" />
              </button>

              {themeMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-64 rounded-3xl border bg-white dark:bg-[#151F32] border-slate-200 dark:border-[#26354E] shadow-2xl p-3 z-50 space-y-2">
                  <div className="px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#26354E] flex items-center justify-between">
                    <span>Tema &amp; Mod Paleti</span>
                    <Sparkles className="w-3.5 h-3.5 text-[#0D84FF]" />
                  </div>

                  <div className="space-y-1">
                    {/* Dark/Light Mode */}
                    <button
                      type="button"
                      onClick={onToggleDarkMode}
                      className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white"
                    >
                      <span className="inline-flex items-center gap-2">
                        {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#0D84FF]" />}
                        <span>{isDarkMode ? 'Açık Mod' : 'Koyu Mod'}</span>
                      </span>
                      <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                        {isDarkMode ? 'Koyu' : 'Açık'}
                      </span>
                    </button>

                    {/* Winter Mode */}
                    {onToggleWinterMode && (
                      <button
                        type="button"
                        onClick={onToggleWinterMode}
                        className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          isWinterMode
                            ? 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border border-sky-300 dark:border-[#0D84FF]'
                            : 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Snowflake className="w-3.5 h-3.5 text-[#0D84FF]" />
                          <span>Kış Teması</span>
                        </span>
                        <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                          {isWinterMode ? 'Açık' : 'Kapalı'}
                        </span>
                      </button>
                    )}

                    {/* New Year Mode */}
                    {onToggleNewYearMode && (
                      <button
                        type="button"
                        onClick={onToggleNewYearMode}
                        className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          isNewYearMode
                            ? 'bg-red-600 text-white border border-emerald-500'
                            : 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Gift className={`w-3.5 h-3.5 ${isNewYearMode ? 'text-white' : 'text-red-600 dark:text-emerald-400'}`} />
                          <span>Yılbaşı Modu</span>
                        </span>
                        <span className={`text-[11px] font-bold ${isNewYearMode ? 'text-emerald-200' : 'text-emerald-700 dark:text-emerald-300'}`}>
                          {isNewYearMode ? 'Açık' : 'Kapalı'}
                        </span>
                      </button>
                    )}

                    {/* Racing Mode */}
                    {onToggleRacingMode && (
                      <button
                        type="button"
                        onClick={onToggleRacingMode}
                        className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          isRacingMode
                            ? 'bg-red-600 text-white border border-red-400'
                            : 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Zap className={`w-3.5 h-3.5 ${isRacingMode ? 'text-white' : 'text-red-600 dark:text-red-400'}`} />
                          <span>Yarış Modu (Redline)</span>
                        </span>
                        <span className={`text-[11px] font-bold ${isRacingMode ? 'text-red-200' : 'text-red-600 dark:text-red-400'}`}>
                          {isRacingMode ? 'Açık' : 'Kapalı'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>'''

# Replace from themeMenuRef or Dark Mode Toggle down to PWA Install Button
if 'Theme Palette Dropdown Button' in nb:
    # already updated, let's clean and re-replace
    pass

start_marker = nb.find('{/* Dark Mode Toggle */}')
if start_marker == -1:
    start_marker = nb.find('{/* Theme Palette Dropdown Button & Menu */}')

end_marker = nb.find('{/* PWA Install Button */}')

if start_marker != -1 and end_marker != -1:
    nb = nb[:start_marker] + palette_dropdown_block + '\n\n            ' + nb[end_marker:]

with open('src/components/Navbar.tsx', 'w', encoding='utf-8') as f:
    f.write(nb)

print('Navbar.tsx successfully updated via Python script!')

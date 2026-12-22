import React from 'react';
import { ArrowRight, ChevronLeft, HelpCircle, X } from 'lucide-react';
import type { NavCategory } from '../data/navCategories';
import type { AppTab } from './HomePage';

interface CategoryHubScreenProps {
  category: NavCategory;
  allCategories: NavCategory[];
  activeTab: AppTab;
  onSwitchCategory: (categoryId: string) => void;
  onSelectTab: (tab: AppTab) => void;
  onClose: () => void;
}

export const CategoryHubScreen: React.FC<CategoryHubScreenProps> = ({
  category,
  allCategories,
  activeTab,
  onSwitchCategory,
  onSelectTab,
  onClose,
}) => {
  const ActiveCatIcon = category.icon;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-6">
      {/* Screen Header */}
      <section className="rounded-[30px] soft-glass-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`w-14 h-14 rounded-3xl ${category.accentGradient} text-white flex items-center justify-center shadow-md shrink-0`}
            >
              <ActiveCatIcon className="w-7 h-7" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="font-bold text-[#0D84FF] dark:text-sky-400 uppercase tracking-wider">
                  Kategori Ekranı
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{category.items.length} Modül</span>
              </div>
              <h1 className="hyper-title text-2xl sm:text-[30px] text-slate-900 dark:text-white leading-tight">
                {category.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                {category.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Geri Dön</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kategori ekranını kapat"
              className="w-9 h-9 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Switcher Tabs inside the Screen */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 border-t border-slate-200 dark:border-[#1F2A3E]">
          {allCategories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = cat.id === category.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSwitchCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border transition-all ${
                  isSelected
                    ? `${cat.accentGradient} text-white border-transparent shadow-md`
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Module Selection Grid */}
      <section aria-label={`${category.title} modülleri`} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {category.items.map((item) => {
          const ItemIcon = item.icon;
          const isCurrent = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`group rounded-[28px] p-5 sm:p-6 text-left flex items-start justify-between gap-4 border transition-all cursor-pointer hover:-translate-y-0.5 ${
                isCurrent
                  ? 'bg-[#0D84FF] text-white border-[#0D84FF] shadow-lg'
                  : 'soft-glass-card hover:border-[#0D84FF] dark:hover:border-sky-400'
              }`}
            >
              <div className="flex items-start gap-4 min-w-0">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${item.iconTint}`}
                >
                  <ItemIcon className="w-6 h-6" />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h2
                      className={`text-base sm:text-lg font-extrabold leading-snug ${
                        isCurrent
                          ? 'text-[#0D84FF] dark:text-sky-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.label}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    {item.description}
                  </p>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 pt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D84FF]" />
                      <span>Şu an açık ekran</span>
                    </span>
                  )}
                </div>
              </div>

              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border transition-all group-hover:translate-x-0.5 ${
                  isCurrent
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'soft-glass-sub text-slate-500 dark:text-slate-300 group-hover:bg-[#0D84FF] group-hover:border-[#0D84FF] group-hover:text-white'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Helpful Footer Strip */}
      <div className="rounded-3xl soft-glass-card px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          İstediğin araca dokunarak hemen o ekrana geçebilir veya SSS sayfasından kullanım yanıtlarını inceleyebilirsin.
        </span>
        <button
          type="button"
          onClick={() => onSelectTab('faq')}
          className="px-4 py-2 rounded-full soft-glass-sub hover:bg-sky-100 dark:hover:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Sıkça Sorulan Sorular (SSS)</span>
        </button>
      </div>
    </div>
  );
};

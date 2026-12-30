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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Soft Glass Category Header */}
      <section className="rounded-[32px] soft-glass-card border p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`w-14 h-14 rounded-full ${category.accentGradient} text-white flex items-center justify-center shrink-0`}
            >
              <ActiveCatIcon className="w-7 h-7" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#415572] dark:text-[#B4C8E6]">
                <span className="text-[#0B69E3] dark:text-[#82BFFF] uppercase tracking-wider">
                  Kategori
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{category.items.length} Modül</span>
              </div>
              <h1 className="hyper-title text-2xl sm:text-[30px] text-[#0F1E36] dark:text-[#EAF2FF] leading-tight">
                {category.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#415572] dark:text-[#B4C8E6] font-medium">
                {category.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-full hyper-pill-btn hyper-capsule-glass hover:border-[#0B69E3]/45 text-[#0F1E36] dark:text-[#EAF2FF] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Geri Dön</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kategori ekranını kapat"
              className="w-10 h-10 rounded-full soft-glass-sub border hover:bg-white/60 dark:hover:bg-white/15 text-[#415572] dark:text-[#B4C8E6] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Soft Glass Frosted Segmented Category Switcher */}
        <div className="pt-3 border-t border-white/60 dark:border-white/15">
          <div className="hyper-capsule-track w-full overflow-x-auto no-scrollbar">
            {allCategories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = cat.id === category.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-active={isSelected}
                  onClick={() => onSwitchCategory(cat.id)}
                  className={`hyper-capsule-btn px-4 h-9 text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                      : 'bg-transparent text-[#415572] dark:text-[#B4C8E6] hover:bg-white/55 dark:hover:bg-white/10 hover:text-[#0F1E36] dark:hover:text-[#EAF2FF]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Soft Glass Module Selection Grid */}
      <section aria-label={`${category.title} modülleri`} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {category.items.map((item) => {
          const ItemIcon = item.icon;
          const isCurrent = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`group rounded-[26px] transition-all p-5 sm:p-6 text-left flex items-start justify-between gap-4 cursor-pointer ${
                isCurrent
                  ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
                  : 'soft-glass-card border hover:border-[#0B69E3]/40 dark:hover:border-[#82BFFF]/40'
              }`}
            >
              <div className="flex items-start gap-4 min-w-0">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${item.iconTint}`}
                >
                  <ItemIcon className="w-6 h-6" />
                </div>

                <div className="min-w-0 space-y-1">
                  <h2
                    className={`text-base sm:text-lg font-extrabold leading-snug ${
                      isCurrent
                        ? 'text-[#041E49] dark:text-[#D3E3FD]'
                        : 'text-[#0F1E36] dark:text-[#EAF2FF]'
                    }`}
                  >
                    {item.label}
                  </h2>
                  <p
                    className={`text-xs sm:text-sm font-medium leading-relaxed ${
                      isCurrent
                        ? 'text-[#0842A0] dark:text-[#D3E3FD]'
                        : 'text-[#415572] dark:text-[#B4C8E6]'
                    }`}
                  >
                    {item.description}
                  </p>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0B69E3] dark:text-[#82BFFF] pt-0.5">
                      <span className="w-2 h-2 rounded-full bg-[#0B69E3] dark:bg-[#82BFFF]" />
                      <span>Açık ekran</span>
                    </span>
                  )}
                </div>
              </div>

              <span
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isCurrent
                    ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                    : 'hyper-capsule-glass text-[#415572] dark:text-[#B4C8E6] group-hover:bg-[#0B69E3] group-hover:text-white dark:group-hover:bg-[#82BFFF] dark:group-hover:text-[#06285A]'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Helpful Capsule Glass Footer Strip */}
      <div className="rounded-full hyper-capsule-glass px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#415572] dark:text-[#B4C8E6]">
          İstediğin araca dokunarak hemen o ekrana geçebilir veya SSS sayfasından kullanım yanıtlarını inceleyebilirsin.
        </span>
        <button
          type="button"
          onClick={() => onSelectTab('faq')}
          className="px-4 h-9 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-[#0F1E36] dark:text-[#EAF2FF] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#0B69E3] dark:text-[#82BFFF]" />
          <span>SSS</span>
        </button>
      </div>
    </div>
  );
};

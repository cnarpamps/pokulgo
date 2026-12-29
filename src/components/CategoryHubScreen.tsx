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
      {/* Material 3 Expressive Category Header */}
      <section className="rounded-[32px] bg-[#EBF0F7] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`w-14 h-14 m3-poly-12 ${category.accentGradient} text-white flex items-center justify-center shrink-0`}
            >
              <ActiveCatIcon className="w-7 h-7" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#44474F] dark:text-[#C4C6D0]">
                <span className="text-[#0B57D0] dark:text-[#A8C7FA] uppercase tracking-wider">
                  Kategori
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{category.items.length} Modül</span>
              </div>
              <h1 className="hyper-title text-2xl sm:text-[30px] text-[#191C22] dark:text-[#E1E2EA] leading-tight">
                {category.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#44474F] dark:text-[#C4C6D0] font-medium">
                {category.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-full m3e-pill-action bg-[#FFFFFF] dark:bg-[#272A33] hover:bg-[#D3E3FD] dark:hover:bg-[#0842A0] text-[#191C22] dark:text-[#E1E2EA] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Geri Dön</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kategori ekranını kapat"
              className="w-10 h-10 m3-poly bg-[#FFFFFF] dark:bg-[#272A33] hover:bg-[#D3E3FD] dark:hover:bg-[#0842A0] text-[#44474F] dark:text-[#C4C6D0] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* M3 Expressive Connected Category Switcher Group */}
        <div className="m3e-group w-full overflow-x-auto no-scrollbar pt-3 border-t border-[#C4C6D0] dark:border-[#44474F]">
          {allCategories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = cat.id === category.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-active={isSelected}
                onClick={() => onSwitchCategory(cat.id)}
                className={`m3e-group-btn px-4 h-10 text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]'
                    : 'bg-[#FFFFFF] dark:bg-[#272A33] text-[#44474F] dark:text-[#C4C6D0] hover:bg-[#D3E3FD] dark:hover:bg-[#0842A0] hover:text-[#041E49] dark:hover:text-[#D3E3FD]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* M3 Expressive Module Selection Grid */}
      <section aria-label={`${category.title} modülleri`} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {category.items.map((item, idx) => {
          const ItemIcon = item.icon;
          const isCurrent = activeTab === item.id;
          const polyClass = idx % 3 === 0 ? 'm3-poly-12' : idx % 3 === 1 ? 'm3-poly' : 'm3-poly-7';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`group m3e-squircle-tile p-5 sm:p-6 text-left flex items-start justify-between gap-4 cursor-pointer ${
                isCurrent
                  ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
                  : 'bg-[#FFFFFF] dark:bg-[#1C2028] hover:bg-[#EBF0F7] dark:hover:bg-[#272A33] border border-[#C4C6D0] dark:border-[#44474F]'
              }`}
            >
              <div className="flex items-start gap-4 min-w-0">
                <div
                  className={`w-12 h-12 ${polyClass} flex items-center justify-center shrink-0 ${item.iconTint}`}
                >
                  <ItemIcon className="w-6 h-6" />
                </div>

                <div className="min-w-0 space-y-1">
                  <h2
                    className={`text-base sm:text-lg font-extrabold leading-snug ${
                      isCurrent
                        ? 'text-[#041E49] dark:text-[#D3E3FD]'
                        : 'text-[#191C22] dark:text-[#E1E2EA]'
                    }`}
                  >
                    {item.label}
                  </h2>
                  <p
                    className={`text-xs sm:text-sm font-medium leading-relaxed ${
                      isCurrent
                        ? 'text-[#0842A0] dark:text-[#D3E3FD]'
                        : 'text-[#44474F] dark:text-[#C4C6D0]'
                    }`}
                  >
                    {item.description}
                  </p>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0B57D0] dark:text-[#A8C7FA] pt-0.5">
                      <span className="w-2 h-2 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA]" />
                      <span>Açık ekran</span>
                    </span>
                  )}
                </div>
              </div>

              <span
                className={`w-10 h-10 m3e-fab-square flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]'
                    : 'bg-[#EBF0F7] dark:bg-[#272A33] text-[#44474F] dark:text-[#C4C6D0] group-hover:bg-[#0B57D0] group-hover:text-white dark:group-hover:bg-[#A8C7FA] dark:group-hover:text-[#062E6F]'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Helpful M3 Tonal Footer Strip */}
      <div className="rounded-[28px] bg-[#EBF0F7] dark:bg-[#1C2028] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#44474F] dark:text-[#C4C6D0]">
          İstediğin araca dokunarak hemen o ekrana geçebilir veya SSS sayfasından kullanım yanıtlarını inceleyebilirsin.
        </span>
        <button
          type="button"
          onClick={() => onSelectTab('faq')}
          className="px-4 h-9 rounded-full m3e-pill-action bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>SSS</span>
        </button>
      </div>
    </div>
  );
};

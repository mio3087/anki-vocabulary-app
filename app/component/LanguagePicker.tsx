"use client";

import { useLanguage, type AppLanguage } from "@/app/component/AppLanguage";

const languages: { code: AppLanguage; label: string }[] = [
  { code: "ja", label: "日本語" },
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
  { code: "zh-CN", label: "简体中文" },
  { code: "zh-TW", label: "繁體中文" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
];

export default function LanguagePicker() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="w-full">
      <label
        htmlFor="sidebar-language-picker"
        className="mb-2 block text-xs font-medium text-stone-500"
      >
        🌐 Language
      </label>

      <select
        id="sidebar-language-picker"
        value={language}
        onChange={(e) => setLanguage(e.target.value as AppLanguage)}
        className="w-full rounded-xl border border-stone-200
          bg-white px-3 py-3 text-sm text-stone-700
          outline-none transition focus:border-stone-400"
      >
        {languages.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}